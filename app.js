// Verified badge: gold shield with a navy check (user-approved design, option "ب")
function fxShield(px) {
  const n = px || 16;
  return `<svg class="fx-shield" width="${n}" height="${n}" viewBox="0 0 24 24" aria-hidden="true" style="flex:0 0 auto;vertical-align:-3px"><defs><linearGradient id="fxsg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD36B"/><stop offset="1" stop-color="#F8B020"/></linearGradient></defs><path d="M12 1.6l8.4 3.1v6.3c0 5.1-3.5 9.2-8.4 11.4C7.1 20.2 3.6 16.1 3.6 11V4.7z" fill="url(#fxsg)" stroke="#B07500" stroke-width="1"/><path d="M7.6 12.2l3.1 3.1 5.8-6.2" fill="none" stroke="#002048" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
window.fxShield = fxShield;
// التطبيق — توجيه الشاشات والعرض (نسخة Pi الويب من فيكسر)

const App = {
  user: null,        // { uid: "pi_...", piUid, username, fullName, phone, address }
  route: "home",
  routeArg: null,
  _backStack: [],    // سجل التنقل الداخلي لزر الرجوع العام

  async boot() {
    // MEASURE-ONLY
    const _tBoot = (window.performance && performance.now) ? performance.now() : Date.now();
    const piReady = PiAuth.init();
    const fbReady = initFirebase();
    window.FX_TIMING = Object.assign(window.FX_TIMING || {}, {
      bootMs: Math.round(((window.performance && performance.now) ? performance.now() : Date.now()) - _tBoot),
      fbOk: !!fbReady, piReady: !!piReady, t0: _tBoot
    });
    // وضع العرض: لو Pi SDK مش متاح، أو لو ?demo=1 موجود (للتطوير والتصوير فقط)
    const forceDemo = new URLSearchParams(location.search).get("demo") === "1";
    DEMO_MODE = !piReady || forceDemo;
    if (DEMO_MODE) console.warn("وضع العرض التجريبي — Pi SDK غير متاح أو demo=1");

    // للتطوير فقط: ?demo=1 يدخل وضع العرض تلقائيا
    if (forceDemo) {
      await this.finishLogin("pi_demo_client", "demo_user");
      return;
    }
    this.renderLogin();
    // تسخين الباك إند في الخلفية: دالة فيرسل بتنام، وأول نداء بعد السكون بيدفع تمن الإقلاع.
    // بنبعته بدل ما نستناه، فمش بيأخر فتح الشاشة ولا بيمنع المستخدم من أي حاجة.
    this.warmBackend();
  },

  // نداء تسخين واحد لكل جلسة: بيصحّي دالة الباك إند قبل ما المستخدم يدوس دخول
  warmBackend() {
    try {
      if (sessionStorage.getItem("fx_backend_warm")) return;
      sessionStorage.setItem("fx_backend_warm", "1");
      if (typeof PI_BACKEND_URL !== "string" || !PI_BACKEND_URL) return;
      fetch(PI_BACKEND_URL + "/", { method: "GET", cache: "no-store", mode: "cors" }).catch(() => {});
    } catch (_) {}
  },

  // ---------- دخول ----------
  renderLogin() {
    document.getElementById("topbar").classList.add("hidden");
    const s = document.getElementById("screen");
    s.innerHTML = `
      <div class="login-wrap">
        <button class="fx2-ob-back fx-login-back" id="login-back" type="button" aria-label="رجوع / Back"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M15 5 L8 12 L15 19" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <div class="login-hero">🛠️</div>
        <h1>FIXER <span style="color:var(--pi-purple)">×</span> π</h1>
        <div class="tagline">${STR.appTagline}</div>
        <div class="login-card">
          <button class="btn btn-pi btn-block" id="btn-pi-login">π تسجيل الدخول بحساب Pi</button>
          ${DEMO_MODE ? `<button class="btn btn-ghost btn-block" id="btn-demo-login">🧪 دخول وضع العرض (للتجربة فقط)</button>` : ""}
        </div>
      </div>`;

    const piBtn = document.getElementById("btn-pi-login");
    const piLabel = piBtn.textContent;
    piBtn.onclick = async () => {
      // ضغطة تانية أثناء الدخول بتتجاهل (كانت بتشغّل Pi.authenticate مرتين وتطلع خطأ أو تعطّل الدخول)
      if (this._loginBusy) return;
      // لو Pi SDK اتحمل بعد بدء التطبيق، نجرّب نشغّله دلوقتي بدل ما نقول "افتح من Pi Browser" غلط
      if (!PiAuth.available) { try { if (PiAuth.init()) DEMO_MODE = false; } catch (_) {} }
      if (!PiAuth.available) return toast("افتح التطبيق من جوه Pi Browser", "err");
      this._loginBusy = true;
      const cur = document.getElementById("btn-pi-login");
      if (cur) { cur.disabled = true; cur.textContent = "⏳ جارٍ تسجيل الدخول…"; }
      const slow = setTimeout(() => toast("لسه بنكمّل تسجيل الدخول… ثواني", "ok"), 8000);
      const release = () => { clearTimeout(slow); clearTimeout(wd); this._loginBusy = false; const b = document.getElementById("btn-pi-login"); if (b) { b.disabled = false; b.textContent = piLabel; } };
      // لو Pi ما ردّش خالص، نفك الزر بعد 45 ثانية ونوضّح بدل ما يفضل معلّق
      const wd = setTimeout(() => { if (this._loginBusy) { toast("تسجيل الدخول اتأخر. اضغط تاني للمحاولة", "err"); release(); } }, 45000);
      try {
        // استرجاع أي دفعة سابقة غير مكتملة قبل الدخول (نفس تدفق صفحة التجربة)
        const _tPi = (window.performance && performance.now) ? performance.now() : Date.now();
        const piUser = await PiAuth.authenticate((payment) => PiAuth.handleIncompletePayment(payment));
        // نص واضح بدل الزر الصامت: الخطوة الجاية بتحصل على الباك إند وممكن تاخد ثواني
        try { const st = document.getElementById("btn-pi-login"); if (st) st.textContent = "بنجهز حسابك…"; } catch (_) {}
        // MEASURE-ONLY
        try { window.FX_TIMING = Object.assign(window.FX_TIMING || {}, { piMs: Math.round(((window.performance && performance.now) ? performance.now() : Date.now()) - _tPi) }); } catch (_) {}
        // دخول Firebase بتوكن مخصص من الباك إند (pi_<uid>) — مطلوب لقواعد Firestore قبل أي قراءة
        const _tFb = (window.performance && performance.now) ? performance.now() : Date.now();
        await PiAuth.signInToFirebase();
        // MEASURE-ONLY
        try { window.FX_TIMING = Object.assign(window.FX_TIMING || {}, { fbAuthMs: Math.round(((window.performance && performance.now) ? performance.now() : Date.now()) - _tFb) }); } catch (_) {}
        await this.finishLogin(Store.piUid(piUser.uid), piUser.username);
        release();
      } catch (e) { release(); toast("فشل تسجيل الدخول: " + (e.message || e), "err"); }
    };

    const loginBack = document.getElementById("login-back");
    if (loginBack) loginBack.onclick = () => { if (window.FX2 && typeof FX2.backToLocation === "function") FX2.backToLocation(); };

    const demoBtn = document.getElementById("btn-demo-login");
    if (demoBtn) demoBtn.onclick = () => this.finishLogin("pi_demo_client", "demo_user");
  },

  async finishLogin(uid, username) {
    this.user = { uid, piUid: uid, username };
    const profile = await Store.getClient(uid);
    if (profile) Object.assign(this.user, profile);
    this.renderShell();
    // للتطوير: استعادة الشاشة من الـ hash (مثال: #/providers/plumbing)
    const m = location.hash.match(/^#\/(\w+)(?:\/(.+))?$/);
    if (m && m[1] !== "home") this.go(m[1], m[2] ? decodeURIComponent(m[2]) : null);
    else this.go("home");
  },

  // ---------- الهيكل ----------
  renderShell() {
    this._backStack = [];
    document.getElementById("topbar").classList.remove("hidden");
    const nav = document.getElementById("main-nav");
    const isProv = localStorage.getItem("fixer_role") === "provider";
    if (this.user && this.user.visitor) {
      const tr = (ar, en) => ((localStorage.getItem("fixer_lang") || "ar") === "ar" ? ar : en);
      nav.innerHTML = `<button data-r="home">${tr("الخدمات", "Services")}</button><button data-r="login">${tr("تسجيل الدخول", "Sign in")}</button>`;
      nav.querySelectorAll("button").forEach(b => b.onclick = () => this.go(b.dataset.r));
      document.getElementById("user-chip").innerHTML = `<b>${tr("زائر", "Visitor")}</b>`;
      return;
    }
    nav.innerHTML = isProv ? `
      <button data-r="home">الرئيسية</button>
      <button data-r="chats">الشات</button>
      <button data-r="notifications">الإشعارات</button>
      <button data-r="profile">حسابي</button>` : `
      <button data-r="home">الخدمات</button>
      <button data-r="chats">الشات</button>
      <button data-r="orders">طلباتي</button>
      <button data-r="notifications">الإشعارات</button>
      <button data-r="profile">حسابي</button>`;
    nav.querySelectorAll("button").forEach(b => b.onclick = () => this.go(b.dataset.r));
    document.getElementById("user-chip").innerHTML = `π <b>@${esc(this.user.username || "")}</b>`;
  },

  go(route, arg, _isBack) {
    if (arg === undefined) arg = null;
    if (!_isBack && this.route && (this.route !== route || String(this.routeArg) !== String(arg))) {
      this._backStack.push({ route: this.route, arg: this.routeArg });
      if (this._backStack.length > 50) this._backStack.shift();
    }
    if (this.user && this.user.visitor) {
      if (route === "login") { this.visitorSignIn(); return; }
      if (route !== "home") { this.route = route; this.routeArg = arg; this.visitorGate(); this._renderBackBtn(); return; }
    }
    this.route = route; this.routeArg = arg;
    try { location.hash = "/" + route + (arg ? "/" + encodeURIComponent(arg) : ""); } catch (_) {}
    document.querySelectorAll("#main-nav button").forEach(b =>
      b.classList.toggle("active", b.dataset.r === route));
    const fn = {
      home: () => this.viewHome(),
      myServices: () => this.viewMyServices(),
      chats: () => this.viewChats(),
      providers: () => this.viewProviders(arg),
      orders: () => this.viewOrders(),
      incoming: () => this.viewIncoming(),
      admin: () => this.viewAdmin(),
      orderDetails: () => this.viewOrderDetails(arg),
      notifications: () => this.viewNotifications(),
      profile: () => this.viewProfile(),
      support: () => { if (window.FX6) FX6.view(); },
    }[route];
    if (fn) fn();
    this._renderBackBtn();
  },

  // ---------- وضع الزائر: قراءة فقط ----------
  visitorSignIn() {
    // يرجّع لاختيار نوع الحساب بعدين دخول Pi — ولا يكتب أي بيانات
    try { localStorage.removeItem("fixer_role"); } catch (_) {}
    location.reload();
  },

  visitorGate() {
    const tr = (ar, en) => ((localStorage.getItem("fixer_lang") || "ar") === "ar" ? ar : en);
    document.querySelectorAll("#main-nav button").forEach(b => b.classList.remove("active"));
    document.getElementById("screen").innerHTML = `
      <div class="empty-state" style="padding-top:40px">
        <div style="font-size:42px;margin-bottom:10px">🔒</div>
        <div class="section-title" style="justify-content:center">${tr("سجّل دخولك بحساب Pi عشان تكمل", "Sign in with Pi to continue")}</div>
        <p style="margin:6px 0 18px">${tr("قوائم الفنيين والطلبات والشات متاحة بعد تسجيل الدخول بحساب Pi.", "Technician lists, orders and chat are available after you sign in with Pi.")}</p>
        <button class="btn btn-pi" id="v-gate-signin" type="button">${tr("تسجيل الدخول بحساب Pi", "Sign in with Pi")}</button>
      </div>`;
    document.getElementById("v-gate-signin").onclick = () => this.visitorSignIn();
  },

  // ---------- زر الرجوع العام ----------
  // لو الشاشة فيها زر رجوع خاص بيها (شات الطلب، المكافآت…) بينفذه، وإلا يرجع خطوة في سجل التنقل
  back() {
    const inline = document.querySelector("#screen .back-link");
    if (inline) { inline.click(); return; }
    const prev = this._backStack.pop();
    if (prev) this.go(prev.route, prev.arg, true);
    else if (this.route !== "home") this.go("home", null, true);
  },

  _renderBackBtn() {
    let b = document.getElementById("fx-gback");
    if (!b) {
      b = document.createElement("button");
      b.id = "fx-gback";
      b.className = "fx-gback";
      b.type = "button";
      b.setAttribute("aria-label", "رجوع / Back");
      b.innerHTML = '<svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\"><path d=\"M15 5 L8 12 L15 19\" stroke=\"currentColor\" stroke-width=\"2.6\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>';
      b.onclick = () => this.back();
      const tb = document.getElementById("topbar");
      tb.insertBefore(b, tb.firstChild);
    }
    const show = !!this.user && (this._backStack.length > 0 || !!document.querySelector("#screen .back-link"));
    b.classList.toggle("hidden", !show);
  },

  // أفاتار موحّد: صورة المستخدم لو موجودة، وإلا دائرة محايدة بأول حرف من اسمه
  avatarHTML(u, cls) {
    const name = ((u && (u.fullName || u.username)) || "").trim();
    if (u && u.photo) return `<span class="fx-avatar ${cls || ""}"><img src="${esc(u.photo)}" alt="${esc(name)}"></span>`;
    return `<span class="fx-avatar fx-avatar-ph ${cls || ""}">${esc(name.charAt(0).toUpperCase() || "•")}</span>`;
  },


  // الأفاتار الافتراضي (من غير صورة): شخص رأس وكتفين بدهبي لامع، SVG داخلي من غير خلفية ولا لوحة.
  // إضاءة من فوق: تدرج دهبي فاتح ← غامق، لمعة معدنية على الرأس والكتف، وحافة غامقة خفيفة للعمق. معرّفات التدرج فريدة لكل نسخة.
  defaultAvatarSVG(size) {
    const n = (App._avSeq = (App._avSeq || 0) + 1), id = "fxav" + n, s = size || 44;
    return `<svg class="fx-avatar-default" width="${s}" height="${s}" viewBox="0 0 44 44" role="img" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE9A3"/><stop offset=".45" stop-color="#F8B020"/><stop offset="1" stop-color="#A86A00"/></linearGradient>
        <radialGradient id="${id}h" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#FFF6CF"/><stop offset=".4" stop-color="#FFC93C"/><stop offset="1" stop-color="#B27300"/></radialGradient>
        <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      </defs>
      <path d="M5.5 41c0-9.2 7-14.6 16.5-14.6S38.5 31.8 38.5 41c0 .9-.7 1.5-1.6 1.5H7.1c-.9 0-1.6-.6-1.6-1.5z" fill="url(#${id}b)" stroke="#8A5A00" stroke-opacity=".55" stroke-width=".8"/>
      <path d="M9.2 36.6c1.2-5.2 5.6-8.2 12.8-8.2 3.3 0 6 .6 8 1.9-2-.7-4.4-1-7.2-1-6.9 0-11.6 2.4-13.6 7.3z" fill="url(#${id}s)" opacity=".7"/>
      <circle cx="22" cy="14.2" r="9" fill="url(#${id}h)" stroke="#8A5A00" stroke-opacity=".55" stroke-width=".8"/>
      <ellipse cx="18.6" cy="9.6" rx="4.6" ry="2.7" transform="rotate(-24 18.6 9.6)" fill="url(#${id}s)"/>
    </svg>`;
  },

  // علامة بروفايل جنب اسم الطرف التاني في كارت الطلب: بتفتح ملفه (عرض فقط، نفس نافذة الشات)
  peerBadge(o, viewerIsClient) {
    const t = (ar, en) => ((localStorage.getItem("fixer_lang") || "ar") === "ar" ? ar : en);
    const name = viewerIsClient ? (o.providerName || "") : (o.clientName || "");
    const uid = viewerIsClient ? o.providerId : o.clientId;
    this._peerOrders = this._peerOrders || {}; this._peerOrders[o.id] = o;
    const photo = (this._peerPhoto && this._peerPhoto[uid]) || "";
    const lbl = viewerIsClient ? t("ملف مقدم الخدمة", "Provider profile") : t("ملف العميل", "Client profile");
    return `<button type="button" class="fx-peer-btn fx-peer-badge ${photo ? "fx-peer-photo" : "fx-peer-default"}" data-oid="${esc(o.id)}" data-peer="${esc(uid || "")}" aria-label="${lbl}" title="${lbl}">${photo ? this.avatarHTML({ fullName: name, photo }, "fx-avatar-sm") : this.defaultAvatarSVG(44)}</button>`;
  },
  wirePeerBadges(root, viewerIsClient) {
    this._peerPhoto = this._peerPhoto || {};
    const demo = (typeof DEMO_MODE !== "undefined" && DEMO_MODE) || !(typeof db === "function" && db());
    const safeImg = u => (typeof u === "string" && (u.indexOf("data:image/jpeg;base64,") === 0 || u.indexOf("https://") === 0)) ? u : "";
    const seen = {};
    root.querySelectorAll(".fx-peer-badge").forEach(b => {
      b.onclick = (e) => {
        e.stopPropagation(); e.preventDefault();
        const o = (this._peerOrders || {})[b.dataset.oid];
        if (o && window.RealChat && RealChat.showPeer) RealChat.showPeer(o, viewerIsClient, viewerIsClient ? o.providerName : o.clientName);
      };
      const uid = b.dataset.peer;
      if (demo || !uid || this._peerPhoto[uid] !== undefined || seen[uid]) return;
      seen[uid] = 1;
      // الصورة بتتحمل بعد الرسم، ولو القواعد منعت القراءة بنفضل على أول حرف من الاسم
      db().collection(viewerIsClient ? "providers" : "clients").doc(uid).get().then(d => {
        const p = d.exists ? d.data() : null;
        const ph = p ? safeImg(viewerIsClient ? (p.profileImageUrl || p.photo) : p.photo) : "";
        this._peerPhoto[uid] = ph;
        if (!ph) return;
        root.querySelectorAll('.fx-peer-badge[data-peer="' + uid + '"]').forEach(x => {
          const o = (this._peerOrders || {})[x.dataset.oid] || {};
          x.classList.remove("fx-peer-default"); x.classList.add("fx-peer-photo");
          x.innerHTML = this.avatarHTML({ fullName: viewerIsClient ? o.providerName : o.clientName, photo: ph }, "fx-avatar-sm");
        });
      }).catch(() => { this._peerPhoto[uid] = ""; });
    });
  },

  // ---------- الخدمات ----------
  viewHome() {
    // فصل الأدوار: الفني ليه لوحته الخاصة، العميل يشوف شبكة الخدمات
    if (localStorage.getItem("fixer_role") === "provider" && typeof App.viewProviderHome === "function") { App.viewProviderHome(); return; }
    const s = document.getElementById("screen");
    const tt = (ar, en) => ((localStorage.getItem("fixer_lang") || "ar") === "ar" ? ar : en);
    const isVisitor = !!(this.user && this.user.visitor);
    const photo = (typeof App.svcPhoto === "function")
      ? App.svcPhoto
      : (key) => `<div class="fx2-svc-photo"><div class="fx2-svc-fb">${svcIconImg(serviceByKey(key) || { icon: "🛠️" })}</div></div>`;
    s.innerHTML = `
      ${DEMO_MODE ? `<div class="demo-banner">🧪 وضع العرض التجريبي — البيانات مش حقيقية</div>` : ""}
      ${isVisitor ? `<div class="fx-visitor-bar"><span>${tt("أنت بتتصفح كزائر — سجّل دخولك بحساب Pi عشان تطلب خدمة", "You are browsing as a visitor. Sign in with Pi to request a service")}</span><button class="btn btn-gold btn-sm" id="v-bar-signin" type="button">${tt("تسجيل الدخول", "Sign in")}</button></div>` : ""}
      <div class="section-title">اختار الخدمة اللي محتاجها</div>
      <div class="${isVisitor ? "" : "grid "}fx2-svc-grid fx2-home-grid">
        ${SERVICE_CATALOG.map(svc => `
          <div class="fx2-svc-card" data-key="${svc.key}">
            ${photo(svc.key)}
            <div class="fx2-svc-info"><b>${tt(svc.ar, svc.en)}</b><span>يبدأ من ${svc.basePrice} π</span></div>
          </div>`).join("")}
      </div>`;
    s.querySelectorAll(".fx2-svc-card").forEach(c => c.onclick = () => this.go("providers", c.dataset.key));
    const vb = document.getElementById("v-bar-signin");
    if (vb) vb.onclick = () => this.visitorSignIn();
  },

  // ---------- مقدمو الخدمة ----------
  async viewProviders(specialtyKey) {
    const svc = serviceByKey(specialtyKey);
    const s = document.getElementById("screen");
    s.innerHTML = `<div class="section-title">${svcIconImg(svc, "sm")} ${svc ? svc.ar : ""}</div>${guaranteeHTML()}<div class="list" id="plist"><div class="empty-state">جارٍ التحميل…</div></div>`;

    const all = await Store.listProviders(specialtyKey);
    const list = document.getElementById("plist");
    const tr = (ar, en) => ((localStorage.getItem("fixer_lang") || "ar") === "ar" ? ar : en);
    const hasGeo = typeof Geo !== "undefined";
    const g = hasGeo ? Geo.rank(all) : { list: all, hasLoc: false, hidden: 0 };
    const providers = g.list;
    if (hasGeo) list.parentElement.insertBefore(Geo.bar(() => this.viewProviders(specialtyKey)), list);
    if (!providers.length) {
      const more = hasGeo && g.hidden > 0 && Geo.canWiden()
        ? `<br><button class="btn btn-gold btn-sm" id="pv-wide" type="button" style="margin-top:10px">${tr("وسّع النطاق", "Widen the range")}</button>` : "";
      list.innerHTML = `<div class="empty-state">${g.hidden > 0 ? tr("مفيش فنيين في النطاق ده", "No technicians in this range") : "مفيش فنيين متاحين للخدمة دي حاليا"}${more}</div>`;
      const w = document.getElementById("pv-wide");
      if (w) w.onclick = () => { Geo.widenRadius(); this.viewProviders(specialtyKey); };
      return;
    }
    list.innerHTML = providers.map((p, i) => `
      <div class="card provider-card" data-i="${i}">
        <div class="avatar">${p.accountType === "company" ? "🏢" : "👷"}</div>
        <div class="info">
          <div class="name">${esc(p.fullName || p.companyName || "فني")}${p.verified === true ? ` <span class="fx-vwrap" title="${tr("تمت مراجعة الملف من فريق المُنقذ", "Profile reviewed by the Fixer team")}"><span class="fx-vshield">${fxShield(15)}</span><span class="fx-vbadge">${tr("فني موثّق", "Verified")}</span></span>` : ""}${Number(p.ratingCount) > 0 && p.ratingAvg != null ? ` <span style="font-size:12px;color:#B07500;font-weight:700">⭐ ${Number(p.ratingAvg).toFixed(1)} (${Number(p.ratingCount)})</span>` : ""}</div>
          <div class="meta">
            <span class="${p.isOnline ? "online-dot" : "offline-dot"}"></span>${p.isOnline ? "متاح دلوقتي" : "مش متاح"}
            ${p._km != null ? " · " + Geo.fmtKm(p._km) : ""}
            · ${esc(p.city || "")}${p.governorate ? "، " + esc(p.governorate) : ""}
            ${p.jobsDone ? ` · ${p.jobsDone} طلب مكتمل` : ""}
          </div>
        </div>
        <button class="btn btn-pi btn-sm">اطلب</button>
      </div>`).join("");
    list.querySelectorAll(".provider-card").forEach(c =>
      c.onclick = () => this.openOrderModal(providers[+c.dataset.i], svc));
  },

  // ---------- الشات بين العميل والفني (مرتبط بالطلبات) ----------
  async viewChats() {
    const s = document.getElementById("screen");
    const isProvChat = localStorage.getItem("fixer_role") === "provider";
    s.innerHTML = `<div class="section-title" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">${isProvChat ? "الشات مع العملاء" : "الشات مع الفنيين"}<button class="btn btn-ghost btn-sm" id="clr-notifs" type="button">🧹 مسح الإشعارات</button></div><div class="list" id="clist"><div class="empty-state">جارٍ التحميل…</div></div>`;
    this.wireClearNotifications();
    const orders = isProvChat ? await Store.providerOrders(this.user.uid) : await Store.myOrders(this.user.uid);
    const list = document.getElementById("clist");
    if (!orders.length) { list.innerHTML = `<div class="empty-state">${isProvChat ? "مفيش محادثات لسه — هتظهر هنا أول ما يوصلك طلب" : "مفيش محادثات لسه — اطلب خدمة الأول من الصفحة الرئيسية"}</div>`; return; }
    let unreadSet = new Set(), unreadChatCount = 0;
    try { const ns = (await Store.myNotifications(this.user.uid)).filter(n => n.type === "chat" && !n.read); unreadChatCount = ns.length; unreadSet = new Set(ns.filter(n => n.orderId).map(n => n.orderId)); } catch (_) {}
    const oldMark = document.getElementById("mark-chats-read"); if (oldMark) oldMark.remove();
    if (unreadChatCount > 0) {
      list.insertAdjacentHTML("beforebegin", `<button class="btn btn-ghost btn-sm" id="mark-chats-read" type="button" style="margin-bottom:10px">تعليم الكل كمقروء</button>`);
      const mb = document.getElementById("mark-chats-read");
      mb.onclick = async () => {
        mb.disabled = true;
        try { await Store.markAllChatRead(this.user.uid); toast("تم تعليم رسائل الشات كمقروء ✅", "ok"); }
        catch (_) { toast("مش قادر أعلّم الرسائل كمقروءة دلوقتي", "err"); mb.disabled = false; return; }
        try { if (window.FX5 && FX5.refresh) FX5.refresh(); } catch (_) {}
        this.viewChats();
      };
    }
    const sorted = orders.map((o, i) => ({ o, i })).sort((a, b) => (unreadSet.has(b.o.id) - unreadSet.has(a.o.id)) || (a.i - b.i)).map(x => x.o);
    list.innerHTML = sorted.map(o => {
      const svc = serviceByKey(o.specialtyKey);
      const st = ORDER_STATUSES[o.statusKey] || ORDER_STATUSES.statusPending;
      const isNew = unreadSet.has(o.id);
      return `
      <div class="card order-card${isNew ? " fx-unread" : ""}" data-id="${o.id}">
        <div class="order-head">
          <div class="order-title">${isNew ? `<span class="fx-red-dot" aria-label="New"></span>` : ""}<span class="fx-svc-chip">${svc ? svcIconImg(svc, "sm") + " " + svc.ar : esc(o.specialtyKey)}</span> ${this.peerBadge(o, !isProvChat)} ${isProvChat ? esc(o.clientName || "عميل") : esc(o.providerName || "فني")}</div>
          <span class="st ${st.css}">${st.ar}</span>
        </div>
        <div class="order-meta">${esc(o.clientAddress || "")}</div>
        <button class="btn btn-pi btn-sm btn-block" style="margin-top:8px">💬 فتح الشات — لتفاصيل العنوان وشرح الطلب</button>
      </div>`;
    }).join("");
    list.querySelectorAll(".order-card").forEach(c => c.onclick = () => { if (window.RealChat) RealChat.open(c.dataset.id); });
    this.wirePeerBadges(list, !isProvChat);
  },

  // ---------- إنشاء طلب ----------
  async openOrderModal(provider, svc) {
    const tr = (ar, en) => ((localStorage.getItem("fixer_lang") || "ar") === "ar" ? ar : en);
    const base = priceFor(svc.key);
    // النسبتين من config/global — نفس اللي createOrder بيستخدمه، عشان اللي العميل يشوفه يساوي اللي بيتحفظ واللي بيتدفع
    let rate = COMMISSION_RATE, feeRate = 0;
    try {
      const rates = await Promise.all([Store.getCommissionRate(), Store.getCustomerFeeRate()]);
      rate = rates[0]; feeRate = rates[1];
    } catch (_) {}
    const tot = orderTotals(base, rate, feeRate);
    const pct = v => Math.round(v * 10000) / 100;
    openModal(`
      <h3>طلب ${svcIconImg(svc, "sm")} ${svc.ar}</h3>
      <div class="card" style="margin-bottom:14px">
        <div class="summary-row"><span>الفني</span><span>${esc(provider.fullName || provider.companyName || "")}</span></div>
        <div class="summary-row"><span>سعر الخدمة</span><span>${tot.base} π</span></div>
        <div class="summary-row"><span>عمولة التطبيق (${pct(tot.commissionRate)}%)</span><span>${tot.commission} π</span></div>
        ${tot.customerFee > 0 ? `<div class="summary-row"><span>رسوم خدمة (${pct(tot.customerFeeRate)}%)</span><span>${tot.customerFee} π</span></div>` : ""}
        <div class="summary-row total"><span>الإجمالي</span><span>${tot.total} π</span></div>
        <div class="summary-row"><span>صافي الفني</span><span>${tot.providerNet} π</span></div>
      </div>
      ${guaranteeHTML()}
      <div class="field req">
        <label>العنوان بالتفصيل</label>
        <input id="o-address" placeholder="الشارع، العمارة، الدور…" value="${esc(this.user.address || "")}">
      </div>
      <div class="field req">
        <label>رقم تليفون للتواصل</label>
        <input id="o-phone" placeholder="01xxxxxxxxx" value="${esc(this.user.phone || "")}">
      </div>
      <div class="field">
        <label>ملاحظات للفني (اختياري)</label>
        <textarea id="o-notes" placeholder="اشرح المشكلة أو المطلوب…"></textarea>
      </div>
      <div class="field">
        <label>📷 صورة المشكلة (اختياري)</label>
        <input type="file" id="o-photo" accept="image/*">
        <div id="o-photo-prev" style="margin-top:8px"></div>
        <small style="opacity:.75;line-height:1.6">الصورة بتتصغّر وبتظهر للفني بتاع الطلب بس، عشان يجي مجهّز.</small>
      </div>
      <div class="modal-actions">
        <button class="btn btn-gold" id="o-pay">π اطلب وادفع ${tot.total} π</button>
        <button class="btn btn-ghost" id="o-just">اطلب بدون دفع دلوقتي</button>
        <button class="btn btn-danger" id="o-cancel">إلغاء</button>
      </div>`);

    document.getElementById("o-cancel").onclick = closeModal;
    let problemPhoto = null;
    const photoIn = document.getElementById("o-photo"), photoPrev = document.getElementById("o-photo-prev");
    if (photoIn) photoIn.onchange = async () => {
      const f = photoIn.files && photoIn.files[0];
      problemPhoto = null; photoPrev.innerHTML = "";
      if (!f) return;
      if (!/^image\//.test(f.type)) { toast("اختار صورة بس", "err"); photoIn.value = ""; return; }
      try {
        problemPhoto = await App.compressPhoto(f);
        photoPrev.innerHTML = `<img src="${problemPhoto}" alt="" style="max-width:100%;max-height:160px;border-radius:12px;display:block"><button class="btn btn-ghost btn-sm" id="o-photo-x" type="button" style="margin-top:6px">شيل الصورة</button>`;
        document.getElementById("o-photo-x").onclick = () => { problemPhoto = null; photoPrev.innerHTML = ""; photoIn.value = ""; };
      } catch (e) { toast("ما قدرتش أجهّز الصورة. جرّب صورة تانية.", "err"); photoIn.value = ""; }
    };
    const buildOrder = async () => {
      const address = document.getElementById("o-address").value.trim();
      const phone = document.getElementById("o-phone").value.trim();
      if (!address || !phone) { toast("اكتب العنوان ورقم التليفون", "err"); return null; }
      Object.assign(this.user, { address, phone, fullName: this.user.fullName || this.user.username });
      await Store.saveClientProfile(this.user.uid, this.user);
      const orderId = await Store.createOrder({
        client: { ...this.user, fullName: this.user.fullName || this.user.username },
        providerId: provider.uid,
        providerName: provider.fullName || provider.companyName || "",
        specialtyKey: svc.key,
        notes: document.getElementById("o-notes").value.trim(),
        problemPhoto,
      });
      if (problemPhoto && Store.lastPhotoSkipped) toast("الطلب اتبعت من غير الصورة: رفع الصور لسه مش مفعّل على السيرفر", "err");
      return orderId;
    };

    // أي فشل في حفظ الطلب يظهر كرسالة بدل ما الزر يفضل من غير أي رد
    const safeBuildOrder = async () => {
      try { return await buildOrder(); }
      catch (e) {
        console.warn("createOrder failed:", e && (e.code || e.message));
        toast("مش قادر أحفظ الطلب — " + ((e && (e.code || e.message)) || "خطأ غير معروف"), "err");
        return null;
      }
    };

    document.getElementById("o-just").onclick = async () => {
      const orderId = await safeBuildOrder();
      if (!orderId) return;
      closeModal();
      toast("اتبعت الطلب للفني — هتدفع بـ Pi لما يخلص", "ok");
      this.go("orderDetails", orderId);
    };

    document.getElementById("o-pay").onclick = async () => {
      const orderId = await safeBuildOrder();
      if (!orderId) return;
      try {
        const pay = await PiAuth.createPayment(
          { amount: tot.total, memo: `FIXER — ${svc.ar}`, metadata: { orderId, service: svc.key, source: "fixer_web_pi" } },
          {}
        );
        await Store.markPaid(orderId, pay.paymentId, pay.txid, this.user.uid);
        await Store.notify(this.user.uid, STR.paymentConfirm, STR.paymentConfirmBody, "payment", orderId);
        closeModal();
        toast(tr("تم الدفع بـ Pi بنجاح ✅", "Paid with Pi ✅"), "ok");
      } catch (e) {
        if (e && e.cancelled) toast("الدفع اتلغى — الطلب محفوظ وتقدر تدفع بعدين", "err");
        else if (!PiAuth.available) toast("الدفع بـ Pi بيشتغل من جوه Pi Browser — الطلب اتحفظ", "err");
        else toast("حصل خطأ في الدفع — الطلب اتحفظ", "err");
      }
      closeModal();
      this.go("orderDetails", orderId);
    };
  },

  // سطر حالة الدفع: بيقول الحالة الحقيقية بس. مدفوع، أو في انتظار الدفع (لطلب جديد/جاري/مكتمل غير مدفوع)، أو مفيش سطر لطلب ملغي غير مدفوع.
  // role: "client" أو "provider". detail=true في شاشة التفاصيل (هناك الملغي بيعرض "لا يوجد دفع").
  payLine(o, role, detail) {
    if (o.isPaid) return { cls: "paid-flag", text: role === "provider" ? "✅ العميل دفع بـ Pi" : "✅ مدفوع بـ Pi" };
    if (o.statusKey === "statusCancelled") return detail ? { cls: "unpaid-flag", text: "✖ لا يوجد دفع (الطلب ملغي)" } : null;
    return { cls: "unpaid-flag", text: role === "provider" ? "⏳ في انتظار دفع العميل" : "⏳ في انتظار الدفع بـ Pi" };
  },
  payLineHTML(o, role) { const p = this.payLine(o, role, false); return p ? ` · <span class="${p.cls}">${p.text}</span>` : ""; },

  // ---------- الأساس المشترك: تصنيف حالة الطلب وعدّ غير المدفوع ----------
  // مصدر واحد للتصنيف والعدّ، عشان «طلباتي» والشارة والرئيسية ما يختلفوش على نفس الرقم.
  orderTabKey(o) {
    if (o.statusKey === "statusCancelled") return "cancelled";
    if (o.statusKey === "statusCompleted") return "done";
    return "active"; // قيد الانتظار / جارٍ التنفيذ
  },
  // نافذة السبعة أيام: الشارة وفلتر «بانتظار الدفع» بيعدّوا نفس الحاجة بالظبط
  unpaidWeekMs() { return 7 * 24 * 3600 * 1000; },
  isUnpaidRecent(o) {
    return !o.isPaid && o.statusKey !== "statusCancelled" && Store._ms(o.createdAt) >= Date.now() - this.unpaidWeekMs();
  },
  countUnpaidRecent(orders) { return (orders || []).filter(o => this.isUnpaidRecent(o)).length },

  // ---------- طلباتي ----------
  async viewOrders() {
    const s = document.getElementById("screen");
    s.innerHTML = `<div class="section-title">طلباتي</div><div id="otabs"></div><div class="list" id="olist"><div class="empty-state">جارٍ التحميل…</div></div>`;
    const orders = await Store.myOrders(this.user.uid);
    const list = document.getElementById("olist");
    const tabsEl = document.getElementById("otabs");
    if (!orders.length) { list.innerHTML = `<div class="empty-state">لسه مفيش طلبات — اطلب أول خدمة من الصفحة الرئيسية</div>`; return; }
    const self = this;
    // التاب المختار محفوظ في الذاكرة: الرجوع من التفاصيل بيرجّعك لنفس التاب
    const paint = () => {
      const tab = self._ordersTab || "active";
      const buckets = { active: [], done: [], cancelled: [], all: orders.slice() };
      orders.forEach(o => buckets[self.orderTabKey(o)].push(o));
      const unpaid = self.countUnpaidRecent(orders);
      const tabs = [
        { key: "active", label: "جارية", n: buckets.active.length },
        { key: "done", label: "منتهية", n: buckets.done.length },
        { key: "cancelled", label: "ملغية", n: buckets.cancelled.length },
        { key: "all", label: "الكل", n: orders.length },
      ];
      tabsEl.innerHTML = `<div class="ord-tabs" role="tablist">${tabs.map(x => `<button type="button" class="ord-tab${x.key === tab ? " on" : ""}" role="tab" aria-selected="${x.key === tab}" data-otab="${x.key}"><span class="ord-tab-lbl">${x.label}</span><span class="ord-tab-n">(${x.n})</span></button>`).join("")}</div>` +
        (tab === "active" ? `<div class="ord-filters"><button type="button" class="ord-filter${self._ordersFilter ? " on" : ""}" data-ofilter="1" aria-pressed="${!!self._ordersFilter}"><span class="ord-filter-lbl">بانتظار الدفع</span><span class="ord-filter-n">(${unpaid})</span></button><span class="ord-note">آخر ٧ أيام</span></div>` : "");
      let items = buckets[tab];
      if (tab === "active" && self._ordersFilter) items = items.filter(o => self.isUnpaidRecent(o));
      const emptyAll = { active: "مفيش طلبات جارية", done: "مفيش طلبات منتهية", cancelled: "مفيش طلبات ملغية", all: "مفيش طلبات" }[tab];
      list.innerHTML = items.length
        ? items.map(o => self.orderCardHTML(o)).join("")
        : `<div class="empty-state">${tab === "active" && self._ordersFilter ? "مفيش طلبات بانتظار الدفع في آخر ٧ أيام" : emptyAll}</div>`;
      tabsEl.querySelectorAll("[data-otab]").forEach(b => b.onclick = () => { self._ordersTab = b.dataset.otab; self._ordersFilter = false; paint(); });
      const fbtn = tabsEl.querySelector("[data-ofilter]");
      if (fbtn) fbtn.onclick = () => { self._ordersFilter = !self._ordersFilter; paint(); };
      list.querySelectorAll(".order-card").forEach(c => c.onclick = () => self.go("orderDetails", c.dataset.id));
      list.querySelectorAll("[data-rebook]").forEach(b => b.onclick = e => { e.stopPropagation(); App.rebook(orders.find(x => x.id === b.dataset.rebook)); });
      list.querySelectorAll("[data-pay]").forEach(b => b.onclick = e => { e.stopPropagation(); App.payOrderById(b.dataset.pay); });
      self.wirePeerBadges(list, true);
    };
    paint();
  },

  // كارت الطلب في «طلباتي» — نفس الماركب القديم بالحرف، مفيش تغيير في الشكل
  orderCardHTML(o) {
    const svc = serviceByKey(o.specialtyKey);
    const st = ORDER_STATUSES[o.statusKey] || ORDER_STATUSES.statusPending;
    const needsPay = !o.isPaid && o.statusKey !== "statusCancelled";
    return `
      <div class="card order-card${needsPay ? " fx-unpaid" : ""}" data-id="${o.id}">
        <div class="order-head">
          <div class="order-title">${needsPay ? `<span class="fx-red-dot" aria-label="Unpaid"></span>` : ""}${svc ? svcIconImg(svc, "sm") + " " + svc.ar : esc(o.specialtyKey)} — ${this.peerBadge(o, true)} ${esc(o.providerName || "")}</div>
          <span class="st ${st.css}">${st.ar}</span>
        </div>
        <div class="order-meta">
          ${esc(o.clientAddress || "")}<br>
          ${fmtDate(o.createdAt)}
          ${this.payLineHTML(o, "client")}
        </div>
        <div class="order-head" style="margin-top:8px">
          <span class="order-price">${o.price} π</span>
          <span>${needsPay ? `<button class="btn btn-gold btn-sm" data-pay="${esc(o.id)}">π ادفع دلوقتي</button> ` : ""}${App.showRebook(o) ? `<button class="btn btn-ghost btn-sm" data-rebook="${esc(o.id)}">طلب خدمة جديدة (مدفوعة)</button> ` : ""}<button class="btn btn-ghost btn-sm">التفاصيل</button></span>
        </div>
      </div>`;
  },

  // دفع طلب اتحفظ من غير دفع (ملاحظة 3): من شاشة طلباتي
  async payOrderById(orderId) {
    const tr = (ar, en) => ((localStorage.getItem("fixer_lang") || "ar") === "ar" ? ar : en);
    const o = await Store.getOrder(orderId);
    if (!o || o.isPaid || o.statusKey === "statusCancelled") return;
    const svc = serviceByKey(o.specialtyKey);
    try {
      const pay = await PiAuth.createPayment(
        { amount: o.price, memo: `FIXER — ${svc ? svc.ar : o.specialtyKey}`, metadata: { orderId: o.id, service: o.specialtyKey, source: "fixer_web_pi" } }, {});
      await Store.markPaid(o.id, pay.paymentId, pay.txid, this.user.uid);
      await Store.notify(this.user.uid, STR.paymentConfirm, STR.paymentConfirmBody, "payment", o.id);
      toast("تم الدفع بـ Pi بنجاح ✅", "ok");
    } catch (e) {
      if (e && e.cancelled) toast(tr("الدفع اتلغى — الطلب لسه محفوظ", "Payment cancelled — your order is saved"), "err");
      else if (!PiAuth.available) toast(tr("الدفع بـ Pi بيشتغل من جوه Pi Browser", "Pi payments only work inside Pi Browser"), "err");
      else toast(tr("حصل خطأ في الدفع — جرب تاني", "Payment failed — try again"), "err");
    }
    try { if (window.FX5 && FX5.refresh) FX5.refresh(); } catch (_) {}
    if (document.getElementById("olist")) this.viewOrders(); else this.viewOrderDetails(orderId);
  },

  // ---------- لوحة الإدارة ----------
  async viewAdmin() {
    const s = document.getElementById("screen");
    const ok = await Store.isAdmin(this.user.uid);
    if (!ok) {
      s.innerHTML = `<div class="empty-state">الصفحة دي للأدمن بس</div>`;
      return;
    }
    s.innerHTML = `<div class="section-title">لوحة الإدارة</div><div id="admin-body"><div class="empty-state">جارٍ التحميل…</div></div>`;
    const [stats, orders, rate] = await Promise.all([Store.adminStats(), Store.allOrders(), Store.getCommissionRate()]);
    const body = document.getElementById("admin-body");
    body.innerHTML = `
      <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(120px,1fr));margin-bottom:18px">
        <div class="card" style="text-align:center"><div style="font-size:24px;font-weight:800">${stats.total}</div><div class="meta" style="color:var(--muted);font-size:12px">كل الطلبات</div></div>
        <div class="card" style="text-align:center"><div style="font-size:24px;font-weight:800;color:var(--warn)">${stats.pending}</div><div style="color:var(--muted);font-size:12px">قيد الانتظار</div></div>
        <div class="card" style="text-align:center"><div style="font-size:24px;font-weight:800;color:#60a5fa">${stats.inProgress}</div><div style="color:var(--muted);font-size:12px">جارٍ التنفيذ</div></div>
        <div class="card" style="text-align:center"><div style="font-size:24px;font-weight:800;color:var(--ok)">${stats.completed}</div><div style="color:var(--muted);font-size:12px">مكتمل</div></div>
        <div class="card" style="text-align:center"><div style="font-size:24px;font-weight:800">${stats.paidCount}</div><div style="color:var(--muted);font-size:12px">مدفوع</div></div>
        <div class="card" style="text-align:center"><div style="font-size:24px;font-weight:800;color:var(--pi-gold)">${stats.commission} π</div><div style="color:var(--muted);font-size:12px">عمولات محصلة</div></div>
      </div>
      <div class="card" style="margin-bottom:18px">
        <div class="order-head" style="margin-bottom:10px"><b>نسبة العمولة</b><span id="rate-cur" style="color:var(--pi-gold);font-weight:700">${Math.round(rate * 1000) / 10}%</span></div>
        <div style="display:flex;gap:10px;align-items:center">
          <input id="rate-input" type="number" min="0" max="50" step="0.5" value="${Math.round(rate * 1000) / 10}" style="width:110px;background:var(--card-2);border:1px solid #38316a;border-radius:10px;color:var(--text);padding:9px 12px">
          <button class="btn btn-pi btn-sm" id="rate-save">حفظ النسبة</button>
        </div>
        <div style="color:var(--muted);font-size:12px;margin-top:8px">بتتطبق على الطلبات الجديدة بس. الافتراضي 5% زي ما اتفقنا.</div>
      </div>
      <div class="section-title">آخر الطلبات</div>
      <div class="list">
        ${orders.slice(0, 20).map(o => {
          const svc = serviceByKey(o.specialtyKey);
          const st = ORDER_STATUSES[o.statusKey] || ORDER_STATUSES.statusPending;
          return `
          <div class="card">
            <div class="order-head">
              <div class="order-title">${svc ? svcIconImg(svc, "sm") + " " + svc.ar : esc(o.specialtyKey)} — ${esc(o.clientName || "")} ← ${esc(o.providerName || "")}</div>
              <span class="st ${st.css}">${st.ar}</span>
            </div>
            <div class="order-meta">${fmtDate(o.createdAt)} · ${o.price} π · عمولة ${o.commissionAmount} π${this.payLineHTML(o, "provider")}</div>
          </div>`;
        }).join("") || `<div class="empty-state">مفيش طلبات</div>`}
      </div>`;
    document.getElementById("rate-save").onclick = async () => {
      const pct = parseFloat(document.getElementById("rate-input").value);
      if (!(pct >= 0 && pct <= 50)) { toast("النسبة لازم تكون بين 0 و 50", "err"); return; }
      try {
        await Store.setCommissionRate(pct / 100);
        document.getElementById("rate-cur").textContent = pct + "%";
        toast("اتحفظت النسبة ✅", "ok");
      } catch (e) { toast("فشل الحفظ: " + e.message, "err"); }
    };
  },

  // ---------- الطلبات الواردة (شاشة الفني) ----------
  async viewIncoming() {
    const s = document.getElementById("screen");
    s.innerHTML = `<div class="section-title">الطلبات الواردة</div><div id="itabs"></div><div class="list" id="ilist"><div class="empty-state">جارٍ التحميل…</div></div>`;
    const list = document.getElementById("ilist");
    const tabsEl = document.getElementById("itabs");
    let orders = await Store.providerOrders(this.user.uid);
    const self = this;
    if (!orders.length) { list.innerHTML = `<div class="empty-state">مفيش طلبات واردة لحسابك حاليا</div>`; return; }
    // MEASURE-ONLY: سطر القياس المؤقت (بيتشال بالرجوع بعد القياس)
    try {
      const T = window.FX_TIMING || {}, M = window.FX_MEASURE || {};
      const nowMs = (window.performance && performance.now) ? performance.now() : Date.now();
      const total = T.t0 ? Math.round(nowMs - T.t0) : null;
      const parts = [];
      if (T.bootMs != null) parts.push("تهيئة " + (T.fbOk ? "Firebase" : "التطبيق") + " " + T.bootMs + " مللي");
      if (T.piMs != null) parts.push("دخول Pi " + T.piMs + " مللي");
      if (T.fbAuthMs != null) parts.push("تحقق الباك إند " + T.fbAuthMs + " مللي");
      if (M.fetchMs != null) parts.push("جلب الطلبات " + M.fetchMs + " مللي");
      if (M.kb != null) parts.push("حجم " + M.kb + " كيلوبايت");
      if (M.orders != null) parts.push(M.orders + " طلب" + (M.demo ? " (تجريبي)" : ""));
      if (total != null) parts.push("من التشغيل لحد هنا " + total + " مللي");
      const box = document.createElement("div");
      box.className = "card";
      box.id = "fx-measure-line";
      box.style.cssText = "margin-bottom:10px;font-size:13px;line-height:1.9;text-align:start";
      box.textContent = "قياس مؤقت — " + parts.join(" · ");
      s.insertBefore(box, tabsEl);
    } catch (_) {}
    // نفس نمط تبويبات «طلباتي» (Track 2): واردة = قيد الانتظار + جارِ التنفيذ، وهي الافتراضية عند الفتح
    const paint = () => {
      const tab = self._incomingTab || "active";
      const buckets = { active: [], done: [], cancelled: [] };
      orders.forEach(o => buckets[self.orderTabKey(o)].push(o));
      const tabs = [
        { key: "active", label: "واردة", n: buckets.active.length },
        { key: "done", label: "منتهية", n: buckets.done.length },
        { key: "cancelled", label: "ملغية", n: buckets.cancelled.length },
      ];
      tabsEl.innerHTML = `<div class="ord-tabs" role="tablist">${tabs.map(x => `<button type="button" class="ord-tab${x.key === tab ? " on" : ""}" role="tab" aria-selected="${x.key === tab}" data-itab="${x.key}"><span class="ord-tab-lbl">${x.label}</span><span class="ord-tab-n">(${x.n})</span></button>`).join("")}</div>`;
      const empty = { active: "مفيش طلبات واردة", done: "مفيش طلبات منتهية", cancelled: "مفيش طلبات ملغية" }[tab];
      list.innerHTML = buckets[tab].length ? buckets[tab].map(o => self.incomingCardHTML(o)).join("") : `<div class="empty-state">${empty}</div>`;
      tabsEl.querySelectorAll("[data-itab]").forEach(b => b.onclick = () => { self._incomingTab = b.dataset.itab; paint(); });
      self.wirePeerBadges(list, false);
      list.querySelectorAll("[data-act]").forEach(btn => btn.onclick = async (e) => {
        e.stopPropagation();
        const id = btn.closest(".order-card").dataset.id;
        const act = btn.dataset.act;
        btn.disabled = true;
        if (act === "accept") { await Store.updateOrderStatus(id, "statusInProgress", self.user.uid); toast("قبلت الطلب ✅", "ok"); }
        if (act === "complete") { await Store.updateOrderStatus(id, "statusCompleted", self.user.uid); toast("اتسجل إن الشغل خلص — في انتظار دفع العميل", "ok"); }
        if (act === "reject") { await Store.cancelOrder(id, self.user.uid); toast("اتعتذر عن الطلب", "info"); }
        try { orders = await Store.providerOrders(self.user.uid); } catch (_) {}
        paint();
      });
    };
    paint();
  },

  // كارت الطلب في شاشة الفني (نفس الماركب القديم بالحرف)
  incomingCardHTML(o) {
    const svc = serviceByKey(o.specialtyKey);
    const st = ORDER_STATUSES[o.statusKey] || ORDER_STATUSES.statusPending;
    const canAccept = o.statusKey === "statusPending";
    const canComplete = o.statusKey === "statusInProgress";
    return `
      <div class="card order-card" data-id="${o.id}">
        <div class="order-head">
          <div class="order-title">${svc ? svcIconImg(svc, "sm") + " " + svc.ar : esc(o.specialtyKey)} — ${this.peerBadge(o, false)} ${esc(o.clientName || "عميل")}</div>
          <span class="st ${st.css}">${st.ar}</span>
        </div>
        <div class="order-meta">
          ${esc(o.clientAddress || "")}<br>
          تليفون العميل: <bdi>${esc(o.clientPhone || "")}</bdi><br>
          ${o.notes ? "ملاحظات: " + esc(o.notes) + "<br>" : ""}
          ${App.photoThumb(o)}
          ${fmtDate(o.createdAt)}
          ${this.payLineHTML(o, "provider")}
        </div>
        <div class="order-head" style="margin-top:10px">
          <span class="order-price">صافيك ${o.providerNetAmount != null ? o.providerNetAmount : o.price} π</span>
          <span>
            ${canAccept ? `<button class="btn btn-pi btn-sm" data-act="accept">قبول الطلب</button>` : ""}
            ${canComplete ? `<button class="btn btn-gold btn-sm" data-act="complete">تم الإتمام</button>` : ""}
            ${canAccept ? `<button class="btn btn-danger btn-sm" data-act="reject">اعتذار</button>` : ""}
          </span>
        </div>
      </div>`;
  },

  // ---------- تفاصيل الطلب ----------
  async viewOrderDetails(orderId) {
    const o = await Store.getOrder(orderId);
    const s = document.getElementById("screen");
    if (!o) { s.innerHTML = `<div class="empty-state">الطلب مش موجود</div>`; return; }
    const svc = serviceByKey(o.specialtyKey);
    const st = ORDER_STATUSES[o.statusKey] || ORDER_STATUSES.statusPending;
    // ضمان 48 ساعة: الزرار للعميل صاحب الطلب فقط، لطلب مكتمل جوه المهلة، ومرة واحدة (reports/g_{orderId}).
    const isOwnerClient = !!(this.user && o.clientId === this.user.uid);
    const gWin = Store.guaranteeWindow(o);
    const gClaim = isOwnerClient && o.statusKey === "statusCompleted" ? await Store.getGuaranteeClaim(orderId) : null;
    const gHTML = !isOwnerClient || o.statusKey !== "statusCompleted" ? ""
      : gClaim ? `<div class="adm-note" style="margin-top:10px">🛡️ طلبت الزيارة التانية المجانية. الفني والإدارة وصلهم الطلب.</div>`
      : gWin.eligible ? `<button class="btn btn-gold" id="d-guarantee" style="margin-top:10px">🛡️ المشكلة رجعت</button>`
      : "";
    s.innerHTML = `
      <div class="section-title">${svc ? svcIconImg(svc, "sm") + " " + svc.ar : ""} — تفاصيل الطلب</div>
      <div class="card">
        <div class="order-head" style="margin-bottom:12px">
          <div class="order-title">${this.peerBadge(o, isOwnerClient)} ${esc((isOwnerClient ? o.providerName : o.clientName) || "")}</div>
          <span class="st ${st.css}">${st.ar}</span>
        </div>
        <div class="summary-row"><span>العنوان</span><span>${esc(o.clientAddress || "")}</span></div>
        <div class="summary-row"><span>التليفون</span><span>${esc(o.clientPhone || "")}</span></div>
        ${o.notes ? `<div class="summary-row"><span>ملاحظات</span><span>${esc(o.notes)}</span></div>` : ""}
        ${o.problemPhoto ? `<div class="summary-row" style="align-items:flex-start"><span>📷 صورة المشكلة</span><span>${App.photoThumb(o, true)}</span></div>` : ""}
        <div class="summary-row"><span>التاريخ</span><span>${fmtDate(o.createdAt)}</span></div>
        <div class="summary-row"><span>السعر</span><span>${o.price} π</span></div>
        <div class="summary-row"><span>عمولة التطبيق</span><span>${o.commissionAmount} π</span></div>
        <div class="summary-row"><span>الدفع</span>${(() => { const p = App.payLine(o, isOwnerClient ? "client" : "provider", true); return `<span class="${p.cls}">${p.text}${o.isPaid && o.piTxid ? " (tx: " + String(o.piTxid).slice(0, 10) + "…)" : ""}</span>`; })()}</div>
      </div>
      <div style="margin-top:12px">${guaranteeHTML()}${gHTML}</div>
      <div class="section-title" style="margin-top:20px">🕑 سجل حالة الطلب</div>
      <div class="card">
        <div class="timeline">
          ${orderTimeline(o).map((h, i, arr) => {
            const hs = ORDER_STATUSES[h.key] || ORDER_STATUSES.statusPending;
            // «الحالة الحالية» تتحط على آخر خطوة مكتملة بس (الحالة الفعلية)، مش على كل خطوة من غير وقت
            const isCurrent = h.done && !arr.slice(i + 1).some(x => x.done);
            const when = !h.done ? `<div class="tl-time">قادم</div>`
              : isCurrent ? `<div class="tl-time">الحالة الحالية${h.at ? " · " + fmtDate(h.at) : ""}</div>`
              : h.at ? `<div class="tl-time">${fmtDate(h.at)}</div>` : "";
            return `<div class="tl-row ${h.done ? "done" : "upcoming"}"><span class="tl-dot"></span><div><b>${hs.ar}</b>${when}</div></div>`;
          }).join("")}
        </div>
      </div>
      <div class="modal-actions" style="margin-top:16px">
        ${!o.isPaid && o.statusKey !== "statusCancelled" ? `<button class="btn btn-gold" id="d-pay">π ادفع ${o.price} π</button>` : ""}
        ${o.statusKey === "statusPending" ? `<button class="btn btn-danger" id="d-cancel">إلغاء الطلب</button>` : ""}
        ${App.showRebook(o) ? `<button class="btn btn-ghost btn-sm" id="d-rebook">طلب خدمة جديدة (مدفوعة)</button>` : ""}
      </div>`;

    this.wirePeerBadges(s, isOwnerClient);
    const rbBtn = document.getElementById("d-rebook");
    if (rbBtn) rbBtn.onclick = () => App.rebook(o);
    const gBtn = document.getElementById("d-guarantee");
    if (gBtn) gBtn.onclick = async () => {
      gBtn.disabled = true;
      let done = false;
      try { await Store.claimGuarantee(o, this.user.uid); done = true; }
      catch (e) {
        // ممكن الكتابة نجحت والرد اتأخر: نتأكد من السيرفر قبل ما نقول للعميل إنها فشلت.
        try { done = !!(await Store.getGuaranteeClaim(orderId)); } catch (_) {}
        if (!done) {
          gBtn.disabled = false;
          const net = e && (e.code === "guarantee-timeout" || e.code === "unavailable");
          toast(net ? "ما اتسجلش. تأكد من النت وجرّب تاني." : "ما اتسجلش. ممكن المهلة خلصت أو الطلب ده اتطلب عليه قبل كده.", "err");
          return;
        }
      }
      // الرسالة دي بتظهر بس بعد نجاح الكتابة المجمّعة (مطالبة + شات + إشعار الفني)
      toast("اتسجل طلب الزيارة التانية المجانية 🛡️ والفني اتبلّغ", "ok");
      if (window.RealChat) RealChat.open(o.id);
      else this.viewOrderDetails(orderId);
    };
    const payBtn = document.getElementById("d-pay");
    if (payBtn) payBtn.onclick = async () => {
      try {
        const pay = await PiAuth.createPayment(
          { amount: o.price, memo: `FIXER — ${svc ? svc.ar : o.specialtyKey}`, metadata: { orderId: o.id, service: o.specialtyKey, source: "fixer_web_pi" } }, {});
        await Store.markPaid(o.id, pay.paymentId, pay.txid, this.user.uid);
        toast("تم الدفع بـ Pi بنجاح ✅", "ok");
      } catch (e) {
        toast(e && e.cancelled ? "الدفع اتلغى" : "الدفع بـ Pi بيشتغل من جوه Pi Browser", "err");
      }
      this.viewOrderDetails(orderId);
    };

    const cancelBtn = document.getElementById("d-cancel");
    if (cancelBtn) cancelBtn.onclick = async () => {
      await Store.cancelOrder(o.id, this.user.uid);
      toast("اتلغى الطلب", "ok");
      this.viewOrderDetails(orderId);
    };
  },

  // ---------- الإشعارات ----------
  // زر مسح الإشعارات: يعلّم إشعارات المستخدم كمقروءة (بدون حذف) ويحدّث الشارة فورًا
  wireClearNotifications(afterClear) {
    const btn = document.getElementById("clr-notifs");
    if (!btn) return;
    btn.onclick = async (e) => {
      if (e && e.stopPropagation) e.stopPropagation();
      btn.disabled = true;
      try {
        const n = await Store.markAllRead(this.user.uid);
        toast(n > 0 ? `تم مسح ${n} إشعار ✅` : "مفيش إشعارات جديدة تمسحها", "ok");
      } catch (err) {
        toast("مش قادر أمسح الإشعارات دلوقتي", "err");
      }
      btn.disabled = false;
      try { if (window.FX5 && FX5.refresh) FX5.refresh(); } catch (_) {}
      if (typeof afterClear === "function") afterClear();
    };
  },

  async viewNotifications() {
    const s = document.getElementById("screen");
    s.innerHTML = `<div class="section-title" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">الإشعارات<button class="btn btn-ghost btn-sm" id="clr-notifs" type="button">🧹 مسح الإشعارات</button></div><div class="list" id="nlist"><div class="empty-state">جارٍ التحميل…</div></div>`;
    this.wireClearNotifications(() => this.viewNotifications());
    const notifs = await Store.myNotifications(this.user.uid);
    const list = document.getElementById("nlist");
    if (!notifs.length) { list.innerHTML = `<div class="empty-state">مفيش إشعارات</div>`; return; }
    const orderedN = notifs.map((n, i) => ({ n, i })).sort((a, b) => ((!b.n.read) - (!a.n.read)) || (a.i - b.i)).map(x => x.n);
    list.innerHTML = orderedN.map(n => `
      <div class="card notif-card ${n.read ? "" : "unread"}">
        <div class="n-title">${n.read ? "" : `<span class="fx-red-dot" aria-label="New"></span>`}${esc(n.title || "")}</div>
        <div class="n-body">${esc(n.body || "")} · ${fmtDate(n.createdAt)}</div>
      </div>`).join("");
  },

  // ---------- حسابي ----------
  viewProfile() {
    const u = this.user;
    const s = document.getElementById("screen");
    s.innerHTML = `
      <div class="section-title">حسابي</div>
      <div class="card">
        <div class="fx-profile-head">
          <span id="p-ava">${this.avatarHTML(u, "fx-avatar-lg")}</span>
          <div>
            <div class="order-title" dir="ltr" style="text-align:start">@${esc(u.username || "")}</div>
            <button class="btn btn-ghost btn-sm" id="p-photo" type="button">📷 تغيير الصورة</button>
          </div>
        </div>
        <input type="file" id="p-photo-input" accept="image/*" hidden>
        <div class="field"><label>اسم المستخدم في Pi</label><input value="@${esc(u.username || "")}" disabled dir="ltr" style="text-align:left"></div>
        <div class="fx-pd-head"><button class="btn btn-ghost btn-sm" id="p-edit" type="button">✏️ تعديل</button></div>
        <div class="field"><label>الاسم بالكامل</label><input id="p-name" value="${esc(u.fullName || "")}" disabled></div>
        <div class="field"><label>التليفون</label><input id="p-phone" value="${esc(u.phone || "")}" disabled></div>
        <div class="field"><label>العنوان</label><input id="p-address" value="${esc(u.address || "")}" disabled></div>
        <button class="btn btn-pi" id="p-save" style="display:none">حفظ</button>
      </div>
      <div class="card" style="margin-top:12px">
        <div class="field"><label>نوع الحساب</label><input value="${(localStorage.getItem("fixer_lang") || "ar") === "ar" ? (localStorage.getItem("fixer_role") === "provider" ? "مقدم خدمة 🧰" : "عميل 👤") : (localStorage.getItem("fixer_role") === "provider" ? "Provider 🧰" : "Client 👤")}" disabled></div>
        <button class="btn btn-ghost btn-block" id="p-switch-role">🔄 تبديل نوع الحساب (عميل / مقدم خدمة)</button>
      </div>`;
    document.getElementById("p-switch-role").onclick = () => {
      localStorage.removeItem("fixer_role");
      // من غير مسح الـ hash الشاشة القديمة (#/profile) بتفضل وتفتح تاني بعد الدخول الجديد
      try { location.hash = ""; } catch (_) { }
      location.reload();
    };
    const photoInput = document.getElementById("p-photo-input");
    document.getElementById("p-photo").onclick = () => photoInput.click();
    photoInput.onchange = () => {
      const f = photoInput.files && photoInput.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        const img = new Image();
        img.onload = async () => {
          const cv = document.createElement("canvas");
          cv.width = 256; cv.height = 256;
          const side = Math.min(img.width, img.height);
          cv.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 256, 256);
          u.photo = cv.toDataURL("image/jpeg", 0.82);
          document.getElementById("p-ava").innerHTML = this.avatarHTML(u, "fx-avatar-lg");
          try { await Store.saveClientProfile(u.uid, u); toast("اتحفظت الصورة ✅", "ok"); }
          catch (e) { toast("مشكلة في حفظ الصورة", "err"); }
        };
        img.onerror = () => toast("الصورة مش واضحة، جرب صورة تانية", "err");
        img.src = rd.result;
      };
      rd.readAsDataURL(f);
    };
    document.getElementById("p-edit").onclick = () => {
      ["p-name", "p-phone", "p-address"].forEach(id => { document.getElementById(id).disabled = false; });
      document.getElementById("p-save").style.display = "";
      document.getElementById("p-edit").style.display = "none";
      document.getElementById("p-name").focus();
    };
    document.getElementById("p-save").onclick = async () => {
      u.fullName = document.getElementById("p-name").value.trim();
      u.phone = document.getElementById("p-phone").value.trim();
      u.address = document.getElementById("p-address").value.trim();
      await Store.saveClientProfile(u.uid, u);
      toast("اتحفظ ✅", "ok");
      ["p-name", "p-phone", "p-address"].forEach(id => { document.getElementById(id).disabled = true; });
      document.getElementById("p-save").style.display = "none";
      document.getElementById("p-edit").style.display = "";
    };
  },
};

// ---------- أدوات مساعدة ----------
// أيقونة الخدمة — SVG أصلي من مكتبة الرموز، مع إيموجي احتياطي داخل title
function svcIconImg(svc, cls) {
  if (!svc) return "";
  const nm = (typeof t === "function" ? t(svc.ar, svc.en) : svc.ar); return `<svg class="svc-svg ${cls || ""}" viewBox="0 0 48 48" role="img" aria-label="${nm}"><title>${nm}</title><use href="assets/icons.svg#i-${svc.key}"></use></svg>`;
}

// سجل حالة الطلب — يقرأ orders/{id}/history لو موجود، وإلا يبني سجل مبدئي من الحالة الحالية (بيانات تجريبية)
function orderTimeline(o) {
  const seq = ["statusPending", "statusInProgress", "statusCompleted"];
  const steps = [];
  if (Array.isArray(o.statusHistory) && o.statusHistory.length) {
    o.statusHistory.forEach(h => steps.push({ key: h.statusKey, at: h.at, done: true }));
  } else {
    steps.push({ key: "statusPending", at: o.createdAt, done: true });
    const cur = o.statusKey || "statusPending";
    if (cur === "statusCancelled") steps.push({ key: "statusCancelled", at: o.updatedAt, done: true });
    else {
      const idx = seq.indexOf(cur);
      for (let i = 1; i <= idx; i++) steps.push({ key: seq[i], at: i === idx ? ((seq[i] === "statusCompleted" && o.completedAt) ? o.completedAt : o.updatedAt) : null, done: true });
      for (let i = idx + 1; i < seq.length; i++) steps.push({ key: seq[i], at: null, done: false });
    }
  }
  return steps;
}

function esc(v) {
  return String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function fmtDate(v) {
  try {
    const d = v && v.toDate ? v.toDate() : new Date(v);
    if (isNaN(d)) return "";
    return d.toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" });
  } catch { return ""; }
}
let _toastTimer = null;
function toast(msg, kind) {
  const t = document.getElementById("toast");
  t.textContent = "";
  const sp = document.createElement("span"); sp.className = "toast-msg"; sp.textContent = msg;
  const x = document.createElement("button"); x.type = "button"; x.className = "toast-x"; x.setAttribute("aria-label", "Close"); x.textContent = "\u2715";
  x.onclick = () => { t.classList.add("hidden"); clearTimeout(_toastTimer); };
  t.append(sp, x);
  t.className = kind || "";
  t.classList.remove("hidden");
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => t.classList.add("hidden"), kind === "info" ? 3500 : 6000);
}
function openModal(html) {
  document.getElementById("modal").innerHTML = html;
  document.getElementById("modal-backdrop").classList.remove("hidden");
}
function closeModal() {
  document.getElementById("modal-backdrop").classList.add("hidden");
  document.getElementById("modal").innerHTML = "";
}
document.getElementById("modal-backdrop").addEventListener("click", e => {
  if (e.target.id === "modal-backdrop") closeModal();
});

window.addEventListener("load", () => App.boot());
