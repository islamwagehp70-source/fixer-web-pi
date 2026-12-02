// طبقة البيانات — نفس مخطط fixer-flutter-app (Firestore) مع بديل تجريبي في الذاكرة
// المجموعات: clients, providers, orders, notifications, reports
// مُعرّف المستخدم في نسخة Pi: "pi_" + uid بتاع Pi (مفيش Firebase Auth — دخول Pi فقط)

const Store = {
  _demo: { providers: [], orders: [], notifications: [], myServices: {}, seq: 1 },

  piUid(uid) { return "pi_" + uid; },

  // ---------- خدمات الفني (خدماتي) ----------
  // العرض التجريبي: في الذاكرة. الوضع الحقيقي: تخزين محلي لحد ما قواعد Firestore تتنشر
  // (مزامنة providers/{uid}.specialties جاهزة هنا لكنها متعطلة عمداً — ممنوع نلمس بيانات لايف دلوقتي)
  _mysvcKey(uid) { return "fixer_myservices_" + uid; },
  async getMyServices(uid) {
    if (!uid) return [];
    if (DEMO_MODE || !db()) return (this._demo.myServices[uid] || []).slice();
    try { return JSON.parse(localStorage.getItem(this._mysvcKey(uid)) || "[]"); } catch (_) { return []; }
  },
  async _saveMyServices(uid, keys, profile) {
    if (DEMO_MODE || !db()) { this._demo.myServices[uid] = keys.slice(); return; }
    localStorage.setItem(this._mysvcKey(uid), JSON.stringify(keys));
    // مزامنة مع Firestore: القواعد الحية (v4) بتسمح لصاحب المستند يكتب specialties على providers/{uid}.
    // من غير الكتابة دي العميل ما بيلاقيش الفني، لأن البحث في قايمة الفنيين على specialties.
    const ref = db().collection("providers").doc(uid);
    const exists = (await ref.get()).exists;
    const data = { specialties: keys.slice(), updatedAt: serverTimestamp() };
    if (!exists) {
      Object.assign(data, {
        uid,
        piUsername: (profile && profile.username) || "",
        fullName: (profile && (profile.fullName || profile.username)) || "",
        // الفني الجديد بيبدأ متاح (isOnline) عشان يظهر للعميل من غير ما يلمس الزرار
        isOnline: true,
        source: "web-pi",
        createdAt: serverTimestamp(),
      });
    }
    await ref.set(data, { merge: true });
  },
  async addMyServices(uid, keys, profile) {
    const cur = await this.getMyServices(uid);
    const merged = cur.slice();
    keys.forEach(k => { if (!merged.includes(k)) merged.push(k); });
    await this._saveMyServices(uid, merged, profile);
    return merged;
  },
  async removeMyService(uid, key, profile) {
    const cur = await this.getMyServices(uid);
    const next = cur.filter(k => k !== key);
    await this._saveMyServices(uid, next, profile);
    return next;
  },

  // ---------- التقييمات: مستند واحد لكل طلب مكتمل، مفتاحه = رقم الطلب (يمنع التقييم مرتين) ----------
  // reviews/{orderId}: { orderId, providerId, clientId, stars, comment, createdAt }
  // الكتابة بتتم من العميل صاحب الطلب بس، والطلب لازم يكون مكتمل (القواعد المقترحة بتفرض ده).
  async hasReview(orderId) {
    if (DEMO_MODE || !db()) return !!((this._demo.reviews || {})[orderId]);
    try { return (await db().collection("reviews").doc(orderId).get()).exists; } catch (_) { return false; }
  },
  async submitReview(o, stars, comment) {
    if (!o || o.statusKey !== "statusCompleted") return { ok: false, reason: "not_completed" };
    if (await this.hasReview(o.id)) return { ok: false, reason: "duplicate" };
    const doc = { orderId: o.id, providerId: o.providerId || null, clientId: o.clientId || null,
      stars: Number(stars) || 0, comment: String(comment || "").slice(0, 500), createdAt: new Date().toISOString() };
    if (DEMO_MODE || !db()) { (this._demo.reviews = this._demo.reviews || {})[o.id] = doc; return { ok: true, demo: true }; }
    try { await db().collection("reviews").doc(o.id).set(doc); return { ok: true }; }
    catch (e) { return { ok: false, reason: "denied", error: (e && e.message) || String(e) }; }
  },
  async listProviderReviews(providerId, limit) {
    const n = limit || 10;
    if (DEMO_MODE || !db()) {
      const seeded = [{ orderId: "demo_r1", providerId, stars: 5, comment: "شغل ممتاز وسريع", createdAt: new Date(Date.now() - 864e5).toISOString() },
                      { orderId: "demo_r2", providerId, stars: 4, comment: "", createdAt: new Date(Date.now() - 3 * 864e5).toISOString() }];
      return seeded.concat(Object.values(this._demo.reviews || {}).filter(r => r.providerId === providerId)).slice(0, n);
    }
    try {
      const snap = await db().collection("reviews").where("providerId", "==", providerId).limit(n).get();
      return snap.docs.map(d => d.data()).sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
    } catch (_) { return null; }
  },

  // ---------- كتالوج الخدمات المعتمد + اقتراحات الخدمات ----------
  // serviceCatalog/{key}: { ar, en, icon, basePrice, description, status:"approved", suggestedBy, approvedBy, approvedAt }
  // serviceSuggestions/{id}: { ar, en, icon, basePrice, description, role, status, suggestedBy, username, createdAt, source }
  // ملاحظة: الكتابة على المجموعتين محتاجة قواعد Firestore (اتجهزت ومستنية موافقة المالك) — قبل كده
  // أي كتابة حقيقية بترجع خطأ صلاحيات، والاقتراح بيتحفظ على جهاز الفني ومش بنقول إنه وصل.
  _demoCatalog() {
    if (!this._demo.catalog) this._demo.catalog = [
      { key: "custom_heaterRepair", ar: "صيانة سخانات", en: "Heater Repair", icon: "🚿",
        basePrice: FLAT_PRICE_PI, description: "إصلاح وتركيب سخانات كهرباء وغاز",
        status: "approved", suggestedBy: "pi_demo_client", createdAt: new Date().toISOString() },
    ];
    return this._demo.catalog;
  },
  _demoSuggestions() {
    if (!this._demo.suggestions) this._demo.suggestions = [
      { id: "sug_demo_tech1", ar: "تركيب ستائر", en: "Curtain Installation", icon: "🪟",
        basePrice: FLAT_PRICE_PI, description: "تركيب ستائر ومصايات وتنجيد بسيط", role: "technician",
        status: "pending", suggestedBy: "pi_demo_client", username: "demo_user",
        createdAt: new Date(Date.now() - 3600e3).toISOString(), source: "piWeb" },
      { id: "sug_demo_cli1", ar: "تنظيف مسابح", en: "", icon: "🏊", basePrice: FLAT_PRICE_PI,
        description: "محتاج حد ينظف مسبح صغير", role: "client", status: "pending",
        suggestedBy: "pi_demo_client2", username: "demo_client2",
        createdAt: new Date(Date.now() - 7200e3).toISOString(), source: "piWeb" },
    ];
    return this._demo.suggestions;
  },
  async loadServiceCatalog() {
    if (typeof registerServices !== "function") return [];
    if (DEMO_MODE || !db()) return registerServices(this._demoCatalog());
    try {
      const snap = await db().collection("serviceCatalog").get();
      const list = snap.docs.map(d => ({ key: d.id, ...d.data() })).filter(x => x.status !== "rejected");
      registerServices(list);
      return list;
    } catch (_) { return []; } // القواعد لسه مش مفعّلة — التطبيق بيكمل بالكتالوج الأساسي
  },
  async submitServiceSuggestion(rec) {
    const doc = {
      ar: rec.ar || "", en: rec.en || "", icon: rec.icon || "🛠️",
      basePrice: Number(rec.basePrice) || 0, description: rec.description || "",
      role: rec.role || "technician", status: "pending",
      suggestedBy: rec.suggestedBy || null, username: rec.username || null,
      createdAt: new Date().toISOString(), source: "piWeb",
    };
    if (DEMO_MODE || !db()) {
      this._demoSuggestions().unshift({ id: "sug_demo_" + (this._demo.seq++), ...doc });
      return { ok: true, demo: true, rec: doc };
    }
    try {
      const ref = await db().collection("serviceSuggestions").add(doc);
      return { ok: true, id: ref.id, rec: doc };
    } catch (e) {
      try {
        const ls = JSON.parse(localStorage.getItem("fixer_service_suggestions") || "[]");
        ls.unshift(doc); localStorage.setItem("fixer_service_suggestions", JSON.stringify(ls));
      } catch (_) {}
      return { ok: false, local: true, error: (e && e.message) || String(e) };
    }
  },
  async listServiceSuggestions(status) {
    const want = status || "pending";
    if (DEMO_MODE || !db()) return this._demoSuggestions().filter(s => want === "all" || (s.status || "pending") === want);
    const snap = await db().collection("serviceSuggestions").get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .filter(s => want === "all" || (s.status || "pending") === want)
      .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  },
  async approveServiceSuggestion(id, edits) {
    const e = edits || {};
    const key = e.key || ("custom_" + Date.now().toString(36));
    const doc = {
      ar: e.ar || "", en: e.en || e.ar || "", icon: e.icon || "🛠️",
      basePrice: Number(e.basePrice) || 0, description: e.description || "",
      status: "approved", suggestedBy: e.suggestedBy || null, suggestionId: id,
      approvedAt: new Date().toISOString(), approvedBy: e.approvedBy || null,
    };
    if (DEMO_MODE || !db()) {
      this._demo.suggestions = this._demoSuggestions().map(s => s.id === id ? { ...s, status: "approved", serviceKey: key } : s);
      this._demoCatalog().push({ key, ...doc });
      if (typeof registerServices === "function") registerServices([{ key, ...doc }]);
      const uid = e.suggestedBy;
      if (uid) { const cur = this._demo.myServices[uid] || []; if (!cur.includes(key)) this._demo.myServices[uid] = cur.concat([key]); }
      return { ok: true, key, demo: true };
    }
    try {
      await db().collection("serviceCatalog").doc(key).set(doc);
      await db().collection("serviceSuggestions").doc(id).update({ status: "approved", serviceKey: key, approvedAt: doc.approvedAt });
      if (typeof registerServices === "function") registerServices([{ key, ...doc }]);
      // الخدمة تتضاف لخدمات الفني اللي اقترحها (وبتتزامن مع specialties في providers/{uid})
      if (e.suggestedBy) { try { await this.addMyServices(e.suggestedBy, [key]); } catch (_) {} }
      return { ok: true, key };
    } catch (err) { return { ok: false, error: (err && err.message) || String(err) }; }
  },
  async rejectServiceSuggestion(id) {
    if (DEMO_MODE || !db()) {
      this._demo.suggestions = this._demoSuggestions().map(s => s.id === id ? { ...s, status: "rejected" } : s);
      return { ok: true, demo: true };
    }
    try {
      await db().collection("serviceSuggestions").doc(id).update({ status: "rejected", rejectedAt: new Date().toISOString() });
      return { ok: true };
    } catch (err) { return { ok: false, error: (err && err.message) || String(err) }; }
  },
  // الخدمات المعتمدة اللي الفني ده اقترحها بتتضاف لخدماته أول ما يفتح شاشته
  async syncApprovedServices(uid) {
    if (!uid) return [];
    const cat = (DEMO_MODE || !db()) ? this._demoCatalog() : await this.loadServiceCatalog();
    const fresh = (cat || []).filter(c => c && c.key && c.suggestedBy === uid).map(c => c.key);
    if (!fresh.length) return [];
    const cur = await this.getMyServices(uid);
    const add = fresh.filter(k => !cur.includes(k));
    if (!add.length) return cur;
    return this.addMyServices(uid, add, { username: (typeof App !== "undefined" && App.user && App.user.username) || "" });
  },

  // ---------- بيانات تجريبية للعرض المحلي ----------
  seedDemo() {
    if (this._demo.providers.length) return;
    const names = ["أحمد محمود", "محمد سيد", "كريم عادل", "مصطفى حسن", "شركة النيل للصيانة"];
    const specs = ["plumbing", "electrical", "cleaningWorkers", "hvac", "carpentry"];
    this._demo.providers = names.map((n, i) => ({
      uid: "pi_demo_prov" + (i + 1),
      fullName: n,
      accountType: i === 4 ? "company" : "individual",
      specialties: [specs[i], specs[(i + 2) % specs.length]],
      governorate: "السويس",
      city: "الأربعين",
      phone: "0100000000" + i,
      rating: (4 + (i % 2) * 0.5),
      jobsDone: 12 + i * 7,
      isOnline: i % 2 === 0,
      verified: true,
    }));
    // فني تجريبي غير موثق: لازم ما يظهرش للعملاء (يثبت فلتر التوثيق)
    this._demo.providers.push({
      uid: "pi_demo_prov6", fullName: "فني غير موثق (تجريبي)", accountType: "individual",
      specialties: ["plumbing"], governorate: "السويس", city: "الأربعين", rating: 4, jobsDone: 0,
      isOnline: true, verified: false, verificationStatus: "pending",
    });
    // طلب وارد تجريبي للعرض في شاشة الفني
    if (!this._demo.orders.length) {
      this._demo.orders.push({
        id: "demo-incoming-1",
        clientId: "pi_demo_client_2",
        clientName: "سارة أحمد",
        clientPhone: "01055544433",
        clientAddress: "السويس، حي الجناين، شارع 10، عمارة 4",
        providerId: "pi_demo_client",
        providerName: "demo_user",
        specialtyKey: "plumbing",
        notes: "في تسريب في الحنفية بتاعة المطبخ",
        statusKey: "statusPending",
        price: 200,
        commissionRate: 0.05,
        commissionAmount: 10,
        providerNetAmount: 190,
        distanceKm: null,
        paymentMethod: "pi",
        isPaid: false,
        source: "piWeb",
        createdAt: new Date().toISOString(),
      });
      // طلب تجريبي باسم العميل التجريبي نفسه عشان شاشة الشات والطلبات تشتغل في العرض
      this._demo.orders.push({
        id: "demo-client-1",
        clientId: "pi_demo_client",
        clientName: "demo_user",
        clientPhone: "01055544433",
        clientAddress: "السويس، حي الأربعين، شارع الجيش، عمارة 12",
        providerId: "pi_demo_prov1",
        providerName: "أحمد محمود",
        specialtyKey: "plumbing",
        notes: "السخان مش بيسخن خالص",
        statusKey: "statusInProgress",
        price: 200,
        commissionRate: 0.05,
        commissionAmount: 10,
        providerNetAmount: 190,
        distanceKm: null,
        paymentMethod: "pi",
        isPaid: false,
        source: "piWeb",
        createdAt: new Date().toISOString(),
      });
    }
  },

  // ---------- مقدمو الخدمة ----------
  async listProviders(specialtyKey) {
    if (DEMO_MODE || !db()) {
      this.seedDemo();
      return this._demo.providers.filter(p => p.verified === true && (!specialtyKey || p.specialties.includes(specialtyKey)));
    }
    const byUid = new Map();
    const add = docs => docs.forEach(d => byUid.set(d.id, { uid: d.id, ...d.data() }));
    if (specialtyKey) {
      // الفني ممكن يكون مسجّل الخدمة في specialties (قايمة) أو في workField (خدمة واحدة).
      // بنسأل على الاتنين وبنضم النتيجتين، وبعدها لازم يكون موثّق.
      const [bySpec, byField] = await Promise.all([
        db().collection("providers").where("specialties", "array-contains", specialtyKey).get(),
        db().collection("providers").where("workField", "==", specialtyKey).get(),
      ]);
      add(bySpec.docs); add(byField.docs);
    } else {
      add((await db().collection("providers").get()).docs);
    }
    // مستندات ناقصة (من غير اسم) ما تظهرش للعملاء
    return Array.from(byUid.values())
      .filter(p => p.verified === true && (p.fullName || p.companyName || p.piUsername));
  },

  // ---------- توثيق الفني (بيانات معلنة ذاتيًا + مراجعة يدوية). مفيش رفع ملفات ----------
  // العام (providers/{uid}): accountType, fullName|companyName, workField, bio, verificationStatus, verificationSubmittedAt
  // الخاص (providers/{uid}/private/verification): regNo, submittedAt. verified بتتحدد من الأدمن بس، الواجهة ما بتكتبهاش أبدًا.
  async getProviderVerification(piUid) {
    if (DEMO_MODE || !db()) return this._demo.provVerif || null;
    const d = await db().collection("providers").doc(piUid).get();
    const v = d.exists ? d.data() : null;
    if (!v || !v.verificationStatus) return v && v.verified === true ? { status: "verified" } : null;
    return {
      status: v.verified === true ? "verified" : v.verificationStatus,
      accountType: v.accountType || "", name: v.companyName || v.fullName || "",
      workField: v.workField || "", bio: v.bio || "", note: v.verificationNote || "",
    };
  },

  async submitProviderVerification(piUid, f, piUsername) {
    const clean = {
      accountType: f.accountType === "company" ? "company" : "individual",
      name: String(f.name || "").trim().slice(0, 80),
      workField: String(f.workField || "").trim().slice(0, 60),
      regNo: String(f.regNo || "").trim().slice(0, 40),
      bio: String(f.bio || "").trim().slice(0, 300),
    };
    // صورة شخصية إلزامية (256px JPEG مضغوطة). من غيرها الطلب مش بيتبعت. مفيش صورة بطاقة ولا أي وثيقة.
    const photo = (typeof f.photo === "string" && f.photo.indexOf("data:image/jpeg;base64,") === 0 && f.photo.length < 150000) ? f.photo : "";
    if (!photo) throw new Error("missing photo");
    if (!clean.name || !clean.workField) throw new Error("missing fields");
    if (clean.accountType === "company" && !clean.regNo) throw new Error("missing regNo");
    if (DEMO_MODE || !db()) {
      this._demo.provVerif = { status: "pending", accountType: clean.accountType, name: clean.name, workField: clean.workField, bio: clean.bio, photo, at: Date.now() };
      return this._demo.provVerif;
    }
    const ref = db().collection("providers").doc(piUid);
    const exists = (await ref.get()).exists;
    const pub = {
      accountType: clean.accountType,
      [clean.accountType === "company" ? "companyName" : "fullName"]: clean.name,
      workField: clean.workField, bio: clean.bio, photo,
      verificationStatus: "pending", verificationSubmittedAt: serverTimestamp(), updatedAt: serverTimestamp(),
    };
    if (!exists) Object.assign(pub, { uid: piUid, piUsername: piUsername || "", isOnline: true, source: "web-pi", createdAt: serverTimestamp() });
    await ref.set(pub, { merge: true });
    await ref.collection("private").doc("verification").set({ regNo: clean.regNo, submittedAt: serverTimestamp() }, { merge: true });
    return { status: "pending", ...clean };
  },

  // ---------- موقع خدمة الفني (حقول الموقع فقط، مقرّب لـ ~1 كم) ----------
  async getProvider(piUid) {
    if (!piUid) return null;
    if (DEMO_MODE || !db()) return (this._demo.providers || []).find(p => p.uid === piUid) || null;
    try {
      const d = await db().collection("providers").doc(piUid).get();
      return d.exists ? { uid: piUid, ...d.data() } : null;
    } catch (_) { return null; }
  },

  async getProviderLocation(piUid) {
    if (DEMO_MODE || !db()) return this._demo.provLoc || null;
    const d = await db().collection("providers").doc(piUid).get();
    const v = d.exists ? d.data() : null;
    if (!v || typeof v.latitude !== "number" || typeof v.longitude !== "number") return null;
    return { lat: v.latitude, lon: v.longitude, city: v.city || "" };
  },

  async saveProviderLocation(piUid, loc, piUsername) {
    const lat = Math.round(Number(loc.lat) * 100) / 100, lon = Math.round(Number(loc.lon) * 100) / 100;
    if (!isFinite(lat) || !isFinite(lon)) throw new Error("bad coordinates");
    if (DEMO_MODE || !db()) { this._demo.provLoc = { lat, lon, city: loc.city || "", at: Date.now() }; return this._demo.provLoc; }
    const ref = db().collection("providers").doc(piUid);
    const exists = (await ref.get()).exists;
    const data = {
      latitude: lat, longitude: lon, city: loc.city || "",
      locationUpdatedAt: serverTimestamp(), updatedAt: serverTimestamp(),
    };
    if (!exists) Object.assign(data, { uid: piUid, piUsername: piUsername || "", isOnline: true, source: "web-pi", createdAt: serverTimestamp() });
    await ref.set(data, { merge: true });
    return { lat, lon, city: loc.city || "" };
  },

  // حالة الاتصال (متاح/مش متاح) — القواعد (v4) بتسمح للفني يكتب isOnline على مستنده هو بس
  async setProviderOnline(piUid, isOnline) {
    if (!piUid) throw new Error("uid مطلوب");
    if (DEMO_MODE || !db()) { this._demo.online = !!isOnline; return !!isOnline; }
    const ref = db().collection("providers").doc(piUid);
    const exists = (await ref.get()).exists;
    const data = { isOnline: !!isOnline, updatedAt: serverTimestamp() };
    if (!exists) Object.assign(data, { uid: piUid, source: "web-pi", createdAt: serverTimestamp() });
    await ref.set(data, { merge: true });
    return !!isOnline;
  },

  async clearProviderLocation(piUid) {
    if (DEMO_MODE || !db()) { this._demo.provLoc = null; return; }
    const del = firebase.firestore.FieldValue.delete();
    await db().collection("providers").doc(piUid).set({
      latitude: del, longitude: del, city: del, locationUpdatedAt: del, updatedAt: serverTimestamp(),
    }, { merge: true });
  },

  // ---------- الملف الشخصي ----------
  async getClient(piUid) {
    if (DEMO_MODE || !db()) return null;
    const d = await db().collection("clients").doc(piUid).get();
    return d.exists ? d.data() : null;
  },

  async saveClientProfile(piUid, profile) {
    if (DEMO_MODE || !db()) { this._demo.profile = profile; return; }
    await db().collection("clients").doc(piUid).set({
      uid: piUid,
      fullName: profile.fullName || "",
      phone: profile.phone || "",
      address: profile.address || "",
      piUsername: profile.piUsername || "",
      // صورة الملف الشخصي (256px JPEG مضغوطة): بتتكتب بس لو موجودة، عشان ما نمسحش صورة محفوظة
      ...(typeof profile.photo === "string" && profile.photo.indexOf("data:image/jpeg") === 0 && profile.photo.length < 150000 ? { photo: profile.photo } : {}),
      source: "piWeb",
      updatedAt: serverTimestamp(),
    }, { merge: true });
  },

  // ---------- الطلبات — نفس حقول OrderRepository.createOrder ----------
  async createOrder({ client, providerId, providerName, specialtyKey, notes, distanceKm, problemPhoto }) {
    const base = priceFor(specialtyKey);
    // النسبتين من config/global (اللي الأدمن بيحفظها): عمولة الفني + رسوم خدمة العميل.
    const rate = await this.getCommissionRate();
    const feeRate = await this.getCustomerFeeRate();
    const t = orderTotals(base, rate, feeRate);
    const order = {
      clientId: client.uid,
      clientName: client.fullName || "",
      clientPhone: client.phone || "",
      clientAddress: client.address || "",
      providerId,
      providerName,
      specialtyKey,
      notes: notes || "",
      statusKey: "statusPending",
      price: t.total,
      basePrice: t.base,
      commissionRate: t.commissionRate,
      commissionAmount: t.commission,
      customerFeeRate: t.customerFeeRate,
      customerFee: t.customerFee,
      providerNetAmount: t.providerNet,
      distanceKm: distanceKm || null,
      paymentMethod: "pi",
      isPaid: false,
      source: "piWeb",
      createdAt: new Date().toISOString(),
    };

    this.lastPhotoSkipped = false;
    const okPhoto = typeof problemPhoto === "string" && problemPhoto.indexOf("data:image/jpeg;base64,") === 0 && problemPhoto.length <= 250000;
    if (DEMO_MODE || !db()) {
      if (okPhoto) order.problemPhoto = problemPhoto;
      order.id = "demo-order-" + (this._demo.seq++);
      this._demo.orders.unshift(order);
      await this.notify(providerId, STR.newOrder, STR.reviewOrder, "newOrder", order.id);
      await this.sendWelcome(order.id, order.clientId, providerId);
      return order.id;
    }

    let ref;
    try {
      ref = await db().collection("orders").add(okPhoto ? { ...order, problemPhoto, createdAt: serverTimestamp() } : { ...order, createdAt: serverTimestamp() });
    } catch (e) {
      // لو قواعد Firestore لسه ما اتفعّلتش لحقل الصورة: الطلب يتبعت من غير صورة والعميل يتقاله صراحة
      if (okPhoto && e && e.code === "permission-denied") {
        this.lastPhotoSkipped = true;
        ref = await db().collection("orders").add({ ...order, createdAt: serverTimestamp() });
      } else throw e;
    }
    await this.notify(providerId, STR.newOrder, STR.reviewOrder, "newOrder", ref.id);
    await this.sendWelcome(ref.id, order.clientId, providerId);
    return ref.id;
  },

  // ---------- ترحيب الشات (مرة واحدة عند إنشاء الطلب) + إشعار شات واحد غير مقروء لكل طلب ----------
  // رسالة النظام بتتخزن بنص ثابت "welcome" ونوع "system" والواجهة بتترجمها حسب لغة كل طرف.
  // الـ ID ثابت (welcome) فلو اتكتبت تاني القواعد بترفضها كتعديل ومفيش تكرار. أي فشل هنا ما بيوقفش الطلب.
  async sendWelcome(orderId, clientId, providerId) {
    try {
      if (DEMO_MODE || !db()) {
        const k = "fixer_realchat_" + orderId;
        if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify([{ senderId: clientId, type: "system", text: "welcome", ts: Date.now() }]));
      } else {
        await db().collection("chats").doc(orderId).collection("messages").doc("welcome")
          .set({ senderId: clientId, text: "welcome", type: "system", createdAt: serverTimestamp() });
      }
    } catch (e) { return; }
    await this.notify(clientId, "👋 أهلاً بيك في المُنقذ", "تم بدء التواصل مع الطرف التاني. افتح الشات لتفاصيل الطلب", "chat", orderId);
    await this.notify(providerId, "👋 أهلاً بيك في المُنقذ", "تم بدء التواصل مع الطرف التاني. افتح الشات لتفاصيل الطلب", "chat", orderId);
  },

  // إشعار رسالة جديدة للطرف التاني: واحد غير مقروء بس لكل طلب
  async notifyChatMessage(orderId, targetUid) {
    if (!targetUid || !orderId) return;
    const tk = "fx_cn_" + orderId + "_" + targetUid;
    try {
      if (DEMO_MODE || !db()) {
        if (this._demo.notifications.some(n => n.userId === targetUid && n.type === "chat" && n.orderId === orderId && !n.read)) return;
      } else {
        const snap = await db().collection("notifications").where("userId", "==", targetUid).where("orderId", "==", orderId).get();
        if (snap.docs.some(d => { const n = d.data(); return n.type === "chat" && n.read === false; })) return;
      }
    } catch (e) {
      // القراءة مش متاحة: نخفف بدل ما نكرر (إشعار واحد كل 10 دقايق من الجهاز ده)
      try { if (Date.now() - Number(localStorage.getItem(tk) || 0) < 600000) return; } catch (_) {}
    }
    try { localStorage.setItem(tk, String(Date.now())); } catch (_) {}
    await this.notify(targetUid, "💬 رسالة جديدة", "عندك رسالة جديدة في الشات", "chat", orderId);
  },

  // لما حد يفتح الشات: نعلّم إشعارات الشات بتاعة الطلب ده كمقروءة (القواعد بتسمح بتعديل read بس)
  async markChatRead(userId, orderId) {
    if (!userId || !orderId) return;
    try {
      if (DEMO_MODE || !db()) { this._demo.notifications.forEach(n => { if (n.userId === userId && n.type === "chat" && n.orderId === orderId) n.read = true; }); return; }
      const snap = await db().collection("notifications").where("userId", "==", userId).where("orderId", "==", orderId).get();
      await Promise.all(snap.docs.filter(d => { const n = d.data(); return n.type === "chat" && n.read === false; }).map(d => d.ref.update({ read: true })));
    } catch (e) { /* مش حرج */ }
  },

  async unreadChatOrders(userId) {
    try {
      const list = await this.myNotifications(userId);
      return new Set(list.filter(n => n.type === "chat" && !n.read && n.orderId).map(n => n.orderId)).size;
    } catch (e) { return 0; }
  },

  async myOrders(clientUid) {
    if (DEMO_MODE || !db()) { this.seedDemo(); return this._demo.orders.filter(o => o.clientId === clientUid); }
    const snap = await db().collection("orders").where("clientId", "==", clientUid).get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  },

  async getOrder(orderId) {
    if (DEMO_MODE || !db()) { this.seedDemo(); return this._demo.orders.find(o => o.id === orderId) || null; }
    const d = await db().collection("orders").doc(orderId).get();
    return d.exists ? { id: d.id, ...d.data() } : null;
  },

  async providerOrders(providerUid) {
    if (DEMO_MODE || !db()) { this.seedDemo(); return this._demo.orders.filter(o => o.providerId === providerUid); }
    const snap = await db().collection("orders").where("providerId", "==", providerUid).get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  },

  // ---------- التقييمات: محسوبة من الطلبات اللي عليها تقييم فعلي ----------
  // مفيش حقل مجمّع على مستند الفني، فالمتوسط بيتحسب من الطلبات نفسها.
  ratingStats(orders) {
    const rated = (orders || []).filter(o => o && o.rating && Number(o.rating.stars) > 0);
    const avg = rated.length
      ? Math.round((rated.reduce((a, o) => a + Number(o.rating.stars), 0) / rated.length) * 10) / 10
      : null;
    return { avg, count: rated.length, reviews: rated };
  },

  // نفس منطق updateStatus في التطبيق: تحديث الحالة + إشعار الطرف التاني
  async updateOrderStatus(orderId, statusKey, actorUid) {
    if (DEMO_MODE || !db()) {
      const o = this._demo.orders.find(x => x.id === orderId);
      if (o) o.statusKey = statusKey;
      if (o) {
        const target = actorUid === o.clientId ? o.providerId : o.clientId;
        await this.notify(target, STR.orderUpdated, STR.orderUpdatedBody, "statusUpdate", orderId);
      }
      return;
    }
    await db().collection("orders").doc(orderId).update({ statusKey });
    try {
      const d = await db().collection("orders").doc(orderId).get();
      const data = d.data() || {};
      const target = actorUid === data.clientId ? data.providerId : data.clientId;
      await this.notify(target, STR.orderUpdated, STR.orderUpdatedBody, "statusUpdate", orderId);
    } catch (_) { /* الإشعار مش ضروري يوقف الحفظ */ }
  },

  async markPaid(orderId, paymentId, txid, actorUid) {
    const fields = { isPaid: true };
    if (paymentId) fields.piPaymentId = paymentId;
    if (txid) fields.piTxid = txid;
    if (DEMO_MODE || !db()) {
      const o = this._demo.orders.find(x => x.id === orderId);
      if (o) Object.assign(o, fields);
      if (o && actorUid) {
        const target = actorUid === o.clientId ? o.providerId : o.clientId;
        await this.notify(target, STR.paymentConfirm, STR.paymentConfirmBody, "payment", orderId);
      }
      return;
    }
    // Payment is marked ONLY by the backend (Admin SDK) after it verifies payer, amount and order with Pi.
    // The client never writes isPaid / piPaymentId / piTxid. Here we just wait until the backend has done it.
    let paid = false;
    for (let i = 0; i < 12 && !paid; i++) {
      try { const d0 = await db().collection("orders").doc(orderId).get(); paid = !!(d0.data() || {}).isPaid; } catch (_) {}
      if (!paid) await new Promise(r => setTimeout(r, 1500));
    }
    if (!paid) throw new Error("payment not confirmed yet");
    try {
      const d = await db().collection("orders").doc(orderId).get();
      const data = d.data() || {};
      const target = actorUid === data.clientId ? data.providerId : data.clientId;
      await this.notify(target, STR.paymentConfirm, STR.paymentConfirmBody, "payment", orderId);
    } catch (_) {}
  },

  async cancelOrder(orderId, actorUid) {
    await this.updateOrderStatus(orderId, "statusCancelled", actorUid);
  },

  // ---------- الإشعارات — نفس NotificationRepository ----------
  async notify(userId, title, body, type, orderId) {
    if (!userId) return;
    if (DEMO_MODE || !db()) {
      this._demo.notifications.unshift({ userId, title, body, type, orderId: orderId || null, read: false, createdAt: new Date().toISOString() });
      return;
    }
    try {
      await db().collection("notifications").add({
        userId, title, body, type,
        orderId: orderId || null,
        read: false,
        createdAt: serverTimestamp(),
      });
    } catch (e) { /* الإشعار مش ضروري يوقف الحفظ */ }
  },

  // مسح الإشعارات من عند المستخدم: تعليم غير المقروء كمقروء فقط — مفيش أي حذف (القواعد بتمنع الحذف)
  async markAllRead(userId) {
    if (!userId) return 0;
    if (DEMO_MODE || !db()) {
      let c = 0;
      this._demo.notifications.forEach(n => { if (n.userId === userId && !n.read) { n.read = true; c++; } });
      return c;
    }
    const snap = await db().collection("notifications").where("userId", "==", userId).get();
    const docs = snap.docs.filter(d => !d.data().read);
    await Promise.all(docs.map(d => d.ref.update({ read: true })));
    return docs.length;
  },

  async myNotifications(userId) {
    if (DEMO_MODE || !db()) return this._demo.notifications.filter(n => n.userId === userId);
    const snap = await db().collection("notifications").where("userId", "==", userId).get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  },

  // ---------- الإدارة ----------
  // التحقق من الأدمن: مستند admins/{uid} — نفس نمط التطبيق
  async isAdmin(uid) {
    if (DEMO_MODE || !db()) return true; // وضع العرض: أدمن دائما للتجربة
    try {
      const d = await db().collection("admins").doc(uid).get();
      return d.exists;
    } catch (_) { return false; }
  },

  async allOrders() {
    if (DEMO_MODE || !db()) { this.seedDemo(); return this._demo.orders.slice(); }
    const snap = await db().collection("orders").get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  },

  async adminStats() {
    const orders = await this.allOrders();
    const done = orders.filter(o => o.statusKey === "statusCompleted");
    const paid = orders.filter(o => o.isPaid);
    const sum = (arr, f) => arr.reduce((t, o) => t + (Number(f(o)) || 0), 0);
    return {
      total: orders.length,
      pending: orders.filter(o => o.statusKey === "statusPending").length,
      inProgress: orders.filter(o => o.statusKey === "statusInProgress").length,
      completed: done.length,
      cancelled: orders.filter(o => o.statusKey === "statusCancelled").length,
      paidCount: paid.length,
      revenue: sum(paid, o => o.price),
      commission: sum(paid, o => o.commissionAmount),
    };
  },

  // نسبة العمولة من config/global — الافتراضي 5% زي التطبيق
  async getCommissionRate() {
    if (DEMO_MODE || !db()) return this._demo.commissionRate || COMMISSION_RATE;
    try {
      const d = await db().collection("config").doc("global").get();
      const r = d.exists ? d.data().commissionRate : null;
      return (typeof r === "number" && r >= 0 && r <= 0.5) ? r : COMMISSION_RATE;
    } catch (_) { return COMMISSION_RATE; }
  },

  // رسوم خدمة العميل من config/global — افتراضي 0. النموذج ثنائي الجانب:
  // عمولة على الفني (بتتخصم من سعره) + رسوم على العميل (بتتضاف على الإجمالي).
  async getCustomerFeeRate() {
    if (DEMO_MODE || !db()) return 0;
    try {
      const d = await db().collection("config").doc("global").get();
      const r = d.exists ? d.data().customerFeeRate : null;
      return (typeof r === "number" && r >= 0 && r <= 0.5) ? r : 0;
    } catch (_) { return 0; }
  },

  async setCommissionRate(rate) {
    if (typeof rate !== "number" || !(rate >= 0 && rate <= 0.5)) throw new Error("نسبة غير صالحة");
    if (DEMO_MODE || !db()) { this._demo.commissionRate = rate; return; }
    await db().collection("config").doc("global").set({ commissionRate: rate, updatedAt: serverTimestamp() }, { merge: true });
  },

  // ---------- أدوات لوحة الإدارة ----------
  // قايمة كل الفنيين — بما فيهم غير الموثقين. للوحة الإدارة بس، عشان الأدمن يشوف الفني الجديد ويوثّقه.
  // قايمة العملاء (listProviders) بتفضل على الموثّقين بس.
  async allProviders() {
    if (DEMO_MODE || !db()) return (this._demo.providers || []).slice();
    try {
      const snap = await db().collection("providers").get();
      return snap.docs.map(d => ({ uid: d.id, ...d.data() }));
    } catch (_) { return []; }
  },

  // قراءة مجموعة العملاء (مسموحة للأدمن في القواعد)
  async allClients() {
    if (DEMO_MODE || !db()) return [];
    try {
      const snap = await db().collection("clients").get();
      return snap.docs.map(d => ({ uid: d.id, ...d.data() }));
    } catch (_) { return []; }
  },

  // توثيق/إلغاء توثيق فني — الحقول دي هي الوحيدة اللي القواعد بتسمح للأدمن بكتابتها على الفني
  async setProviderVerified(uid, verified, adminUid) {
    if (!uid) throw new Error("uid مطلوب");
    if (DEMO_MODE || !db()) return;
    await db().collection("providers").doc(uid).update({
      verified: !!verified,
      verificationStatus: verified ? "verified" : "pending",
      verifiedAt: serverTimestamp(),
      verifiedBy: adminUid || null,
      updatedAt: serverTimestamp(),
    });
  },

  // إيقاف/رفع إيقاف فني
  async setProviderSuspended(uid, suspended) {
    if (!uid) throw new Error("uid مطلوب");
    if (DEMO_MODE || !db()) return;
    await db().collection("providers").doc(uid).update({
      suspended: !!suspended,
      updatedAt: serverTimestamp(),
    });
  },
};
