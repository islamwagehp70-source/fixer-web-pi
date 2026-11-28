// غلاف التشغيل المستقل للوحة الإدارة — تطبيق منفصل عن تطبيق العملاء/الفنيين.
// دخول واحد للمالك: Firebase Auth إيميل/باسورد + لازم مستنده يكون موجود في admins/{uid}.
// مفيش وضع عرض هنا: لو فايربيز مش متاح أو الحساب مش أدمن، اللوحة مش بتفتح.
(function () {
  // لوحة الإدارة وضعها حقيقي دائما — DEMO_MODE معرف false في firebase-config.js ويفضل كده
  if (typeof DEMO_MODE !== "undefined" && DEMO_MODE) { try { DEMO_MODE = false; } catch (_) {} }

  // App shim — admin.js بيعتمد على App.user و App.viewAdmin
  const App = { user: null };
  window.App = App;

  // أدوات كانت جاية من app.js في تطبيق العملاء
  window.svcIconImg = function (svc, cls) {
    const e = (svc && svc.icon) || "🛠️";
    return `<span class="${cls || ""}" style="font-size:${cls === "sm" ? "18px" : "26px"}">${e}</span>`;
  };
  window.fmtDate = function (v) {
    try {
      const d = v && v.toDate ? v.toDate() : new Date(v);
      if (isNaN(d)) return String(v || "");
      return d.toLocaleDateString("ar-EG", { day: "numeric", month: "short" }) + " " +
             d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
    } catch (_) { return String(v || ""); }
  };
  window.toast = function (msg, kind) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.className = kind || "";
    el.classList.remove("hidden");
    setTimeout(() => el.classList.add("hidden"), 3200);
  };
  window.openModal = function (html) {
    document.getElementById("modal").innerHTML = html;
    document.getElementById("modal-backdrop").classList.remove("hidden");
  };
  window.closeModal = function () {
    document.getElementById("modal-backdrop").classList.add("hidden");
    document.getElementById("modal").innerHTML = "";
  };
  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("modal-backdrop").addEventListener("click", e => {
      if (e.target.id === "modal-backdrop") window.closeModal();
    });
  });

  // ---------- الدخول ----------
  function showLogin() {
    document.getElementById("adm-login").classList.remove("hidden");
    document.getElementById("adm-topbar").classList.add("hidden");
    document.getElementById("screen").innerHTML = "";
  }
  function showApp() {
    document.getElementById("adm-login").classList.add("hidden");
    document.getElementById("adm-topbar").classList.remove("hidden");
  }

  async function gate(user) {
    if (!user) { showLogin(); return; }
    // لازم يكون أدمن — admins/{uid} من كونسول فايربيز فقط
    let ok = false;
    try { ok = await Store.isAdmin(user.uid); } catch (_) { ok = false; }
    if (!ok) {
      try { await firebase.auth().signOut(); } catch (_) {}
      showLogin();
      toast("الحساب ده مش مسجل كأدمن", "err");
      return;
    }
    App.user = { uid: user.uid, username: user.email };
    showApp();
    App.viewAdmin();
  }

  document.addEventListener("DOMContentLoaded", () => {
    const ok = initFirebase();
    if (!ok) {
      document.getElementById("adm-login").innerHTML =
        "<h1>🛠️ لوحة إدارة المُنقذ</h1><div class='adm-sub'>تعذر الاتصال بـ Firebase — جرب تحديث الصفحة</div>";
      return;
    }
    firebase.auth().onAuthStateChanged(gate);

    const go = async () => {
      const email = document.getElementById("adm-email").value.trim();
      const pass = document.getElementById("adm-pass").value;
      if (!email || !pass) { toast("اكتب الإيميل وكلمة السر", "err"); return; }
      try {
        await firebase.auth().signInWithEmailAndPassword(email, pass);
        // onAuthStateChanged هيستكمل البوابة
      } catch (e) {
        toast("فشل الدخول: " + (e.code === "auth/invalid-credential" || e.code === "auth/wrong-password" ? "بيانات غلط" : (e.message || e)), "err");
      }
    };
    document.getElementById("adm-go").onclick = go;
    document.getElementById("adm-pass").addEventListener("keydown", e => { if (e.key === "Enter") go(); });
    document.getElementById("adm-signout").onclick = () => firebase.auth().signOut();
  });
})();
