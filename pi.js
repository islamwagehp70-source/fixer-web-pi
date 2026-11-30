// غلاف Pi Network SDK — تسجيل الدخول والمدفوعات
// مرجع التدفق: fixer-pi-sandbox/pi_testnet_sandbox.html (تجربة سبتمبر) + fixer-pi-backend.-/server.js

// SANDBOX_MODE: true أثناء التطوير والهاكاثون Testnet.
// يتحول false فقط بعد ما يسجل التطبيق في Pi Developer Portal على Mainnet.
const SANDBOX_MODE = (window.FIXER_ENV ? window.FIXER_ENV.sandbox : true);

// رابط الباك إند الخاص بمدفوعات Pi (fixer-pi-backend.-) — approve/complete
// منشور على Vercel (خطة مجانية) — https://fixer-pi-backend.vercel.app
const PI_BACKEND_URL = (window.FIXER_ENV && window.FIXER_ENV.backendUrl) || "https://fixer-pi-backend.vercel.app";

const PiAuth = {
  available: false,
  user: null, // { uid, username }
  accessToken: null,

  init() {
    try {
      if (typeof Pi !== "undefined") {
        Pi.init({ version: "2.0", sandbox: SANDBOX_MODE });
        this.available = true;
        console.log("Pi.init() نجح — sandbox:", SANDBOX_MODE);
      }
    } catch (e) {
      console.warn("Pi SDK غير متاح:", e && e.message);
      this.available = false;
    }
    return this.available;
  },

  // تسجيل دخول بـ Pi — الصلاحيات نفس صفحة التجربة: payments + username
  authenticate(onIncompletePaymentFound) {
    return new Promise((resolve, reject) => {
      if (!this.available) return reject(new Error("Pi SDK غير متاح — افتح التطبيق من Pi Browser"));
      Pi.authenticate(["payments", "username"], onIncompletePaymentFound || (() => {}))
        .then(auth => {
          this.accessToken = auth.accessToken || null;
          this.user = { uid: auth.user.uid, username: auth.user.username };
          resolve(this.user);
        })
        .catch(reject);
    });
  },

  // المرحلة ب: استبدال accessToken بتاع Pi بتوكن Firebase مخصص من الباك إند
  // ودخول Firebase بنفس المُعرّف pi_<uid> عشان قواعد Firestore تشتغل زي تطبيق الموبايل
  async signInToFirebase() {
    if (!this.accessToken) throw new Error("مفيش accessToken من Pi — سجل الدخول الأول");
    // الباك إند على خطة مجانية وممكن يكون نايم: مهلة 25 ثانية ومحاولة تانية لو فشل الاتصال أو رجّع 5xx
    let res, data = {};
    for (let attempt = 0; attempt < 2; attempt++) {
      const ctl = (typeof AbortController !== "undefined") ? new AbortController() : null;
      const tm = ctl ? setTimeout(() => ctl.abort(), 25000) : null;
      try {
        res = await fetch(PI_BACKEND_URL + "/auth/verify", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accessToken: this.accessToken }),
          ...(ctl ? { signal: ctl.signal } : {}),
        });
        data = await res.json().catch(() => ({}));
        if (res.status < 500) break;
      } catch (e) {
        res = null;
        if (attempt === 1) throw new Error("السيرفر مردّش. تأكد من النت وحاول تاني");
      } finally { if (tm) clearTimeout(tm); }
    }
    if (!res || !res.ok || !data.firebaseToken) {
      throw new Error("فشل التحقق من الهوية على السيرفر (" + (data.error || (res && res.status) || "no response") + ")");
    }
    await firebase.auth().signInWithCustomToken(data.firebaseToken);
  },

  // إنشاء دفعة Pi — نفس callbacks صفحة التجربة
  createPayment({ amount, memo, metadata }, handlers) {
    return new Promise((resolve, reject) => {
      if (!this.available) return reject(new Error("Pi SDK غير متاح"));
      Pi.createPayment(
        { amount, memo, metadata },
        {
          onReadyForServerApproval: async (paymentId) => {
            try { await this._backendApprove(paymentId); handlers && handlers.onApproved && handlers.onApproved(paymentId); }
            catch (e) { handlers && handlers.onError && handlers.onError(e); }
          },
          onReadyForServerCompletion: async (paymentId, txid) => {
            try { await this._backendComplete(paymentId, txid); resolve({ paymentId, txid }); }
            catch (e) { handlers && handlers.onError && handlers.onError(e); }
          },
          onCancel: (paymentId) => { const err = new Error("اتلغت الدفعية"); err.cancelled = true; err.paymentId = paymentId; reject(err); },
          onError: (error, payment) => { error.payment = payment; reject(error); },
        }
      );
    });
  },

  async _backendApprove(paymentId) {
    if (!PI_BACKEND_URL) { console.log("onReadyForServerApproval:", paymentId, "(الباك إند مش متوصل بعد)"); return; }
    const res = await fetch(PI_BACKEND_URL + "/payments/approve", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentId }),
    });
    if (!res.ok) throw new Error("فشل approve من السيرفر");
  },

  async _backendComplete(paymentId, txid) {
    if (!PI_BACKEND_URL) { console.log("onReadyForServerCompletion:", paymentId, txid, "(الباك إند مش متوصل بعد)"); return; }
    const res = await fetch(PI_BACKEND_URL + "/payments/complete", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentId, txid }),
    });
    if (!res.ok) throw new Error("فشل complete من السيرفر");
  },

  // دفعة سابقة غير مكتملة اتلاقت عند الدخول: نكملها لو عندها txid، وإلا نسيبها للباك إند يلغيها
  async handleIncompletePayment(payment) {
    console.log("دفعة غير مكتملة:", payment && payment.identifier);
    try {
      const txid = payment && payment.transaction && payment.transaction.txid;
      if (txid) await this._backendComplete(payment.identifier, txid);
    } catch (e) { console.warn("تعذر استكمال الدفعة غير المكتملة:", e && e.message); }
  },
};
