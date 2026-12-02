// طبقة البيانات — نفس مخطط fixer-flutter-app (Firestore) مع بديل تجريبي في الذاكرة
// المجموعات: clients, providers, orders, notifications, reports
// مُعرّف المستخدم في نسخة Pi: "pi_" + uid بتاع Pi (مفيش Firebase Auth — دخول Pi فقط)

const Store = {
  _demo: { providers: [], orders: [], notifications: [], seq: 1 },

  piUid(uid) { return "pi_" + uid; },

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
    }));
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
    }
  },

  // ---------- مقدمو الخدمة ----------
  async listProviders(specialtyKey) {
    if (DEMO_MODE || !db()) {
      this.seedDemo();
      return this._demo.providers.filter(p => !specialtyKey || p.specialties.includes(specialtyKey));
    }
    let q = db().collection("providers");
    if (specialtyKey) q = q.where("specialties", "array-contains", specialtyKey);
    const snap = await q.get();
    return snap.docs.map(d => ({ uid: d.id, ...d.data() }));
  },

  // ---------- الملف الشخصي ----------
  async getClient(piUid) {
    if (DEMO_MODE || !db()) return null;
    const d = await db().collection("clients").doc(piUid).get();
    return d.exists ? d.data() : null;
  },

  // القواعد الحية بتسمح لصاحب المستند بس يكتب clients/{uid}. الأدمن مش مالك، فالكتابة من هنا
  // هترجع permission-denied. اتشالت بدل ما تبقى زرار بيفشل — القراءة لسه شغالة.
  async saveClientProfile(piUid, profile) {
    if (DEMO_MODE || !db()) { this._demo.profile = profile; return; }
    throw new Error("كتابة بيانات عميل من لوحة الأدمن غير مسموحة في القواعد — التعديل بيتم من التطبيق نفسه");
  },

  // ---------- الطلبات — نفس حقول OrderRepository.createOrder ----------
  async createOrder({ client, providerId, providerName, specialtyKey, notes, distanceKm }) {
    const base = priceFor(specialtyKey);
    // النسبتين من config/global زي التطبيق بالظبط (مش ثابتة في الكود).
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

    if (DEMO_MODE || !db()) {
      order.id = "demo-order-" + (this._demo.seq++);
      this._demo.orders.unshift(order);
      await this.notify(providerId, STR.newOrder, STR.reviewOrder, "newOrder", order.id);
      return order.id;
    }

    // إنشاء الطلب مسموح للعميل نفسه بس (clientId == request.auth.uid). الأدمن مش عميل،
    // فالكتابة من هنا هترجع permission-denied — متعطلة بدل ما تفشل بصمت.
    throw new Error("إنشاء طلب من لوحة الأدمن غير مسموح في القواعد — الطلبات بتتعمل من التطبيق");
  },

  async myOrders(clientUid) {
    if (DEMO_MODE || !db()) { this.seedDemo(); return this._demo.orders.filter(o => o.clientId === clientUid); }
    const snap = await db().collection("orders").where("clientId", "==", clientUid).get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  },

  async getOrder(orderId) {
    if (DEMO_MODE || !db()) return this._demo.orders.find(o => o.id === orderId) || null;
    const d = await db().collection("orders").doc(orderId).get();
    return d.exists ? { id: d.id, ...d.data() } : null;
  },

  async providerOrders(providerUid) {
    if (DEMO_MODE || !db()) { this.seedDemo(); return this._demo.orders.filter(o => o.providerId === providerUid); }
    const snap = await db().collection("orders").where("providerId", "==", providerUid).get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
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
    // الأدمن مش طرف في الطلب، وتعديل الطلبات من الأدمن لسه مش في القواعد (بند مؤجل في v5).
    throw new Error("تعديل حالة الطلب من لوحة الأدمن محتاج قاعدة v5 — متعطل حالياً");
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
    // الدفع بيتسجل من الباك إند بس (Admin SDK) بعد ما يتأكد من Pi. الكلاينت ممنوع يكتب
    // isPaid / piPaymentId / piTxid — القواعد بترفضها.
    throw new Error("تسجيل الدفع من لوحة الأدمن ممنوع — الباك إند هو اللي بيسجله بعد التحقق من Pi");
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
