// طبقة ترجمة إضافية: عربي (المنقذ، RTL) / English (Fixer, LTR)
// تعمل بدون تعديل app.js: تخزن النص الأصلي لكل عنصر وتبدّله حسب اللغة.
(function () {
  const KEY = "fixer_lang";
  let lang = localStorage.getItem(KEY) || "ar";
  let applying = false;

  // [عربي, English] — الأطول أولاً عند التطبيق
  const PAIRS = [
    ["عاملات نظافة", "Cleaning Workers"],
    ["صيانة أجهزة كهربائية", "Appliance Repair"],
    ["تنظيف واجهات وزجاج", "Facade & Window Cleaning"],
    ["سباك طوارئ ٢٤ ساعة", "24h Emergency Plumber"],
    ["كهربائي طوارئ ٢٤ ساعة", "24h Emergency Electrician"],
    ["نقل وتركيب عفش", "Moving & Furniture Assembly"],
    ["تنظيف سجاد وموكيت", "Carpet Cleaning"],
    ["غسيل سيارات منزلي", "Home Car Wash"],
    ["زجاج وألوميتال", "Glass & Aluminum"],
    ["تنظيف خزانات", "Water Tank Cleaning"],
    ["دهانات وديكور", "Painting & Decor"],
    ["تكييف وتبريد", "AC & Cooling"],
    ["صيانة حدائق", "Garden Maintenance"],
    ["مكافحة حشرات", "Pest Control"],
    ["نجار أقفال", "Locksmith"],
    ["سباكة", "Plumbing"],
    ["كهرباء", "Electrical"],
    ["نجارة", "Carpentry"],
    ["خدمات منزلية موثوقة — الدفع بعملة Pi فقط", "Trusted home services — pay in Pi only"],
    ["π تسجيل الدخول بحساب Pi", "π Sign in with Pi"],
    ["🧪 دخول وضع العرض (للتجربة فقط)", "🧪 Enter demo mode (testing only)"],
    ["الدخول بحساب Pi فقط — مفيش إيميل أو باسورد.", "Pi account sign-in only — no email or password."],
    ["هيفتح Pi Browser يأكد هويتك.", "Pi Browser will verify your identity."],
    ["وضع العرض بيستخدم بيانات تجريبية محلية وبيشتغل بره Pi Browser للتطوير.", "Demo mode uses local mock data and works outside Pi Browser."],
    ["🧪 وضع العرض التجريبي — البيانات مش حقيقية", "🧪 Demo mode — data is not real"],
    ["اختار الخدمة اللي محتاجها", "Pick the service you need"],
    ["يبدأ من ", "From "],
    ["الخدمات", "Services"],
    ["الطلبات الواردة", "Incoming"],
    ["طلباتي", "My Orders"],
    ["الإشعارات", "Notifications"],
    ["الإدارة", "Admin"],
    ["حسابي", "My Account"],
    ["→ رجوع للخدمات", "← Back to services"],
    ["→ رجوع لطلباتي", "← Back to my orders"],
    ["جارٍ التحميل…", "Loading…"],
    ["مفيش فنيين متاحين للخدمة دي حاليا", "No technicians available for this service right now"],
    ["متاح دلوقتي", "Available now"],
    ["مش متاح", "Unavailable"],
    [" طلب مكتمل", " completed jobs"],
    ["لسه مفيش طلبات — اطلب أول خدمة من الصفحة الرئيسية", "No orders yet — request your first service from home"],
    ["✅ مدفوع بـ Pi", "✅ Paid with Pi"],
    ["⏳ الدفع عند الإتمام", "⏳ Pay on completion"],
    ["التفاصيل", "Details"],
    ["— تفاصيل الطلب", "— Order details"],
    ["الطلب مش موجود", "Order not found"],
    ["سعر الخدمة", "Service price"],
    ["عمولة التطبيق", "App commission"],
    ["صافي الفني", "Technician net"],
    ["العنوان بالتفصيل", "Full address"],
    ["رقم تليفون للتواصل", "Contact phone"],
    ["ملاحظات للفني (اختياري)", "Notes for the technician (optional)"],
    ["اشرح المشكلة أو المطلوب…", "Describe the issue or what's needed…"],
    ["الشارع، العمارة، الدور…", "Street, building, floor…"],
    ["π اطلب وادفع", "π Request & pay"],
    ["اطلب بدون دفع دلوقتي", "Request now, pay later"],
    ["إلغاء الطلب", "Cancel order"],
    ["إلغاء", "Cancel"],
    ["اطلب", "Request"],
    ["الفني", "Technician"],
    ["فني", "Technician"],
    ["اكتب العنوان ورقم التليفون", "Enter the address and phone number"],
    ["اتبعت الطلب للفني — هتدفع بـ Pi لما يخلص", "Request sent — you'll pay in Pi when the job is done"],
    ["تم الدفع بـ Pi بنجاح ✅", "Paid with Pi successfully ✅"],
    ["الدفع اتلغى — الطلب محفوظ وتقدر تدفع بعدين", "Payment cancelled — the order is saved and you can pay later"],
    ["الدفع بـ Pi بيشتغل من جوه Pi Browser — الطلب اتحفظ", "Pi payments work inside Pi Browser — order saved"],
    ["حصل خطأ في الدفع — الطلب اتحفظ", "Payment error — order saved"],
    ["افتح التطبيق من جوه Pi Browser", "Open the app inside Pi Browser"],
    ["فشل تسجيل الدخول: ", "Sign-in failed: "],
    ["الصفحة دي للأدمن بس", "Admins only"],
    ["لوحة الإدارة", "Admin Dashboard"],
    ["كل الطلبات", "All orders"],
    ["قيد الانتظار", "Pending"],
    ["جارٍ التنفيذ", "In progress"],
    ["مكتمل", "Completed"],
    ["ملغية", "Cancelled"],
    ["مدفوع", "Paid"],
    ["عمولات محصلة", "Collected commission"],
    ["نسبة العمولة", "Commission rate"],
    ["حفظ النسبة", "Save rate"],
    ["بتتطبق على الطلبات الجديدة بس. الافتراضي 5% زي ما اتفقنا.", "Applies to new orders only. Default is 5% as agreed."],
    ["آخر الطلبات", "Latest orders"],
    ["مفيش طلبات", "No orders"],
    ["عمولة ", "commission "],
    ["غير مدفوع", "Unpaid"],
    ["النسبة لازم تكون بين 0 و 50", "The rate must be between 0 and 50"],
    ["اتحفظت النسبة ✅", "Rate saved ✅"],
    ["فشل الحفظ: ", "Save failed: "],
    ["الطلبات الواردة ليك كفني", "Incoming orders for you as a technician"],
    ["مفيش طلبات واردة لحسابك حاليا", "No incoming orders for your account right now"],
    ["تليفون العميل:", "Client phone:"],
    ["ملاحظات: ", "Notes: "],
    ["ملاحظات", "Notes"],
    ["عميل", "Client"],
    ["✅ العميل دفع بـ Pi", "✅ Client paid with Pi"],
    ["صافيك ", "Your net "],
    ["قبول الطلب", "Accept"],
    ["تم الإتمام", "Mark done"],
    ["اعتذار", "Decline"],
    ["قبلت الطلب ✅", "Order accepted ✅"],
    ["اتسجل إن الشغل خلص — في انتظار دفع العميل", "Marked as done — waiting for the client to pay"],
    ["اتعتذر عن الطلب", "Order declined"],
    ["الدفع اتلغى", "Payment cancelled"],
    ["الدفع بـ Pi بيشتغل من جوه Pi Browser", "Pi payments work inside Pi Browser"],
    ["اتلغى الطلب", "Order cancelled"],
    ["العنوان", "Address"],
    ["التليفون", "Phone"],
    ["التاريخ", "Date"],
    ["السعر", "Price"],
    ["الدفع", "Payment"],
    ["⏳ لسه مدفعتش", "⏳ Not paid yet"],
    ["π ادفع ", "π Pay "],
    ["مفيش إشعارات", "No notifications"],
    ["اسم المستخدم في Pi", "Pi username"],
    ["الاسم بالكامل", "Full name"],
    ["حفظ", "Save"],
    ["اتحفظ ✅", "Saved ✅"],
    ["FIXER", "Fixer"],
  ];
  const SORTED = PAIRS.slice().sort((a, b) => b[0].length - a[0].length);

  function translateStr(s) {
    let out = s;
    for (const [ar, en] of SORTED) out = out.split(ar).join(en);
    out = out.split("المنقذ").join("Fixer");
    return out;
  }

  function applyToNode(node) {
    if (node.__i18nOrig === undefined) node.__i18nOrig = node.textContent;
    let t = lang === "en"
      ? translateStr(node.__i18nOrig)
      : node.__i18nOrig.split("FIXER").join("المنقذ");
    if (node.textContent !== t) node.textContent = t;
  }

  function walk(root) {
    if (!root) return;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        if (!n.textContent.trim()) return NodeFilter.FILTER_REJECT;
        const p = n.parentElement;
        if (p && (p.tagName === "SCRIPT" || p.tagName === "STYLE")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const nodes = [];
    while (tw.nextNode()) nodes.push(tw.currentNode);
    nodes.forEach(applyToNode);
    root.querySelectorAll("[placeholder]").forEach(el => {
      if (el.__i18nPh === undefined) el.__i18nPh = el.getAttribute("placeholder");
      const ph = lang === "en" ? translateStr(el.__i18nPh) : el.__i18nPh;
      if (el.getAttribute("placeholder") !== ph) el.setAttribute("placeholder", ph);
    });
  }

  function applyAll() {
    if (applying) return;
    applying = true;
    try {
      document.documentElement.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
      document.documentElement.setAttribute("lang", lang);
      document.title = lang === "ar"
        ? "المنقذ × Pi — خدمات منزلية بعملة Pi"
        : "Fixer × Pi — home services paid in Pi";
      walk(document.getElementById("app"));
      walk(document.getElementById("toast"));
      const btn = document.getElementById("lang-switch");
      if (btn) btn.textContent = lang === "ar" ? "🌐 English" : "🌐 عربي";
    } finally {
      applying = false;
    }
  }

  function ensureButton() {
    if (document.getElementById("lang-switch")) return;
    if (!document.getElementById("lang-switch-style")) {
      const st = document.createElement("style");
      st.id = "lang-switch-style";
      st.textContent = `#lang-switch{position:fixed;bottom:84px;inset-inline-end:12px;z-index:250;border:none;cursor:pointer;background:#FFB300;color:#3A2F00;font-family:'Tajawal','Poppins',sans-serif;font-size:13px;font-weight:700;padding:8px 16px;border-radius:20px;box-shadow:0 4px 0 #BF8600;transition:transform .08s,box-shadow .08s}#lang-switch:active{transform:translateY(4px);box-shadow:0 0 0 transparent}`;
      document.head.appendChild(st);
    }
    const b = document.createElement("button");
    b.id = "lang-switch";
    b.textContent = lang === "ar" ? "🌐 English" : "🌐 عربي";
    b.onclick = () => {
      lang = lang === "ar" ? "en" : "ar";
      localStorage.setItem(KEY, lang);
      applyAll();
    };
    document.body.appendChild(b);
  }

  // تواريخ حسب اللغة (يستبدل fmtDate المعرفة في app.js)
  window.fmtDate = function (v) {
    try {
      const d = v && v.toDate ? v.toDate() : new Date(v);
      if (isNaN(d)) return "";
      return d.toLocaleString(lang === "ar" ? "ar-EG" : "en-GB", { dateStyle: "medium", timeStyle: "short" });
    } catch { return ""; }
  };

  let timer = null;
  const obs = new MutationObserver(() => {
    if (applying) return;
    clearTimeout(timer);
    timer = setTimeout(() => { ensureButton(); applyAll(); }, 180);
  });

  window.addEventListener("DOMContentLoaded", () => {
    ensureButton();
    applyAll();
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  });
})();
