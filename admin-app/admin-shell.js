// غلاف التشغيل المستقل للوحة الإدارة — تطبيق منفصل عن تطبيق العملاء/الفنيين.
// دخول واحد للمالك: Firebase Auth إيميل/باسورد + لازم مستنده يكون موجود في admins/{uid}.
// مفيش وضع عرض هنا: لو فايربيز مش متاح أو الحساب مش أدمن، اللوحة مش بتفتح.
(function () {
  // الوضع الحقيقي هو الأساسي. وضع التجربة (?demo=1) بيشتغل ببيانات محلية في المتصفح بس:
  // مفيش اتصال بفايربيز ولا قراءة ولا كتابة على بيانات حقيقية، وبانر واضح فوق.
  const IS_DEMO = /[?&]demo=1\b/.test(location.search);
  try { DEMO_MODE = IS_DEMO; } catch (_) {}
  const LANG = () => (localStorage.getItem("fixer_lang") || "ar") === "ar" ? "ar" : "en";
  const tt = (ar, en) => LANG() === "ar" ? ar : en;
  window.ADM_IS_DEMO = IS_DEMO;

  // App shim — admin.js بيعتمد على App.user و App.viewAdmin
  const App = { user: null };
  window.App = App;

  // أدوات كانت جاية من app.js في تطبيق العملاء
  // فتح تفاصيل الطلب (admin.js بينادي App.go("orderDetails", id))
  App.go = function (route, id) {
    if (route === "orderDetails" && id && window.AdminPanel && AdminPanel.orderModal) AdminPanel.orderModal(id);
  };
  window.svcIconImg = function (svc, cls) {
    const e = (svc && svc.icon) || "🛠️";
    return `<span class="${cls || ""}" style="font-size:${cls === "sm" ? "18px" : "26px"}">${e}</span>`;
  };
  window.fmtDate = function (v) {
    try {
      const d = v && v.toDate ? v.toDate() : new Date(v);
      if (isNaN(d)) return String(v || "");
      const loc = LANG() === "ar" ? "ar-EG" : "en-GB";
      return d.toLocaleDateString(loc, { day: "numeric", month: "short" }) + " " +
             d.toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit" });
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

  // ---------- اللغة والثيم ----------
  const root = document.documentElement;
  function paintTools() {
    document.querySelectorAll("[data-ar]").forEach(el => { el.textContent = tt(el.dataset.ar, el.dataset.en); });
    const dark = root.dataset.theme === "dark", purple = localStorage.getItem("fixer_palette") === "purple";
    document.querySelectorAll('[data-act="lang"]').forEach(b => { b.textContent = LANG() === "ar" ? "EN" : "عربي"; b.title = tt("English", "عربي"); });
    document.querySelectorAll('[data-act="theme"]').forEach(b => { b.textContent = dark ? "☀️" : "🌙"; b.title = tt("وضع داكن / فاتح", "Dark / light"); });
    document.querySelectorAll('[data-act="palette"]').forEach(b => { b.textContent = purple ? "🔵" : "🟣"; b.title = tt("الثيمات", "Themes"); });
    root.lang = LANG(); root.dir = LANG() === "ar" ? "rtl" : "ltr";
    document.title = tt("لوحة إدارة المُنقذ", "Fixer admin panel");
    const ph = { "adm-email": "admin@example.com" };
    const bn = document.getElementById("adm-demo-banner");
    if (bn) {
      bn.classList.toggle("hidden", !IS_DEMO);
      bn.textContent = tt("🧪 وضع تجربة: بيانات وهمية محلية في المتصفح. مفيش اتصال بفايربيز ومفيش حاجة بتتحفظ.", "🧪 Demo mode: fake local data in your browser. No Firebase connection, nothing is saved.");
    }
  }
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("[data-act]");
    if (!b || !b.classList.contains("adm-ic")) return;
    const a = b.dataset.act;
    if (a === "lang") { localStorage.setItem("fixer_lang", LANG() === "ar" ? "en" : "ar"); location.reload(); return; }
    if (a === "theme") {
      if (root.dataset.theme === "dark") { delete root.dataset.theme; delete root.dataset.palette; localStorage.setItem("fixer_theme", "light"); }
      else { root.dataset.theme = "dark"; localStorage.setItem("fixer_theme", "dark"); if (localStorage.getItem("fixer_palette") === "purple") root.dataset.palette = "purple"; }
    }
    if (a === "palette") {
      const toP = localStorage.getItem("fixer_palette") !== "purple";
      localStorage.setItem("fixer_palette", toP ? "purple" : "navy");
      root.dataset.theme = "dark"; localStorage.setItem("fixer_theme", "dark");
      if (toP) root.dataset.palette = "purple"; else delete root.dataset.palette;
    }
    paintTools();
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
      toast(tt("الحساب ده مش مسجل كأدمن", "This account is not registered as admin"), "err");
      return;
    }
    App.user = { uid: user.uid, username: user.email };
    showApp();
    App.viewAdmin();
  }

  document.addEventListener("DOMContentLoaded", () => {
    paintTools();
    if (IS_DEMO) {
      App.user = { uid: "demo-admin", username: "demo" };
      showApp();
      document.getElementById("adm-signout").onclick = () => { location.href = location.pathname; };
      App.viewAdmin();
      return;
    }
    const ok = initFirebase();
    if (!ok) {
      document.getElementById("adm-login").innerHTML =
        "<h1>🛠️ " + tt("لوحة إدارة المُنقذ", "Fixer admin panel") + "</h1><div class='adm-sub'>" + tt("تعذر الاتصال بـ Firebase — جرب تحديث الصفحة", "Could not reach Firebase. Try refreshing.") + "</div>";
      return;
    }
    firebase.auth().onAuthStateChanged(gate);

    const go = async () => {
      const email = document.getElementById("adm-email").value.trim();
      const pass = document.getElementById("adm-pass").value;
      if (!email || !pass) { toast(tt("اكتب الإيميل وكلمة السر", "Enter email and password"), "err"); return; }
      try {
        await firebase.auth().signInWithEmailAndPassword(email, pass);
        // onAuthStateChanged هيستكمل البوابة
      } catch (e) {
        toast(tt("فشل الدخول: ", "Sign-in failed: ") + (e.code === "auth/invalid-credential" || e.code === "auth/wrong-password" ? tt("بيانات غلط", "wrong credentials") : (e.message || e)), "err");
      }
    };
    document.getElementById("adm-go").onclick = go;
    document.getElementById("adm-pass").addEventListener("keydown", e => { if (e.key === "Enter") go(); });
    document.getElementById("adm-signout").onclick = () => firebase.auth().signOut();
  });
})();
