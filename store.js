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

  async saveClientProfile(piUid, profile) {
    if (DEMO_MODE || !db()) { this._demo.profile = profile; return; }
    await db().collection("clients").doc(piUid).set({
      uid: piUid,
      fullName: profile.fullName || "",
      phone: profile.phone || "",
      address: profile.address || "",
      piUsername: profile.piUsername || "",
      source: "piWeb",
      updatedAt: serverTimestamp(),
    }, { merge: true });
  },

  // ---------- الطلبات — نفس حقول OrderRepository.createOrder ----------
  async createOrder({ client, providerId, providerName, specialtyKey, notes, distanceKm }) {
    const price = priceFor(specialtyKey);
    const commission = price * COMMISSION_RATE;
    const providerNet = price - commission;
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
      price,
      commissionRate: COMMISSION_RATE,
      commissionAmount: commission,
      providerNetAmount: providerNet,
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

    const ref = await db().collection("orders").add({ ...order, createdAt: serverTimestamp() });
    await this.notify(providerId, STR.newOrder, STR.reviewOrder, "newOrder", ref.id);
    return ref.id;
  },

  async myOrders(clientUid) {
    if (DEMO_MODE || !db()) return this._demo.orders.filter(o => o.clientId === clientUid);
    const snap = await db().collection("orders").where("clientId", "==", clientUid).get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  },

  async getOrder(orderId) {
    if (DEMO_MODE || !db()) return this._demo.orders.find(o => o.id === orderId) || null;
    const d = await db().collection("orders").doc(orderId).get();
    return d.exists ? { id: d.id, ...d.data() } : null;
  },

  async updateOrderStatus(orderId, statusKey) {
    if (DEMO_MODE || !db()) {
      const o = this._demo.orders.find(x => x.id === orderId);
      if (o) o.statusKey = statusKey;
      return;
    }
    await db().collection("orders").doc(orderId).update({ statusKey });
  },

  async markPaid(orderId, paymentId, txid) {
    const fields = { isPaid: true };
    if (paymentId) fields.piPaymentId = paymentId;
    if (txid) fields.piTxid = txid;
    if (DEMO_MODE || !db()) {
      const o = this._demo.orders.find(x => x.id === orderId);
      if (o) Object.assign(o, fields);
      return;
    }
    await db().collection("orders").doc(orderId).update(fields);
  },

  async cancelOrder(orderId) {
    await this.updateOrderStatus(orderId, "statusCancelled");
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
};
