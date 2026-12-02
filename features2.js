// مرحلة 4 (دفعة 2): سبلاتش + اختيار الدور + لوحة الفني — طبقة إضافية (بيانات تجريبية)
(function () {
  const t = (ar, en) => ((localStorage.getItem("fixer_lang") || "ar") === "ar" ? ar : en);
  const escH = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- ستايلات الدفعة ----------
  const css = `
  .fx2-splash { position: fixed; inset: 0; height: 100svh; z-index: 999; background: #FFFFFF;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
    overflow: hidden; transition: opacity .5s ease; padding: 14px 24px; text-align: center; }
  .fx2-splash.hide { opacity: 0; pointer-events: none; }
  .fx2-splash .fx2-lang { position: absolute; top: 16px; right: 16px; left: auto; background: none;
    border: 1.5px solid #D5E0F0; color: #002048; border-radius: 999px; padding: 6px 16px;
    font-size: 13px; font-weight: 800; font-family: inherit; cursor: pointer; }
  .fx2-splash .fx2-hero { width: auto; max-width: min(74vw, 320px); max-height: 34svh; object-fit: contain; }
  .fx2-splash .fx2-logo { width: 72px; height: 72px; padding: 0; background: transparent; border-radius: 0;
    border: 0; box-shadow: none; }
  .fx2-splash .fx2-word { color: #002048; font-size: 25px; font-weight: 800; letter-spacing: .3px; margin-top: 4px; }
  .fx2-splash .fx2-tag { color: #7A5200; font-size: 14px; font-weight: 700; max-width: 320px; line-height: 1.7; }
  .fx2-splash .fx2-start { margin-top: 8px; flex-shrink: 0; width: min(100%, 320px); background: linear-gradient(180deg, #FFC53D, #F8B020);
    color: #002048; border: none; border-radius: 999px; border-bottom: 4px solid #B07500;
    padding: 14px 52px; font-size: 16px; font-weight: 800; font-family: inherit; cursor: pointer;
    box-shadow: 0 12px 26px rgba(255,179,0,.35), inset 0 1px 0 rgba(255,255,255,.5);
    transition: transform .12s, box-shadow .12s; }
  .fx2-splash .fx2-start:active { transform: translateY(3px); border-bottom-width: 1px;
    box-shadow: 0 4px 10px rgba(255,179,0,.3), inset 0 1px 0 rgba(255,255,255,.4); }
  /* شاشة إذن الموقع */
  .fx2-loc { position: fixed; inset: 0; z-index: 997; background: rgba(0,18,40,.55); backdrop-filter: blur(8px);
    display: flex; align-items: center; justify-content: center; padding: 22px; transition: opacity .3s; }
  .fx2-loc.hide { opacity: 0; pointer-events: none; }
  .fx2-loc-card { background: #fff; border-radius: 26px; padding: 28px 22px 22px; max-width: 390px; width: 100%;
    text-align: center; box-shadow: 0 18px 48px rgba(0,20,50,.28); }
  .fx2-loc-pin { width: 84px; height: 84px; margin: 0 auto 14px; border-radius: 50%;
    background: linear-gradient(135deg, #FFC53D, #F8B020); display: flex; align-items: center; justify-content: center;
    box-shadow: 0 10px 22px rgba(255,179,0,.35); }
  .fx2-loc-pin svg { width: 44px; height: 44px; }
  .fx2-loc-card h2 { color: #002048; font-size: 19.5px; margin: 0 0 8px; font-weight: 800; }
  .fx2-loc-card p { color: #5A6B85; font-size: 13.5px; line-height: 1.75; margin: 0 0 18px; }
  .fx2-loc-allow { display: block; width: 100%; background: linear-gradient(180deg, #FFC53D, #F8B020); color: #002048;
    border: none; border-radius: 14px; border-bottom: 3px solid #B07500; padding: 13px; font-family: inherit;
    font-weight: 800; font-size: 15px; cursor: pointer; margin-bottom: 10px; }
  .fx2-loc-later { display: block; width: 100%; background: none; border: 1.5px solid #D5E0F0; color: #002048;
    border-radius: 14px; padding: 11px; font-family: inherit; font-weight: 700; font-size: 14px; cursor: pointer; }
  [data-theme="dark"] .fx2-loc-card { background: #0F2547; }
  [data-theme="dark"] .fx2-loc-card h2 { color: #fff; }
  [data-theme="dark"] .fx2-loc-card p { color: #9DB2CC; }
  [data-theme="dark"] .fx2-loc-later { color: #EAF0F8; border-color: #2A4570; }
  .fx2-splash .fx2-load { width: 34px; height: 34px; border-radius: 50%; border: 3.5px solid #E8EEF7;
    border-top-color: #F8B020; animation: fx2spin 1s linear infinite; margin-top: 14px; }
  @keyframes fx2spin { to { transform: rotate(360deg); } }
  .fx2-role { position: fixed; inset: 0; z-index: 998; background: rgba(0,18,40,.5); backdrop-filter: blur(6px);
    display: flex; align-items: center; justify-content: center; padding: 20px; }
  .fx2-role.hide { display: none; }
  .fx2-role-card { background: #fff; border-radius: 24px; padding: 24px 18px; width: 100%; max-width: 420px;
    box-shadow: 0 18px 50px rgba(0,18,40,.35); text-align: center; }
  .fx2-role-card h2 { color: #002048; font-size: 21px; margin: 4px 0 2px; }
  .fx2-role-card p { color: #666; font-size: 13.5px; margin-bottom: 18px; }
  .fx2-role-opt { display: flex; align-items: center; gap: 12px; width: 100%; text-align: start; cursor: pointer;
    border: 1px solid #E8EEF7; border-bottom: 3px solid #D5E0F0; background: linear-gradient(180deg, #FFFFFF, #F6F9FE);
    border-radius: 18px; padding: 14px; margin-bottom: 12px;
    box-shadow: 0 10px 22px rgba(0,32,72,.10), 0 2px 6px rgba(0,32,72,.06), inset 0 1px 0 #FFFFFF;
    font-family: inherit; transition: border-color .15s, transform .1s, box-shadow .15s; position: relative; }
  .fx2-role-opt:active { transform: translateY(2px); box-shadow: 0 4px 10px rgba(0,32,72,.12), inset 0 1px 0 #fff; }
  .fx2-role-opt:hover { border-color: #002048; box-shadow: 0 16px 30px rgba(0,32,72,.16), inset 0 1px 0 #fff; }
  .fx2-role-opt .ico { filter: drop-shadow(0 4px 8px rgba(0,32,72,.20)); }
  .fx2-role-opt .ico { width: 62px; height: 62px; flex-shrink: 0; }
  .fx2-role-opt .ico svg { width: 100%; height: 100%; }
  .fx2-role-opt b { display: block; color: #002048; font-size: 16.5px; }
  .fx2-role-opt span { color: #777; font-size: 12.5px; }
  .fx2-role-opt .fx2-chev { position: absolute; inset-inline-end: 12px; bottom: 12px; width: 26px; height: 26px;
    border-radius: 50%; background: #002048; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 13px; }
  .fx2-stats { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-bottom: 14px; }
  .fx2-stat { background: #fff; border: 1px solid #D5E0F0; border-radius: 16px; padding: 12px; text-align: center; }
  .fx2-stat b { display: block; color: #002048; font-size: 19px; }
  .fx2-stat span { color: #777; font-size: 11.5px; }
  .fx2-toggle { display: flex; align-items: center; justify-content: space-between; background: #fff;
    border: 1px solid #D5E0F0; border-radius: 16px; padding: 12px 14px; margin-bottom: 14px; }
  .fx2-switch { width: 46px; height: 26px; border-radius: 13px; background: #D8D5E3; position: relative; cursor: pointer; transition: background .2s; border: none; }
  .fx2-switch::after { content: ""; position: absolute; top: 3px; inset-inline-start: 3px; width: 20px; height: 20px;
    border-radius: 50%; background: #fff; transition: transform .2s; }
  .fx2-switch.on { background: #002048; }
  .fx2-switch.on::after { transform: translateX(-20px); }
  [dir="ltr"] .fx2-switch.on::after { transform: translateX(20px); }
  .fx2-req { background: #fff; border: 1px solid #D5E0F0; border-radius: 18px; padding: 14px; margin-bottom: 10px; }
  .fx2-req .fx2-req-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
  .fx2-req .fx2-req-svc { font-weight: 700; color: #002048; font-size: 15px; }
  .fx2-req .fx2-req-price { color: #B07500; font-weight: 800; font-size: 15px; }
  .fx2-req .fx2-req-meta { color: #777; font-size: 12.5px; margin-bottom: 10px; }
  .fx2-req .fx2-req-actions { display: flex; gap: 8px; }
  .fx2-badge { display: inline-block; background: #FEF0C8; color: #7A5200; font-size: 11px; font-weight: 700;
    border-radius: 8px; padding: 2px 8px; }
  .fx2-tabs { display: flex; gap: 8px; margin-bottom: 14px; }
  .fx2-tab { flex: 1; border: 1.5px solid #D5E0F0; background: #fff; color: #002048; border-radius: 12px;
    padding: 9px 4px; font-family: inherit; font-weight: 700; font-size: 13px; cursor: pointer; }
  .fx2-tab.active { background: #002048; color: #fff; border-color: #002048; }
  .fx2-ob-back { position: absolute; top: 14px; inset-inline-start: 14px; z-index: 6; display: inline-flex;
    align-items: center; gap: 6px; border: 1.5px solid #D5E0F0; background: #fff; color: #002048;
    border-radius: 12px; padding: 8px 13px; font-family: inherit; font-weight: 700; font-size: 13px;
    cursor: pointer; box-shadow: 0 4px 14px rgba(0,32,72,.10); }
  .fx2-ob-back:active { transform: scale(.95); }
  .fx2-role-opt.visitor { grid-column: 1 / -1; flex-direction: row !important; justify-content: flex-start !important;
    text-align: start !important; padding: 14px 16px !important; gap: 14px !important; }
  .fx2-role-opt.visitor .vico { width: 62px; height: 62px; border-radius: 50%; background: #EEF3FB; flex: 0 0 auto;
    display: flex; align-items: center; justify-content: center; }
  .fx2-role-opt.visitor > div { text-align: start; }
  html[dir="rtl"] .fx2-ob-back svg { transform: scaleX(-1); }
  .login-wrap { position: relative; }
  .fx-login-back { top: -8px; inset-inline-start: -8px; }
  `;
  const st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  const BACK_SVG = '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M15 5 L8 12 L15 19" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // ---------- سبلاتش ----------
  // ---------- متابعة بعد الأونبوردينج: لو مسجل دخوله يدخل التطبيق، لو لأ يشوف شاشة دخول Pi ----------
  // الزائر جلسة مؤقتة في الذاكرة بس: أي تحميل جديد للصفحة يمسح الدور عشان ما يفضلش زائر بعد تسجيل الدخول
  try { if (localStorage.getItem("fixer_role") === "visitor") localStorage.removeItem("fixer_role"); } catch (_) {}
  function proceedToApp() {
    if (localStorage.getItem("fixer_role") === "visitor" && typeof App !== "undefined" && App.renderShell) {
      App.user = { uid: null, piUid: null, username: "", visitor: true };
      App.renderShell(); App.go("home"); return;
    }
    if (typeof App !== "undefined" && App.user && App.renderShell) { App.renderShell(); App.go("home"); }
    else if (typeof App !== "undefined" && App.renderLogin) { App.renderLogin(); }
  }

  // ---------- بوابة الموقع الإجبارية (بعد اختيار الدور، قبل دخول Pi) ----------
  // مفيش "لاحقاً". لازم موقع محدد: GPS مسموح أو مدينة اختارها المستخدم، وإلا بيفضل على الشاشة دي.
  function locOk() {
    try {
      const st = localStorage.getItem("fixer_loc_state");
      const j = JSON.parse(localStorage.getItem("fixer_loc") || "null");
      return (st === "granted" || st === "manual") && j && isFinite(j.lat) && isFinite(j.lon);
    } catch (_) { return false; }
  }
  window.FX2LocOk = locOk;
  function showLocPerm(next) {
    if (localStorage.getItem("fixer_role") === "visitor") { next(); return; }
    if (locOk()) { next(); return; }
    const prov = localStorage.getItem("fixer_role") === "provider";
    const why = prov
      ? t("عشان نوريك الطلبات القريبة منك، ونتأكد إن العميل يقدر يوصله فني قريب فعلاً.", "So we can show you the requests near you, and make sure customers get a technician who can actually reach them.")
      : t("عشان نوريك الفنيين القريبين منك، ونتأكد إنك مش هتلاقي نفسك مع فني مش قادر يوصلك.", "So we can show you the technicians near you, and make sure you never end up with a technician who cannot reach you.");
    const privacy = prov
      ? t("موقعك الدقيق بيفضل على جهازك. موقع خدمتك التقريبي (حوالي 1 كم) مش بيظهر للعملاء غير بعد ما توافق عليه من لوحتك.", "Your exact location stays on your device. Your approximate service area (about 1 km) is shown to customers only after you approve it in your dashboard.")
      : t("موقعك بيفضل على جهازك بس ومش بيترفع لأي سيرفر.", "Your location stays on your device only and is not uploaded to any server.");
    const d = document.createElement("div");
    d.className = "fx2-loc";
    d.id = "fx2-loc-gate";
    d.innerHTML = `<button class="fx2-ob-back" id="fx2-loc-back" type="button" aria-label="${t("رجوع", "Back")}">${BACK_SVG}<span>${t("رجوع", "Back")}</span></button><div class="fx2-loc-card">
      <div class="fx2-loc-pin"><svg viewBox="0 0 48 48"><path d="M24 3c-8.3 0-14.5 6-14.5 13.8C9.5 26.6 24 45 24 45s14.5-18.4 14.5-28.2C38.5 9 32.3 3 24 3z" fill="#002048"/><circle cx="24" cy="17" r="5.6" fill="#F8B020"/></svg></div>
      <h2>${t("لازم تشارك موقعك الجغرافي", "Sharing your location is required")}</h2>
      <p>${why}</p>
      <p style="font-size:12.5px">${privacy}</p>
      <div id="fx2-loc-err" role="alert" style="display:none;background:#FDE8E8;color:#8f2b2b;border:1px solid #f0c9c9;border-radius:12px;padding:10px 12px;margin:10px 0;font-size:13px;line-height:1.7;text-align:start"></div>
      <button class="fx2-loc-allow" id="fx2-loc-allow">${t("السماح بمشاركة الموقع", "Allow location access")}</button>
      <button class="fx2-loc-later" id="fx2-loc-city" type="button" style="display:none">${t("اختار مدينتك بدل الموقع الدقيق", "Choose your city instead")}</button>
    </div>`;
    document.body.appendChild(d);
    const errEl = d.querySelector("#fx2-loc-err"), allow = d.querySelector("#fx2-loc-allow"), cityB = d.querySelector("#fx2-loc-city");
    const close = () => { if (!d.parentElement) return; d.classList.add("hide"); setTimeout(() => d.remove(), 350); next(); };
    const fail = (kind) => {
      try { localStorage.setItem("fixer_loc_state", kind); } catch (_) {}
      errEl.style.display = "block";
      errEl.innerHTML = kind === "unavailable"
        ? t("جهازك أو المتصفح ما بيدعمش تحديد الموقع. لازم نعرف موقعك عشان نكمّل. اضغط \"حاول تاني\"، أو اختار مدينتك.", "Your device or browser does not support location. We need your location to continue. Tap \"Try again\", or choose your city.")
        : t("ما قدرناش نحدد موقعك. غالباً الإذن مرفوض. ازاي تحل المشكلة: افتح إعدادات Pi Browser أو الجهاز، ادخل على صلاحيات الموقع، واختار \"السماح\"، وبعدين ارجع هنا واضغط \"حاول تاني\". مينفعش نكمّل من غير موقعك.", "We could not get your location. The permission was probably denied. To fix it: open Pi Browser or device settings, go to location permissions, choose \"Allow\", then come back and tap \"Try again\". We cannot continue without your location.");
      allow.textContent = t("حاول تاني", "Try again"); allow.disabled = false;
      cityB.style.display = "block";
    };
    allow.onclick = () => {
      errEl.style.display = "none"; allow.disabled = true;
      if (!navigator.geolocation) { fail("unavailable"); return; }
      navigator.geolocation.getCurrentPosition(
        p => { try { localStorage.setItem("fixer_loc_state", "granted"); localStorage.setItem("fixer_loc", JSON.stringify({ lat: Math.round(p.coords.latitude * 1000) / 1000, lon: Math.round(p.coords.longitude * 1000) / 1000, at: Date.now() })); } catch (_) {} close(); },
        () => fail("denied"),
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
    };
    cityB.onclick = () => { if (window.Geo) Geo.pickCity(() => { if (locOk()) close(); }); };
    d.querySelector("#fx2-loc-back").onclick = () => { d.remove(); try { localStorage.removeItem("fixer_role"); } catch (_) {} maybeShowRole(() => showLocPerm(proceedToApp)); };
  }

  function showSplash() {
    if (sessionStorage.getItem("fx2_splash")) { maybeShowRole(() => showLocPerm(proceedToApp)); return; }
    sessionStorage.setItem("fx2_splash", "1");
    const d = document.createElement("div");
    d.className = "fx2-splash";
    const heroSrc = window.WELCOME_TECH_SRC || "assets/welcome-tech.jpg";
    d.innerHTML = `<button class="fx2-lang" id="fx2-lang">${((localStorage.getItem("fixer_lang") || "ar") === "ar" ? "EN" : "عربي")}</button>
      <img class="fx2-hero" src="${heroSrc}" onerror="this.style.display='none'" alt="${t("فني المُنقذ", "FIXER technician")}">
      <div class="fx2-word">${t("مرحبًا بك في المُنقذ", "Welcome to FIXER")}</div>
      <img class="fx2-logo" src="assets/logo-shield.png?v=20261130-28" alt="FIXER">
      <div class="fx2-tag">${t("منصتك الشاملة للعثور على مزوّدي خدمات منزلية موثوقين بالقرب منك", "Your one-stop platform for trusted home-service providers near you")}</div>
      <button class="fx2-start" id="fx2-start">${t("التالي", "Next")}</button>`;
    document.body.appendChild(d);
    const close = () => { if (!d.parentElement) return; d.classList.add("hide"); setTimeout(() => d.remove(), 600); maybeShowRole(() => showLocPerm(proceedToApp)); };
    d.querySelector("#fx2-start").onclick = close;
    d.querySelector("#fx2-lang").onclick = () => {
      const cur = localStorage.getItem("fixer_lang") || "ar";
      try { localStorage.setItem("fixer_lang", cur === "ar" ? "en" : "ar"); } catch (_) {}
      d.remove(); sessionStorage.removeItem("fx2_splash"); showSplash();
      // نخلّي طبقة الترجمة تلحق اللغة الجديدة فوراً (الاتجاه والعنوان وشاشة الدخول اللي ورا)
      try { if (window.FixerI18n && FixerI18n.apply) FixerI18n.apply(); } catch (_) {}
    };
    // مفيش تقدّم تلقائي — الشاشة بتستنى ضغطة "التالي" بس
  }

  // ---------- اختيار الدور ----------
  function maybeShowRole(next) {
    const done = () => { if (typeof next === "function") next(); };
    if (localStorage.getItem("fixer_role")) { done(); return; }
    const d = document.createElement("div");
    d.className = "fx2-role";
    d.innerHTML = `<button class="fx2-ob-back" id="fx2-role-back" type="button" aria-label="${t("رجوع", "Back")}">${BACK_SVG}<span>${t("رجوع", "Back")}</span></button><div class="fx2-role-card">
      <h2>${t("اختر نوع الحساب", "Choose account type")}</h2>
      <p>${t("اختر نوع الحساب الذي يناسبك", "Pick the account type that suits you")}</p>
      <button class="fx2-role-opt" data-role="client">
        <img class="role-photo" src="assets/role-client.jpg" alt="${t('عميل', 'Client')}" loading="lazy">
        <div><b>${t("عميل", "Client")}</b><span>${t("اطلب الخدمات المنزلية بسهولة", "Request home services easily")}</span></div>
        <div class="fx2-chev">‹</div>
      </button>
      <button class="fx2-role-opt gold" data-role="provider">
        <img class="role-photo" src="assets/role-provider.jpg" alt="${t('مقدم خدمة', 'Provider')}" loading="lazy">
        <div><b>${t("مقدم خدمة", "Provider")}</b><span>${t("قدم خدماتك واكسب المزيد", "Offer your services and earn more")}</span></div>
        <div class="fx2-chev">‹</div>
      </button>
      <button class="fx2-role-opt visitor" data-role="visitor">
        <span class="vico"><svg viewBox="0 0 48 48" width="40" height="40"><circle cx="24" cy="17" r="8" fill="#002048"/><path d="M8 42c0-9 7-15 16-15s16 6 16 15z" fill="#F8B020"/></svg></span>
        <div><b>${t("زائر", "Visitor")}</b><span>${t("تصفح الخدمات من غير تسجيل دخول", "Browse services without signing in")}</span></div>
      </button>
    </div>`;
    document.body.appendChild(d);
    const finishRole = role => {
      localStorage.setItem("fixer_role", role);
      d.classList.add("hide");
      setTimeout(() => d.remove(), 300);
      done();
    };
    d.querySelectorAll("[data-role]").forEach(b => b.onclick = () => {
      if (b.dataset.role !== "provider") { finishRole(b.dataset.role); return; }
      // مقدم خدمة: فرد أو شركة الأول
      const card = d.querySelector(".fx2-role-card");
      const prev = card.innerHTML;
      card.innerHTML = `<h2>${t("نوع مقدم الخدمة", "Provider type")}</h2>
        <p>${t("اختار إنت فرد ولا شركة", "Are you an individual or a company?")}</p>
        <button class="fx2-role-opt" data-acct="individual"><div><b>👷 ${t("فرد", "Individual")}</b><span>${t("فني أو حرفي يشتغل بنفسه", "A technician or tradesperson working on your own")}</span></div><div class="fx2-chev">‹</div></button>
        <button class="fx2-role-opt gold" data-acct="company"><div><b>🏢 ${t("شركة", "Company")}</b><span>${t("شركة أو مؤسسة صيانة", "A maintenance company or business")}</span></div><div class="fx2-chev">‹</div></button>
        <button class="geo-chip" id="fx2-acct-back" type="button" style="margin-top:6px">${t("رجوع", "Back")}</button>`;
      card.querySelectorAll("[data-acct]").forEach(a => a.onclick = () => {
        try { localStorage.setItem("fixer_acct", a.dataset.acct); } catch (_) {}
        finishRole("provider");
      });
      card.querySelector("#fx2-acct-back").onclick = () => { card.innerHTML = prev; d.querySelectorAll("[data-role]").forEach(x => x.onclick = null); d.remove(); try { localStorage.removeItem("fixer_role"); } catch (_) {} maybeShowRole(next); };
    });
    d.querySelector("#fx2-role-back").onclick = () => { d.remove(); try { sessionStorage.removeItem("fx2_splash"); } catch (_) {} showSplash(); };
  }

  const isProvider = () => localStorage.getItem("fixer_role") === "provider";

  // ---------- بيانات تجريبية للفني ----------
  const demoReqs = [
    { id: "req-1", svc: ["سباكة", "Plumbing"], ico: "🔧", addr: t("حي الأربعين، السويس", "Arbaeen, Suez"), km: "1.4", when: t("فوري", "ASAP"), price: 5, urgent: true },
    { id: "req-2", svc: ["كهرباء", "Electrical"], ico: "💡", addr: t("فيصل، السويس", "Faisal, Suez"), km: "2.8", when: t("النهارده 6 م", "Today 6 PM"), price: 5, urgent: false },
    { id: "req-3", svc: ["تكييف وتبريد", "AC"], ico: "❄️", addr: t("الجناين، السويس", "Ganayen, Suez"), km: "3.5", when: t("بكرة 10 ص", "Tomorrow 10 AM"), price: 5, urgent: false },
  ];
  let accepted = [];

  // ---------- كارت توثيق الفني (بيانات معلنة + مراجعة يدوية) ----------
  async function verifCard(host) {
    if (!host || typeof Store === "undefined" || !App.user || !App.user.uid) return;
    const uid = App.user.uid;
    const say = (ar, en, k) => toast(t(ar, en), k || "ok");
    let v = null, err = false;
    try { v = await Store.getProviderVerification(uid); } catch (_) { err = true; }
    const draw = () => {
      const st = v ? v.status : "none";
      const msg = err ? t("مش قادر أقرا حالة التوثيق دلوقتي", "Could not read your verification status")
        : st === "verified" ? "✅ " + t("حسابك موثق وظاهر للعملاء", "Your account is verified and visible to customers")
        : st === "pending" ? "⏳ " + t("طلبك قيد المراجعة. مش هتظهر للعملاء لحد ما يتم التوثيق.", "Your request is under review. You will not be visible to customers until verified.")
        : st === "rejected" ? "❌ " + t("طلبك اترفض", "Your request was rejected") + (v.note ? ": " + escH(v.note) : "")
        : t("وثّق حسابك عشان تظهر للعملاء. من غير توثيق مش هتظهر.", "Verify your account to appear to customers. Unverified providers are hidden.");
      host.innerHTML = `<div class="card" style="padding:14px;margin-bottom:12px">
        <div style="font-weight:800;margin-bottom:4px">🛡️ ${t("توثيق الحساب", "Account verification")}</div>
        <div style="font-size:13px;color:#42536b;margin-bottom:10px;line-height:1.6">${msg}</div>
        ${st === "verified" || st === "pending" ? "" : `<button class="btn btn-gold btn-sm" id="vf-open" type="button">${st === "rejected" ? t("إعادة التقديم", "Resubmit") : t("ابدأ التوثيق", "Start verification")}</button>`}
      </div>`;
      const o = host.querySelector("#vf-open"); if (o) o.onclick = form;
    };
    const form = () => {
      const acct = localStorage.getItem("fixer_acct") === "company" ? "company" : "individual";
      const lab = (ar, en) => `<label style="display:block;font-size:12.5px;font-weight:700;margin:8px 0 3px">${t(ar, en)}</label>`;
      const inp = "width:100%;box-sizing:border-box;border:1.5px solid #D5E0F0;border-radius:12px;padding:10px 12px;font-family:inherit;font-size:14px";
      host.innerHTML = `<div class="card" style="padding:14px;margin-bottom:12px">
        <div style="font-weight:800;margin-bottom:6px">🛡️ ${t("بيانات التوثيق", "Verification details")}</div>
        <div style="display:flex;gap:8px"><button class="geo-chip ${acct === "individual" ? "on" : ""}" data-ac="individual" type="button">👷 ${t("فرد", "Individual")}</button><button class="geo-chip ${acct === "company" ? "on" : ""}" data-ac="company" type="button">🏢 ${t("شركة", "Company")}</button></div>
        ${lab("الاسم / اسم الشركة", "Name / company name")}<input id="vf-name" maxlength="80" style="${inp}">
        ${lab("مجال الشغل", "Field of work")}<input id="vf-field" maxlength="60" style="${inp}" placeholder="${t("مثال: سباكة، كهرباء", "e.g. plumbing, electrical")}">
        <div id="vf-reg-wrap"></div>
        ${lab("صورة شخصية (مطلوبة)", "Personal photo (required)")}
        <div style="display:flex;align-items:center;gap:12px"><span id="vf-ph-prev" class="fx-avatar fx-avatar-lg fx-avatar-ph">📷</span><button class="btn btn-ghost btn-sm" id="vf-ph-btn" type="button">${t("اختر صورتك", "Choose your photo")}</button></div>
        <input type="file" id="vf-ph-in" accept="image/*" hidden>
        <p style="font-size:12px;color:#5A6B85;line-height:1.7;margin:6px 0 0">${t("صورة وشك بوضوح. بتظهر للعملاء بعد التوثيق. ما بنطلبش صورة بطاقة.", "A clear photo of your face. Customers see it after verification. We do not ask for an ID card image.")}</p>
        ${lab("نبذة قصيرة", "Short bio")}<textarea id="vf-bio" maxlength="300" rows="3" style="${inp}"></textarea>
        <p style="font-size:12.5px;color:#42536b;line-height:1.7;margin:10px 0">${t("البيانات دي بتتراجع يدويًا من الإدارة. الاسم والمجال والنبذة بتظهر للعملاء بعد التوثيق. رقم السجل/الترخيص بيشوفه الأدمن بس ومش بيظهر لأي عميل. مفيش مستندات بتتحمّل.", "This information is reviewed manually by the admin. Name, field and bio are shown to customers after verification. The registration/licence number is only seen by the admin and never shown to customers. No documents are uploaded.")}</p>
        <label style="display:flex;gap:8px;align-items:flex-start;font-size:13px;margin-bottom:12px"><input type="checkbox" id="vf-ok" style="margin-top:3px"> <span>${t("أقرّ إن البيانات صحيحة وأوافق على مراجعتها", "I confirm this information is accurate and agree to its review")}</span></label>
        <div style="display:flex;gap:8px"><button class="btn btn-gold btn-sm" id="vf-send" type="button" disabled style="opacity:.5">${t("إرسال للمراجعة", "Submit for review")}</button><button class="btn btn-ghost btn-sm" id="vf-cancel" type="button">${t("إلغاء", "Cancel")}</button></div></div>`;
      let ac = acct;
      const reg = () => {
        host.querySelector("#vf-reg-wrap").innerHTML = lab(ac === "company" ? "رقم السجل التجاري (مطلوب)" : "رقم الترخيص المهني (اختياري)", ac === "company" ? "Commercial register number (required)" : "Professional licence number (optional)") + `<input id="vf-reg" maxlength="40" style="${inp}">`;
      };
      reg();
      host.querySelectorAll("[data-ac]").forEach(b => b.onclick = () => {
        ac = b.dataset.ac; try { localStorage.setItem("fixer_acct", ac); } catch (_) {}
        host.querySelectorAll("[data-ac]").forEach(x => x.classList.toggle("on", x === b)); reg();
      });
      let photoData = "";
      const phIn = host.querySelector("#vf-ph-in");
      host.querySelector("#vf-ph-btn").onclick = () => phIn.click();
      phIn.onchange = () => {
        const file = phIn.files && phIn.files[0];
        if (!file) return;
        const rd = new FileReader();
        rd.onload = () => {
          const img = new Image();
          img.onload = () => {
            const cv = document.createElement("canvas"); cv.width = 256; cv.height = 256;
            const side = Math.min(img.width, img.height);
            cv.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 256, 256);
            photoData = cv.toDataURL("image/jpeg", 0.82);
            const pv = host.querySelector("#vf-ph-prev");
            if (pv) pv.innerHTML = `<img src="${photoData}" alt="">`;
          };
          img.onerror = () => say("الصورة مش واضحة، جرّب صورة تانية", "Could not read that image, try another", "err");
          img.src = rd.result;
        };
        rd.readAsDataURL(file);
      };
      const ok = host.querySelector("#vf-ok"), sv = host.querySelector("#vf-send");
      ok.onchange = () => { sv.disabled = !ok.checked; sv.style.opacity = ok.checked ? "1" : ".5"; };
      host.querySelector("#vf-cancel").onclick = draw;
      sv.onclick = async () => {
        const data = { accountType: ac, name: host.querySelector("#vf-name").value, workField: host.querySelector("#vf-field").value, regNo: host.querySelector("#vf-reg").value, bio: host.querySelector("#vf-bio").value, photo: photoData };
        if (!data.name.trim() || !data.workField.trim()) { say("اكتب الاسم ومجال الشغل", "Enter your name and field of work", "err"); return; }
        if (ac === "company" && !data.regNo.trim()) { say("رقم السجل التجاري مطلوب للشركات", "Commercial register number is required for companies", "err"); return; }
        if (!photoData) { say("الصورة الشخصية مطلوبة", "A personal photo is required", "err"); return; }
        sv.disabled = true;
        try { v = await Store.submitProviderVerification(uid, data, App.user.username); err = false; say("اتبعت طلبك للمراجعة ✅", "Submitted for review ✅"); }
        catch (_) { say("ما اتبعتش. جرّب تاني بعدين.", "Not submitted. Please try again later.", "err"); }
        draw();
      };
    };
    draw();
  }

  // ---------- لوحة الفني ----------
  function renderProvider() {
    const s = document.getElementById("screen");
    if (!s) return;
    // لازم قبل أي استخدام: كان معرّف تحت فكان بيضرب ReferenceError عند فتح الرئيسية للفني
    const isDemoP = (typeof DEMO_MODE !== "undefined" && DEMO_MODE) || !(typeof db === "function" && db());
    s.innerHTML = `
      <div class="section-title">🛠️ ${t("لوحة الفني", "Provider dashboard")}</div>
      <div class="fx2-toggle">
        <div><b>${t("حالة الاتصال", "Availability")}</b><div style="color:#777;font-size:12px" id="fx2-onoff-lbl">${t("متاح لاستقبال طلبات", "Online, receiving jobs")}</div></div>
        <button class="fx2-switch" id="fx2-switch" aria-label="${t("تفعيل", "Toggle")}"></button>
      </div>
      <div class="fx2-stats">
        <div class="fx2-stat"><b id="fx2-st-new">${demoReqs.length}</b><span>${t("طلبات جديدة", "New requests")}</span></div>
        <div class="fx2-stat"><b id="fx2-acc-count">${accepted.length}</b><span>${t("طلباتي الجارية", "My active jobs")}</span></div>
        <div class="fx2-stat"><b id="fx2-st-earn">${isDemoP ? "142.5 π" : "—"}</b><span id="fx2-st-earn-l">${t("أرباح الأسبوع", "This week's earnings")}</span></div>
        <div class="fx2-stat"><b id="fx2-st-rate">${isDemoP ? "⭐ 4.8" : "⭐ —"}</b><span>${t("تقييمي", "My rating")}</span></div>
      </div>
      <div class="fx2-home-cards">
        <button data-go="incoming"><span class="ci">📥</span>${t("الطلبات الواردة", "Incoming")}</button>
        <button data-go="myServices"><span class="ci">🧰</span>${t("أضف خدماتك", "Add your services")}</button>
        <button data-tb="mine" data-sc="fx2-tab-body"><span class="ci">📋</span>${t("شغلي", "My jobs")}</button>
        <button data-tb="acct" data-sc="fx2-c-wallet"><span class="ci">💰</span>${t("المحفظة", "Wallet")}</button>
        <button data-sc="fx2-verif"><span class="ci">🪪</span>${t("التوثيق", "Verification")}</button>
        <button data-tb="acct" data-sc="fx2-c-rating"><span class="ci">⭐</span>${t("تقييمي", "My rating")}</button>
      </div>
      <div id="fx2-verif"></div>
      <div id="fx2-ploc"></div>
      <div class="fx2-tabs">
        <button class="fx2-tab active" data-tab="new">${t("طلبات جديدة", "New")}</button>
        <button class="fx2-tab" data-tab="mine">${t("طلباتي", "My jobs")}</button>
        <button class="fx2-tab" data-tab="acct">${t("حسابي", "Account")}</button>
      </div>
      <div id="fx2-tab-body"></div>`;
    const body = document.getElementById("fx2-tab-body");
    verifCard(document.getElementById("fx2-verif"));
    if (window.Geo && Geo.providerCard) Geo.providerCard(document.getElementById("fx2-ploc"));
    const sw = document.getElementById("fx2-switch");
    const onLbl = document.getElementById("fx2-onoff-lbl");
    // الحالة بتتقرأ من Firestore (providers/{uid}.isOnline) مش من شكل الزرار، عشان تفضل صح بعد التحديث
    const paintOnline = on => {
      sw.classList.toggle("on", !!on);
      sw.setAttribute("aria-checked", on ? "true" : "false");
      onLbl.textContent = on
        ? t("متاح لاستقبال طلبات", "Online, receiving jobs") : t("غير متاح حالياً", "Offline now");
    };
    // الافتراضي "متاح": الفني الجديد بيبدأ متاح، ولو الحقل مش موجود بنعتبره متاح (زي ما فلتر العميل بيشوفه)
    let online = true;
    paintOnline(online);
    sw.disabled = true;
    Store.getProvider(App.user && App.user.uid).then(p => {
      online = !(p && p.isOnline === false);
      paintOnline(online);
    }).catch(() => { }).then(() => { sw.disabled = false; });
    sw.onclick = async () => {
      if (sw.disabled) return;
      const next = !sw.classList.contains("on");
      const prev = online;
      sw.disabled = true;
      paintOnline(next); // تغيير فوري، وبيترجع لو الحفظ فشل
      try {
        await Store.setProviderOnline(App.user && App.user.uid, next);
        online = next;
        toast(next ? t("بقيت متاح ✅", "You are online ✅") : t("بقيت غير متاح", "You are offline"), "ok");
      } catch (e) {
        paintOnline(prev);
        toast(t("ما اتحفظتش: ", "Not saved: ") + (e.message || e), "err");
      } finally {
        sw.disabled = false;
      }
    };
    const tabNewDemo = () => {
      body.innerHTML = demoReqs.length ? `<div style="background:#FFF6DD;border:1px solid #F8B020;color:#6b4a00;border-radius:12px;padding:8px 12px;font-size:12.5px;margin-bottom:10px">🧪 ${t("عرض تجريبي: الطلبات والمسافات دي أمثلة ثابتة، مش طلبات حقيقية.", "Demo: these requests and distances are fixed samples, not real requests.")}</div>` + demoReqs.map(r => `
        <div class="fx2-req" data-id="${r.id}">
          <div class="fx2-req-top"><span class="fx2-req-svc">${r.ico} ${t(r.svc[0], r.svc[1])}</span><span class="fx2-req-price">${r.price} π</span></div>
          <div class="fx2-req-meta">📍 ${r.addr} · ${r.km} ${t("كم", "km")} · 🕐 ${r.when} ${r.urgent ? `<span class="fx2-badge">🚨 ${t("عاجل", "URGENT")}</span>` : ""}</div>
          <div class="fx2-req-actions">
            <button class="btn btn-gold btn-sm" data-act="accept">✅ ${t("قبول", "Accept")}</button>
            <button class="btn btn-ghost btn-sm" data-act="reject">${t("اعتذار", "Decline")}</button>
          </div>
        </div>`).join("") : `<div class="empty-state">${t("مفيش طلبات جديدة دلوقتي", "No new requests right now")}</div>`;
      body.querySelectorAll("[data-act]").forEach(b => b.onclick = () => {
        const id = b.closest(".fx2-req").dataset.id;
        const i = demoReqs.findIndex(x => x.id === id);
        if (i < 0) return;
        if (b.dataset.act === "accept") { accepted.push(demoReqs[i]); toast(t("قبلت الطلب ✅", "Request accepted ✅"), "ok"); }
        demoReqs.splice(i, 1);
        document.getElementById("fx2-acc-count").textContent = accepted.length;
        tabNew();
      });
    };
    const tabMineDemo = () => {
      body.innerHTML = accepted.length ? accepted.map(r => `
        <div class="fx2-req"><div class="fx2-req-top"><span class="fx2-req-svc">${r.ico} ${t(r.svc[0], r.svc[1])}</span><span class="fx2-req-price">${r.price} π</span></div>
        <div class="fx2-req-meta">📍 ${r.addr} · ${t("العميل في الانتظار", "Client is waiting")}</div>
        <div class="fx2-req-actions"><button class="btn btn-pi btn-sm">▶️ ${t("بدء العمل", "Start job")}</button>
        <button class="btn btn-ghost btn-sm">✔️ ${t("إنهاء", "Complete")}</button></div></div>`).join("")
        : `<div class="empty-state">${t("لسه ماعندكش طلبات مقبولة", "No accepted jobs yet")}</div>`;
    };

    // ---------- الوضع الحقيقي: طلبات الفني من Firestore (قراءة + تغيير الحالة بنفس دوال الطلبات الواردة) ----------
    const puid = () => App.user && App.user.uid;
    let realOrders = [], realErr = false, providerAgg = null;
    const stars = o => (o && o.rating && Number(o.rating.stars) > 0) ? Number(o.rating.stars) : 0;
    const calcReal = () => {
      const pend = realOrders.filter(o => o.statusKey === "statusPending");
      const prog = realOrders.filter(o => o.statusKey === "statusInProgress");
      const paidDone = realOrders.filter(o => o.statusKey === "statusCompleted" && o.isPaid);
      const net = Math.round(paidDone.reduce((a, o) => a + (Number(o.providerNetAmount != null ? o.providerNetAmount : o.price) || 0), 0) * 100) / 100;
      const rs = Store.ratingStats(realOrders);
      return { pend, prog, net, rated: rs.reviews, avg: rs.avg };
    };
    const setTxt = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
    const updateStatsReal = () => {
      const c = calcReal();
      setTxt("fx2-st-new", c.pend.length); setTxt("fx2-acc-count", c.prog.length);
      setTxt("fx2-st-earn", c.net + " π"); setTxt("fx2-st-earn-l", t("صافي أرباحي (مدفوع)", "Net earnings (paid)"));
      setTxt("fx2-st-rate", providerAgg && providerAgg.avg != null ? "⭐ " + providerAgg.avg : (c.avg != null ? "⭐ " + c.avg : "⭐ —"));
    };
    const loadReal = async () => {
      try { realOrders = await Store.providerOrders(puid()); realErr = false; } catch (_) { realOrders = []; realErr = true; }
      // المتوسط الرسمي على مستند الفني (يكتبه الباك إند)، وبندور على الحساب المحلي لو لسه مفيش
      try {
        const pd = await Store.getProvider(puid());
        providerAgg = pd && Number(pd.ratingCount) > 0 && pd.ratingAvg != null
          ? { avg: pd.ratingAvg, count: Number(pd.ratingCount) } : null;
      } catch (_) { providerAgg = null; }
      updateStatsReal();
    };
    const realCard = (o, btns) => {
      const sv = serviceByKey(o.specialtyKey);
      return `<div class="fx2-req" data-id="${escH(o.id)}"><div class="fx2-req-top"><span class="fx2-req-svc">${sv ? t(sv.ar, sv.en) : escH(o.specialtyKey || "")} — ${escH(o.clientName || t("عميل", "Client"))}</span><span class="fx2-req-price">${escH(String(o.providerNetAmount != null ? o.providerNetAmount : o.price))} π</span></div>
        <div class="fx2-req-meta">${o.clientAddress ? "📍 " + escH(o.clientAddress) + " · " : ""}${o.notes ? escH(o.notes) : ""}${App.photoThumb(o)}</div>
        <div class="fx2-req-actions">${btns}</div></div>`;
    };
    const bindReal = (rerender) => body.querySelectorAll("[data-ract]").forEach(b => b.onclick = async () => {
      const id = b.closest(".fx2-req").dataset.id, act = b.dataset.ract;
      b.disabled = true;
      try {
        if (act === "accept") { await Store.updateOrderStatus(id, "statusInProgress", puid()); toast(t("قبلت الطلب ✅", "Request accepted ✅"), "ok"); }
        else if (act === "reject") { await Store.cancelOrder(id, puid()); toast(t("اتعتذر عن الطلب", "Request declined"), "ok"); }
        else if (act === "complete") { await Store.updateOrderStatus(id, "statusCompleted", puid()); toast(t("اتسجل إن الشغل خلص ✅", "Marked as completed ✅"), "ok"); }
      } catch (_) { toast(t("ما اتنفذش. جرّب تاني.", "Failed. Try again."), "err"); }
      await loadReal(); rerender();
    });
    const tabNew = async () => {
      if (isDemoP) { tabNewDemo(); return; }
      body.innerHTML = `<div class="empty-state">${t("جارٍ التحميل…", "Loading…")}</div>`;
      await loadReal();
      const c = calcReal();
      body.innerHTML = realErr ? `<div class="empty-state">${t("مش قادر أقرا الطلبات دلوقتي", "Could not load requests right now")}</div>`
        : c.pend.length ? c.pend.map(o => realCard(o, `<button class="btn btn-gold btn-sm" data-ract="accept">✅ ${t("قبول", "Accept")}</button><button class="btn btn-ghost btn-sm" data-ract="reject">${t("اعتذار", "Decline")}</button>`)).join("")
        : `<div class="empty-state">${t("مفيش طلبات جديدة دلوقتي", "No new requests right now")}</div>`;
      bindReal(tabNew);
    };
    const tabMine = async () => {
      if (isDemoP) { tabMineDemo(); return; }
      if (!realOrders.length) await loadReal();
      const c = calcReal();
      body.innerHTML = c.prog.length ? c.prog.map(o => realCard(o, `<button class="btn btn-pi btn-sm" data-ract="complete">✔️ ${t("تم الإتمام", "Mark completed")}</button>`)).join("")
        : `<div class="empty-state">${t("مفيش شغل جاري دلوقتي", "No jobs in progress")}</div>`;
      bindReal(tabMine);
    };
    if (!isDemoP) loadReal();
    const tabAcct = async () => {
      body.innerHTML = `<div class="empty-state">${t("جارٍ التحميل…", "Loading…")}</div>`;
      if (!isDemoP) await loadReal();
      const me = (Store._demo.providers && Store._demo.providers.find(p => p.uid === (App.user && App.user.uid))) || null;
      const orders = await Store.providerOrders(App.user && App.user.uid);
      const done = orders.filter(o => o.statusKey === "statusCompleted");
      const paid = done.filter(o => o.isPaid);
      const sum = (a, f) => a.reduce((tt, o) => tt + (Number(f(o)) || 0), 0);
      const r2 = v => Math.round(v * 100) / 100;
      const gross = r2(sum(paid, o => o.price));
      const fee = r2(sum(paid, o => o.commissionAmount));
      const net = r2(sum(paid, o => o.providerNetAmount));
      const demo = (typeof DEMO_MODE !== "undefined" && DEMO_MODE) || !(typeof db === "function" && db());
      const rcalc = isDemoP ? null : calcReal();
      const rating = isDemoP ? ((me && me.rating) || 4.5) : (providerAgg && providerAgg.avg != null ? providerAgg.avg : (rcalc.avg != null ? rcalc.avg : "—"));
      const rated = isDemoP ? done.map((o, i) => ({ order: o, stars: (i % 2 === 0 ? 5 : 4) })) : rcalc.rated.map(o => ({ order: o, stars: stars(o) }));
      const vInfo = await Store.getProviderVerification(App.user && App.user.uid).catch(() => null);
      const vst = vInfo ? vInfo.status : "none";
      const verified = vst === "verified";
      body.innerHTML = `
        <div class="fx2-req"><div class="fx2-req-top"><span class="fx2-req-svc">👷 ${escH((me && me.fullName) || (App.user && App.user.fullName) || (App.user && App.user.username) || "")}</span></div>
        <div class="fx2-req-meta">${t("حالة التوثيق", "Verification")}: <span class="fx2-badge">${verified ? "✅ " + t("موثق", "Verified") : vst === "pending" ? "⏳ " + t("قيد المراجعة", "Under review") : vst === "rejected" ? "❌ " + t("مرفوض", "Rejected") : t("غير موثق", "Not verified")}</span></div>
        ${me ? `<div class="fx2-req-meta">${t("التخصصات", "Specialties")}: ${(me.specialties || []).map(k => { const sv = serviceByKey(k); return sv ? t(sv.ar, sv.en) : k; }).join("، ")}</div>` : ""}
        <div style="margin-top:8px"><button class="btn btn-ghost btn-sm" id="fx2-verif-btn">${t("تفاصيل التوثيق في الرئيسية", "Verification details on Home")}</button></div></div>
        <div class="fx2-req" id="fx2-c-wallet"><div class="fx2-req-top"><span class="fx2-req-svc">💰 ${t("المحفظة", "Wallet")}</span></div>
        <div class="fx2-req-meta">${t("طلبات مكتملة مدفوعة", "Paid completed jobs")}: ${paid.length} · ${t("إجمالي", "Gross")}: ${gross} π · ${t("عمولة التطبيق", "App fee")}: ${fee} π · <b style="color:#B07500">${t("الصافي", "Net")}: ${net} π</b></div>
        <div class="fx2-req-meta" style="color:#999">${t("التسوية يدوية من الإدارة حالياً", "Manual settlement by admin for now")}${demo ? " (" + t("وضع تجريبي", "demo") + ")" : ""}</div></div>
        <div class="fx2-req" id="fx2-c-rating"><div class="fx2-req-top"><span class="fx2-req-svc">⭐ ${t("تقييماتي", "My ratings")}</span> <span class="fx2-badge">${rating} ★</span></div>
        ${rated.length ? rated.slice(0, 6).map(x => `<div class="fx2-req-meta">${"★".repeat(x.stars)}${"☆".repeat(5 - x.stars)} — ${escH(x.order.clientName || t("عميل", "Client"))} · ${escH((serviceByKey(x.order.specialtyKey) || {}).ar || x.order.specialtyKey)}</div>`).join("") : `<div class="fx2-req-meta" style="color:#999">${t("لسه مفيش تقييمات", "No ratings yet")}</div>`}
        ${demo ? `<div class="fx2-req-meta" style="color:#999">${t("التقييمات دي تجريبية لحد ما تدفق التقييم الحقيقي يتفعل", "These ratings are mock until the real rating flow ships")}</div>` : ""}</div>
        <div class="fx2-req"><div class="fx2-req-top"><span class="fx2-req-svc">🧾 ${t("سجل الشغل", "Job history")}</span></div>
        ${done.length ? done.slice(0, 8).map(o => { const sv = serviceByKey(o.specialtyKey); return `<div class="fx2-req-meta">${sv ? t(sv.ar, sv.en) : escH(o.specialtyKey)} — ${escH(o.clientName || "")} · ${o.price} π · <span class="${o.isPaid ? "" : ""}" style="color:${o.isPaid ? "#1d7a3a" : "#B07500"}">${o.isPaid ? t("مدفوع ✓", "Paid ✓") : t("غير مدفوع", "Unpaid")}</span></div>`; }).join("") : `<div class="fx2-req-meta" style="color:#999">${t("لسه مفيش شغل مكتمل", "No completed jobs yet")}</div>`}</div>`;
      const vb = document.getElementById("fx2-verif-btn");
      if (vb) vb.onclick = () => { App.go("home"); };
      body.appendChild(changeBtn());
      body.appendChild(logoutBtn());
    };
    const tabs = { new: tabNew, mine: tabMine, acct: tabAcct };
    s.querySelectorAll(".fx2-tab").forEach(b => b.onclick = () => {
      s.querySelectorAll(".fx2-tab").forEach(x => x.classList.toggle("active", x === b));
      tabs[b.dataset.tab]();
    });
    s.querySelectorAll(".fx2-home-cards [data-go]").forEach(b => b.onclick = () => App.go(b.dataset.go));
    s.querySelectorAll(".fx2-home-cards [data-tb], .fx2-home-cards [data-sc]:not([data-tb])").forEach(b => b.onclick = async () => {
      if (b.dataset.tb) {
        s.querySelectorAll(".fx2-tab").forEach(x => x.classList.toggle("active", x.dataset.tab === b.dataset.tb));
        try { await tabs[b.dataset.tb](); } catch (_) {}
      }
      const el = document.getElementById(b.dataset.sc);
      if (el) { el.scrollIntoView({ behavior: "smooth", block: "start" }); el.style.transition = "box-shadow .3s"; el.style.boxShadow = "0 0 0 3px #F8B020"; setTimeout(() => { el.style.boxShadow = ""; }, 1400); }
    });
    tabNew();
  }
  App.viewProviderHome = renderProvider;

  // ---------- هجرة نسخة أول تشغيل: تخزين قديم من ترتيب أقدم بيتمسح مرة واحدة عشان الترتيب الجديد يوصل للكل ----------
  (function migrateFirstRun() {
    const FLOW_V = "2";
    try {
      if (localStorage.getItem("fixer_flow_v") === FLOW_V) return;
      ["fixer_role", "fixer_loc_state", "fixer_loc"].forEach(k => localStorage.removeItem(k));
      try { sessionStorage.removeItem("fx2_splash"); sessionStorage.removeItem("fx2_loc_skip"); } catch (_) {}
      localStorage.setItem("fixer_flow_v", FLOW_V);
    } catch (_) {}
  })();

  // واجهة مكشوفة لشاشة الدخول: زر الرجوع يرجّع لشاشة إذن الموقع
  window.FX2 = Object.assign(window.FX2 || {}, {
    backToLocation() {
      try { localStorage.removeItem("fixer_loc_state"); sessionStorage.removeItem("fx2_loc_skip"); } catch (_) {}
      showLocPerm(proceedToApp);
    },
    // تغيير نوع الحساب من حسابي (بدون إعادة تسجيل دخول): يعرض شاشة اختيار الدور من جديد
    changeRole() {
      try { localStorage.removeItem("fixer_role"); } catch (_) {}
      maybeShowRole(() => showLocPerm(proceedToApp));
    },
    // تغيير الموقع من حسابي: يعرض شاشة إذن الموقع من جديد
    changeLocation() {
      try { localStorage.removeItem("fixer_loc_state"); localStorage.removeItem("fx2_loc_skip_until"); sessionStorage.removeItem("fx2_loc_skip"); } catch (_) {}
      showLocPerm(proceedToApp);
    },
  });

  // اختيار الدور بقى موجّه من الراوتينج نفسه (viewHome بيفصل عميل/فني) — مفيش خطف للشاشة
  showSplash();
})();

// مرحلة 5ب: تبويب "خدماتي" (18 كارت بصور فنيين) + اقتراح خدمة + رابط الإدارة في حسابي
(function () {
  const t = (ar, en) => ((localStorage.getItem("fixer_lang") || "ar") === "ar" ? ar : en);

  const css = `
  .fx2-svc-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin-bottom:16px}
  .fx2-svc-card{background:var(--surface);border:1px solid var(--border);border-bottom:3px solid var(--depth-light);
    border-radius:18px;overflow:hidden;cursor:pointer;box-shadow:0 10px 22px var(--shadow),inset 0 1px 0 rgba(255,255,255,.5);
    transition:transform .1s}
  .fx2-svc-card:active{transform:translateY(2px)}
  [data-theme="dark"] .fx2-svc-card{box-shadow:0 10px 22px var(--shadow)}
  .fx2-svc-photo{position:relative;aspect-ratio:4/3;background:#EAF0F8;overflow:hidden}
  [data-theme="dark"] .fx2-svc-photo{background:#1B3050}
  .fx2-svc-photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:2}
  .fx2-svc-photo .fx2-svc-fb{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;z-index:1}
  .fx2-svc-photo .fx2-svc-fb svg{width:64px;height:64px}
  .fx2-svc-info{padding:10px 12px 12px}
  .fx2-svc-info b{display:block;color:var(--text);font-size:14px}
  .fx2-svc-info span{color:#B07500;font-size:12.5px;font-weight:700}
  [data-theme="dark"] .fx2-svc-info span{color:var(--gold)}
  .fx2-suggest{border:2px dashed #E8C56A;background:#FFFDF4;display:flex;flex-direction:column;align-items:center;
    justify-content:center;gap:8px;min-height:180px;text-align:center;padding:16px}
  [data-theme="dark"] .fx2-suggest{background:#241f0c;border-color:#5c4a12}
  .fx2-suggest .fx2-plus{width:46px;height:46px;border-radius:50%;background:linear-gradient(180deg,#F8B020,#E89800);
    color:#3a2800;font-size:26px;font-weight:800;display:flex;align-items:center;justify-content:center;
    box-shadow:0 6px 14px rgba(232,152,0,.4)}
  .fx2-suggest b{color:#8a5a00;font-size:13.5px}
  [data-theme="dark"] .fx2-suggest b{color:#FFC53D}
  .fx2-suggest span{color:#999;font-size:11.5px}
  /* نسخة أصغر للرئيسية — نفس الكروت بالصور */
  .fx2-home-grid .fx2-svc-photo{aspect-ratio:16/10}
  .fx2-home-grid .fx2-svc-fb svg{width:44px;height:44px}
  .fx2-home-grid .fx2-svc-info{padding:8px 10px 10px}
  .fx2-home-grid .fx2-svc-info b{font-size:13px}
  .fx2-home-grid .fx2-svc-info span{font-size:11.5px}
  /* كروت دور الفني في لوحته */
  .fx2-home-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:14px}
  .fx2-home-cards button{background:var(--surface);border:1px solid var(--border);border-bottom:3px solid var(--depth-light);
    border-radius:16px;padding:12px 6px;font-family:inherit;font-size:12px;font-weight:800;color:var(--text);
    cursor:pointer;box-shadow:0 8px 18px var(--shadow);display:flex;flex-direction:column;align-items:center;gap:6px;transition:transform .1s}
  .fx2-home-cards button:active{transform:translateY(2px)}
  .fx2-home-cards .ci{font-size:22px}
  /* اختيار الدور: كارتين كبار */
  .fx2-role-card{display:grid;grid-template-columns:1fr 1fr;gap:12px;max-width:440px}
  .fx2-role-card h2,.fx2-role-card p{grid-column:1/-1;text-align:center}
  .fx2-role-card p{margin-bottom:6px}
  .fx2-role-opt{flex-direction:column;justify-content:center;text-align:center;padding:18px 8px;gap:10px;overflow:hidden}
  .fx2-role-opt .role-photo{display:block;width:calc(100% + 16px);max-width:none;margin:-18px -8px 2px;
    aspect-ratio:4/5;object-fit:cover;object-position:center top;border-radius:17px 17px 0 0}
  .fx2-role-opt .ico{width:84px;height:84px}
  .fx2-role-opt .fx2-chev{display:none}
  .fx2-role-opt b{font-size:15.5px}
  .fx2-role-opt span{font-size:11.5px}
  /* تباين الوضع الداكن */
  [data-theme="dark"] .fx2-stat b{color:#fff}
  [data-theme="dark"] .fx2-role-opt b{color:#EAF0F8}
  [data-theme="dark"] .fx2-role-opt span{color:#9db2cc}
  `;
  const stEl = document.createElement("style"); stEl.textContent = css; document.head.appendChild(stEl);

  function svcPhoto(key) {
    const svc = serviceByKey(key);
    const iconSvg = (svc && typeof svcIconImg === "function") ? svcIconImg(svc) : "🛠️";
    // الخدمات المعتمدة الجديدة ملهاش صور في assets/services — بنعرض الأيقونة بس
    // بدل ما نحمّل صورة مش موجودة (كانت بتطلع مربع فاضي)
    const hasPhoto = (typeof SVC_PHOTOS !== "undefined" && SVC_PHOTOS[key]) || !(svc && svc.custom);
    const src = hasPhoto ? ((typeof SVC_PHOTOS !== "undefined" && SVC_PHOTOS[key]) || ("assets/services/" + key + ".jpg")) : "";
    const img = src ? `<img src="${src}" alt="" loading="lazy" onerror="this.remove()">` : "";
    return `<div class="fx2-svc-photo"><div class="fx2-svc-fb">${iconSvg}</div>${img}</div>`;
  }

  // ---------- "أضف خدمة" للفني: اقتراح خدمة جديدة بتراجعها الإدارة ----------
  function openAddService() {
    const escA = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    openModal(`
      <h3>✨ ${t("أضف خدمة جديدة", "Add a new service")}</h3>
      <div class="field"><label>${t("اسم الخدمة بالعربي", "Service name (Arabic)")}</label><input id="ns-ar" placeholder="${t("مثال: صيانة سخانات", "e.g. Heater repair")}"></div>
      <div class="field"><label>${t("اسم الخدمة بالإنجليزي", "Service name (English)")}</label><input id="ns-en" placeholder="Heater repair"></div>
      <div class="field"><label>${t("أيقونة (إيموجي)", "Icon (emoji)")}</label><input id="ns-icon" maxlength="4" value="🛠️"></div>
      <div class="field"><label>${t("السعر المقترح (π)", "Suggested price (π)")}</label><input id="ns-price" type="number" min="1" step="1" inputmode="decimal" value="${typeof FLAT_PRICE_PI !== "undefined" ? FLAT_PRICE_PI : 5}"></div>
      <div class="field"><label>${t("وصف قصير", "Short description")}</label><textarea id="ns-desc" rows="3" placeholder="${t("بتعمل ايه بالظبط؟", "What exactly do you do?")}"></textarea></div>
      <div class="adm-note" style="font-size:11.5px;color:#8a5a00;background:#FFF6E0;border:1px dashed #E8C56A;border-radius:10px;padding:8px 10px;margin:8px 0">${t("الخدمة مش بتنزل للتطبيق فوراً — الإدارة بتراجعها الأول، ولو اتوافقت بتتضاف لخدماتك.", "The service is not published right away. An admin reviews it first, and if approved it is added to your services.")}</div>
      <button class="btn btn-pi btn-block" id="ns-send">${t("إرسال للمراجعة", "Send for review")}</button>`);
    document.getElementById("ns-send").onclick = async () => {
      const ar = document.getElementById("ns-ar").value.trim();
      const en = document.getElementById("ns-en").value.trim();
      const icon = document.getElementById("ns-icon").value.trim() || "🛠️";
      const price = Number(document.getElementById("ns-price").value);
      const description = document.getElementById("ns-desc").value.trim();
      if (!ar) { toast(t("اكتب اسم الخدمة بالعربي", "Write the service name in Arabic"), "err"); return; }
      if (!(price > 0)) { toast(t("اكتب سعر مقترح أكبر من صفر", "Enter a suggested price above zero"), "err"); return; }
      const res = await Store.submitServiceSuggestion({
        ar, en: en || ar, icon, basePrice: price, description, role: "technician",
        suggestedBy: (App.user && App.user.uid) || null,
        username: (App.user && App.user.username) || null,
      });
      closeModal();
      if (res && res.ok) toast(t("وصلنا طلبك ✅ هيتراجع من الإدارة", "Sent ✅ An admin will review it"), "ok");
      else toast(t("اتحفظ على جهازك — هيوصلنا أول ما الصلاحيات تتفعل", "Saved on your device — it will reach us once permissions are on"), "err");
    };
  }

  App.svcPhoto = svcPhoto; // مشاركة مع الصفحة الرئيسية (app.js viewHome)

  // ---------- خدماتي (الفني): قائمته هو — فاضية افتراضياً، إضافة من الكتالوج، حذف بتأكيد ----------
  App.viewMyServices = async function () {
    const s = document.getElementById("screen");
    if (!s) return;
    if (localStorage.getItem("fixer_role") !== "provider") { App.go("home"); return; }
    const uid = App.user && App.user.uid;
    // الخدمات اللي الإدارة وافقت عليها للفني ده بتتضاف لخدماته أول ما يفتح الشاشة
    try { await Store.syncApprovedServices(uid); } catch (_) {}
    const mine = await Store.getMyServices(uid);
    const card = (svc) => `
      <div class="fx2-svc-card" data-key="${svc.key}">
        ${svcPhoto(svc.key)}
        <div class="fx2-svc-info"><b>${t(svc.ar, svc.en)}</b><span>${svc.basePrice} π</span></div>
        <button class="btn btn-ghost btn-sm fx2-mysvc-del" data-key="${svc.key}">🗑️ ${t("حذف", "Delete")}</button>
      </div>`;
    s.innerHTML = `
      <button class="back-link" id="fx2-mysvc-back">→ ${t("رجوع", "Back")}</button>
      <div class="section-title">🧰 ${t("أضف خدماتك", "Add your services")}</div>
      ${mine.length
        ? `<div class="fx2-svc-grid">${mine.map(k => { const sv = serviceByKey(k); return sv ? card(sv) : ""; }).join("")}</div>`
        : `<div class="empty-state">${t("لسه مضفتش خدمات", "No services added yet")}<br><span style="color:#999;font-size:13px">${t("اختار الخدمات اللي بتقدمها عشان العملاء يلاقوك في البحث", "Pick the services you offer so clients can find you in search")}</span></div>`}
      <div style="margin-top:14px"><button class="btn btn-pi btn-block" id="fx2-mysvc-add">➕ ${t("إضافة خدمة", "Add service")}</button>
        <button class="btn btn-ghost btn-block" id="fx2-mysvc-new" style="margin-top:8px">✨ ${t("أضف خدمة جديدة", "Add a new service")}</button></div>`;
    document.getElementById("fx2-mysvc-back").onclick = () => App.go("home");
    const newSvcBtn = document.getElementById("fx2-mysvc-new");
    if (newSvcBtn) newSvcBtn.onclick = () => openAddService();
    s.querySelectorAll(".fx2-mysvc-del").forEach(b => b.onclick = async () => {
      const sv = serviceByKey(b.dataset.key);
      const nm = sv ? t(sv.ar, sv.en) : b.dataset.key;
      if (!confirm(t("تحذف ", "Remove ") + nm + t(" من خدماتك؟", " from your services?"))) return;
      await Store.removeMyService(uid, b.dataset.key, App.user);
      toast(t("اتحذفت ✅", "Removed ✅"), "ok");
      App.viewMyServices();
    });
    document.getElementById("fx2-mysvc-add").onclick = () => {
      const picked = new Set();
      openModal(`<h3>${t("اختار الخدمات اللي بتقدمها", "Pick the services you offer")}</h3>
        <div class="fx2-svc-grid" id="fx2-picker" style="max-height:55vh;overflow:auto">
          ${allServices().filter(sv => !mine.includes(sv.key)).map(sv => `
            <div class="fx2-svc-card fx2-pick" data-key="${sv.key}" style="cursor:pointer">
              ${svcPhoto(sv.key)}
              <div class="fx2-svc-info"><b>${t(sv.ar, sv.en)}</b><span>${sv.basePrice} π</span></div>
            </div>`).join("") || `<div class="empty-state">${t("ضفت كل الخدمات المتاحة ✅", "You added every available service ✅")}</div>`}
        </div>
        <div style="margin-top:12px"><button class="btn btn-pi btn-block" id="fx2-picker-add">${t("إضافة المحدد", "Add selected")} (<span id="fx2-picker-count">0</span>)</button></div>`);
      document.querySelectorAll("#fx2-picker .fx2-pick").forEach(c => c.onclick = () => {
        const k = c.dataset.key;
        if (picked.has(k)) { picked.delete(k); c.style.outline = ""; c.style.background = ""; }
        else { picked.add(k); c.style.outline = "3px solid #F8B020"; c.style.background = "#FFF7E0"; }
        document.getElementById("fx2-picker-count").textContent = picked.size;
      });
      document.getElementById("fx2-picker-add").onclick = async () => {
        if (!picked.size) { closeModal(); return; }
        await Store.addMyServices(uid, Array.from(picked), App.user);
        closeModal();
        toast(t("اتضافت ✅", "Added ✅"), "ok");
        App.viewMyServices();
      };
    };
  };

  function openSuggest() {
    openModal(`
      <h3>${t("اقترح إضافة خدمة", "Suggest a service")}</h3>
      <div class="field"><label>${t("اسم الخدمة", "Service name")}</label><input id="sg-name" placeholder="${t("مثال: صيانة سخانات", "e.g. Heater repair")}"></div>
      <div class="field"><label>${t("وصف قصير", "Short description")}</label><textarea id="sg-desc" rows="3" placeholder="${t("ايه اللي محتاجه بالظبط؟", "What do you need exactly?")}"></textarea></div>
      <button class="btn btn-pi btn-block" id="sg-send">${t("إرسال الاقتراح", "Send suggestion")}</button>`);
    document.getElementById("sg-send").onclick = async () => {
      const name = document.getElementById("sg-name").value.trim();
      const desc = document.getElementById("sg-desc").value.trim();
      if (!name) { toast(t("اكتب اسم الخدمة", "Write the service name"), "err"); return; }
      const rec = { name, ar: name, en: "", icon: "🛠️", basePrice: (typeof FLAT_PRICE_PI !== "undefined" ? FLAT_PRICE_PI : 0), description: desc, role: "client", status: "pending", suggestedBy: (App.user && App.user.uid) || null, username: (App.user && App.user.username) || null, createdAt: new Date().toISOString(), source: "piWeb" };
      try {
        const ls = JSON.parse(localStorage.getItem("fixer_suggestions") || "[]");
        ls.unshift(rec); localStorage.setItem("fixer_suggestions", JSON.stringify(ls));
      } catch (_) {}
      const demo = (typeof DEMO_MODE !== "undefined" && DEMO_MODE) || !(typeof db === "function" && db());
      if (demo) {
        (Store._demo.suggestions = Store._demo.suggestions || []).unshift(rec);
        closeModal(); toast(t("وصلنا اقتراحك ✅ شكراً", "Suggestion received ✅ Thanks"), "ok");
        return;
      }
      try {
        await db().collection("serviceSuggestions").add(rec);
        closeModal(); toast(t("وصلنا اقتراحك ✅ شكراً", "Suggestion received ✅ Thanks"), "ok");
      } catch (e) {
        closeModal();
        toast(t("اتحفظ محلي عندك — هيوصلنا أول ما الصلاحيات تتفعل", "Saved locally — will reach us once permissions are on"), "err");
      }
    };
  }

  window.FixerOpenSuggest = openSuggest; // لاستخدامها من كارت الاقتراح في الرئيسية (features.js)

  // رابط لوحة الإدارة داخل "حسابي" للأدمن بس (مش في القائمة السفلية)
  const origProfile = App.viewProfile.bind(App);
  App.viewProfile = function () {
    origProfile();
    Store.isAdmin(App.user && App.user.uid).then(ok => {
      if (!ok || !document.getElementById("p-save")) return;
      const s = document.getElementById("screen");
      const card = document.createElement("div");
      card.className = "card";
      card.style.marginTop = "14px";
      card.innerHTML = `<div class="section-title">${t("الإدارة", "Administration")}</div>
        <button class="btn btn-ghost btn-block" id="p-admin">🛠️ ${t("فتح لوحة الإدارة", "Open admin panel")}</button>`;
      s.appendChild(card);
      document.getElementById("p-admin").onclick = () => App.go("admin");
    }).catch(() => {});
  };
})();

// مرحلة 5د: تقييم الفني بعد إتمام الطلب + محفظة العميل في حسابي
(function () {
  const t = (ar, en) => ((localStorage.getItem("fixer_lang") || "ar") === "ar" ? ar : en);
  const escH2 = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- تقييم الفني: بيظهر في تفاصيل الطلب المكتمل المدفوع ----------
  const origDetails = App.viewOrderDetails.bind(App);
  App.viewOrderDetails = async function (orderId) {
    await origDetails(orderId);
    try {
      const o = await Store.getOrder(orderId);
      if (!o || o.statusKey !== "statusCompleted" || !o.isPaid) return;
      if ((App.user && App.user.uid) !== o.clientId) return;
      const s = document.getElementById("screen");
      if (!s || document.getElementById("fx2-rate-card")) return;
      const card = document.createElement("div");
      card.className = "card";
      card.id = "fx2-rate-card";
      card.style.marginTop = "12px";
      if (o.rating) {
        card.innerHTML = `<div class="section-title">${t("تقييمك", "Your rating")}</div>
          <div style="font-size:20px;color:#B07500">${"★".repeat(o.rating.stars)}${"☆".repeat(5 - o.rating.stars)}</div>
          ${o.rating.comment ? `<div style="color:#777;font-size:13px;margin-top:4px">${escH2(o.rating.comment)}</div>` : ""}`;
      } else {
        card.innerHTML = `<div class="section-title">${t("قيّم الفني", "Rate the technician")}</div>
          <div id="fx2-stars" style="font-size:26px;cursor:pointer;letter-spacing:4px;color:#B07500">☆☆☆☆☆</div>
          <div class="field" style="margin-top:8px"><textarea id="fx2-rate-comment" rows="2" placeholder="${t("تعليق اختياري", "Optional comment")}"></textarea></div>
          <button class="btn btn-pi btn-block" id="fx2-rate-send">${t("إرسال التقييم", "Submit rating")}</button>`;
      }
      s.appendChild(card);
      let stars = 0;
      const paint = () => { const el = document.getElementById("fx2-stars"); if (el) el.textContent = "★".repeat(stars) + "☆".repeat(5 - stars); };
      const starsEl = document.getElementById("fx2-stars");
      if (starsEl) starsEl.onclick = e => {
        const r = starsEl.getBoundingClientRect();
        const rtl = document.dir === "rtl" || document.documentElement.dir === "rtl";
        const frac = rtl ? (r.right - e.clientX) / r.width : (e.clientX - r.left) / r.width;
        stars = Math.min(5, Math.max(1, Math.ceil(frac * 5)));
        paint();
      };
      const send = document.getElementById("fx2-rate-send");
      if (send) send.onclick = async () => {
        if (!stars) { toast(t("اختار عدد النجوم", "Pick the stars"), "err"); return; }
        const comment = document.getElementById("fx2-rate-comment").value.trim();
        const rating = { stars, comment, at: new Date().toISOString() };
        const demo = (typeof DEMO_MODE !== "undefined" && DEMO_MODE) || !(typeof db === "function" && db());
        try {
          // تقييم واحد فقط لكل طلب مكتمل: نعيد قراءة الطلب والتقييم قبل أي كتابة
          const fresh = await Store.getOrder(orderId);
          if (!fresh || fresh.statusKey !== "statusCompleted" || (App.user && App.user.uid) !== fresh.clientId) { toast(t("التقييم متاح بعد اكتمال طلبك بس", "Reviews are only available after your order is completed"), "err"); return; }
          if (fresh.rating || await Store.hasReview(orderId)) { toast(t("قيّمت الطلب ده قبل كده", "You already reviewed this order"), "err"); App.viewOrderDetails(orderId); return; }
          if (demo) {
            const ord = Store._demo.orders.find(x => x.id === orderId);
            if (ord) ord.rating = rating;
          } else {
            // الباك إند هو اللي بيحسب متوسط تقييم الفني ويحفظه على مستند الفني (Admin SDK).
            // لو مش متاح، التقييم يتسجل مباشرة في الطلب زي الأول بدل ما الطلب يفضل من غير تقييم.
            let viaBackend = false;
            try {
              const u = (typeof firebase !== "undefined" && firebase.auth) ? firebase.auth().currentUser : null;
              const idToken = u ? await u.getIdToken() : null;
              if (idToken && typeof PI_BACKEND_URL === "string" && PI_BACKEND_URL) {
                const res = await fetch(PI_BACKEND_URL + "/ratings/submit", {
                  method: "POST", headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ idToken, orderId, stars, comment }),
                });
                viaBackend = res.ok;
              }
            } catch (_) { viaBackend = false; }
            if (!viaBackend) await db().collection("orders").doc(orderId).update({ rating });
          }
          // نسخة عامة من التقييم (reviews/{orderId}) تظهر على ملف الفني. لو القواعد لسه مش مفعّلة بتفشل بهدوء.
          try { await Store.submitReview(Object.assign({}, fresh, { id: orderId }), stars, comment); } catch (_) {}
          toast(t("شكراً! وصل تقييمك ✅", "Thanks! Rating received ✅"), "ok");
          App.viewOrderDetails(orderId);
        } catch (e) { toast(t("فشل حفظ التقييم: ", "Rating save failed: ") + e.message, "err"); }
      };
      // نضيف قسم التقييم مرة واحدة بس — شيل أي نسخة قديمة من الرندر الأصلي
      document.querySelectorAll("#fx2-rate-card").forEach((el, i, all) => { if (i < all.length - 1) el.remove(); });
    } catch (_) {}
  };

  // ---------- محفظة العميل في حسابي ----------
  // ---------- تسجيل الخروج + تثبيت زر المكافآت أسفل شاشة حسابي ----------
  async function doLogout() {
    if (!confirm(t("تسجل خروج من الحساب؟", "Sign out of your account?"))) return;
    try { if (typeof firebase !== "undefined" && firebase.auth) await firebase.auth().signOut(); } catch (_) {}
    try { if (typeof PiAuth !== "undefined") { PiAuth.accessToken = null; PiAuth.user = null; } } catch (_) {}
    try { if (typeof App !== "undefined") App.user = null; } catch (_) {}
    try {
      localStorage.removeItem("fixer_role");
      sessionStorage.removeItem("fx2_splash"); sessionStorage.removeItem("fx2_loc_skip");
    } catch (_) {}
    try { location.hash = ""; } catch (_) {}
    location.reload();
  }
  function logoutBtn() {
    let b = document.getElementById("fx2-logout");
    if (!b) {
      b = document.createElement("button");
      b.id = "fx2-logout"; b.type = "button"; b.className = "btn btn-ghost btn-block";
      b.style.marginTop = "14px";
      b.textContent = "🚪 " + t("تسجيل خروج", "Sign out");
      b.onclick = doLogout;
    }
    return b;
  }
  function changeBtn() {
    let b = document.getElementById("fx2-change");
    if (!b) {
      b = document.createElement("button");
      b.id = "fx2-change"; b.type = "button"; b.className = "btn btn-ghost btn-block";
      b.style.marginTop = "14px";
      b.textContent = "🔄 " + t("تغيير نوع الحساب / الموقع", "Change account type / location");
      b.onclick = () => {
        if (typeof openModal !== "function") return;
        openModal(`<h3 style="margin:0 0 12px">${t("إيه اللي عايز تغيره؟", "What do you want to change?")}</h3>
          <button class="btn btn-ghost btn-block" id="fx2-chg-role" type="button">👤 ${t("نوع الحساب (عميل / مقدم خدمة / زائر)", "Account type (client / provider / visitor)")}</button>
          <button class="btn btn-ghost btn-block" id="fx2-chg-loc" type="button" style="margin-top:10px">📍 ${t("الموقع", "Location")}</button>
          <button class="btn btn-ghost btn-block" id="fx2-chg-x" type="button" style="margin-top:10px">${t("إلغاء", "Cancel")}</button>`);
        document.getElementById("fx2-chg-x").onclick = () => closeModal();
        document.getElementById("fx2-chg-role").onclick = () => { closeModal(); FX2.changeRole(); };
        document.getElementById("fx2-chg-loc").onclick = () => { closeModal(); FX2.changeLocation(); };
      };
    }
    return b;
  }
  function pinBottom() {
    const s = document.getElementById("screen");
    if (!s || !document.getElementById("p-save")) return;
    s.appendChild(changeBtn());
    s.appendChild(logoutBtn());
    const rw = document.getElementById("fx-rewards-btn");
    if (rw) s.appendChild(rw);
  }
  window.FX2 = Object.assign(window.FX2 || {}, { pinBottom, logout: doLogout });

  const origProfile3 = App.viewProfile.bind(App);
  App.viewProfile = function () {
    origProfile3();
    pinBottom();
    Store.myOrders(App.user && App.user.uid).then(orders => {
      if (!document.getElementById("p-save") || document.getElementById("fx2-cwallet")) return;
      const paid = orders.filter(o => o.isPaid);
      const spent = Math.round(paid.reduce((s2, o) => s2 + (Number(o.price) || 0), 0) * 100) / 100;
      const s = document.getElementById("screen");
      const card = document.createElement("div");
      card.className = "card";
      card.id = "fx2-cwallet";
      card.style.marginTop = "14px";
      card.innerHTML = `<div class="section-title">💰 ${t("محفظتي", "My wallet")}</div>
        <div style="display:flex;justify-content:space-between;font-size:13.5px">
          <span>${t("مدفوعاتي بـ Pi", "My Pi payments")}: <b style="color:#B07500">${spent} π</b></span>
          <span>${t("عدد الطلبات المدفوعة", "Paid orders")}: <b>${paid.length}</b></span>
        </div>
        <div style="color:#999;font-size:12px;margin-top:6px">${t("كل المدفوعات بتتم جوه Pi وبتوثق على البلوكتشين.", "All payments go through Pi and are recorded on-chain.")}</div>`;
      s.appendChild(card);
      pinBottom();
    }).catch(() => {});
  };
})();


// ---------- حسابي: بند مستقل "تغيير الموقع الجغرافي" (منفصل عن تبديل نوع الحساب) ----------
(function () {
  const t = (ar, en) => ((localStorage.getItem("fixer_lang") || "ar") === "ar" ? ar : en);
  const prevProfile = App.viewProfile.bind(App);
  App.viewProfile = function () {
    prevProfile();
    try {
      if (document.getElementById("fx2-profile-loc")) return;
      const sw = document.getElementById("p-switch-role");
      if (!sw || !window.Geo) return;
      const card = document.createElement("div");
      card.className = "card"; card.id = "fx2-profile-loc"; card.style.marginTop = "12px";
      const draw = () => {
        card.innerHTML = `<div class="section-title">📍 ${t("الموقع الجغرافي", "Location")}</div>
          <div class="field"><label>${t("موقعك الحالي في التطبيق", "Your current location in the app")}</label><input value="${String(Geo.locLabel()).replace(/"/g, "&quot;")}" disabled></div>
          <button class="btn btn-ghost btn-block" id="p-change-loc" type="button">📍 ${t("تغيير الموقع الجغرافي", "Change location")}</button>`;
        card.querySelector("#p-change-loc").onclick = open;
      };
      const open = () => {
        openModal(`<h3>📍 ${t("تغيير الموقع الجغرافي", "Change location")}</h3>
          <p style="font-size:13px;line-height:1.7">${t("بنستخدم موقعك عشان نوريك الأقرب ليك. موقعك بيفضل على جهازك.", "We use your location to show you what is nearest. Your location stays on your device.")}</p>
          <div id="p-loc-err" role="alert" style="display:none;background:#FDE8E8;color:#8f2b2b;border:1px solid #f0c9c9;border-radius:12px;padding:10px 12px;margin:8px 0;font-size:13px;line-height:1.7"></div>
          <div class="modal-actions">
            <button class="btn btn-gold" id="p-loc-gps" type="button">${t("استخدم موقعي الحالي", "Use my current location")}</button>
            <button class="btn btn-ghost" id="p-loc-city" type="button">${t("اختار مدينتي", "Choose my city")}</button>
            <button class="btn btn-danger" id="p-loc-x" type="button">${t("إلغاء", "Cancel")}</button>
          </div>`);
        document.getElementById("p-loc-x").onclick = closeModal;
        document.getElementById("p-loc-city").onclick = () => { closeModal(); Geo.pickCity(() => { toast(t("اتغيّر الموقع ✅", "Location updated ✅"), "ok"); draw(); }); };
        document.getElementById("p-loc-gps").onclick = () => {
          const err = document.getElementById("p-loc-err");
          const bad = () => { err.style.display = "block"; err.textContent = t("ما قدرناش نحدد موقعك. فعّل إذن الموقع من إعدادات Pi Browser أو الجهاز وحاول تاني، أو اختار مدينتك. موقعك القديم لسه زي ما هو.", "We could not get your location. Enable location permission in Pi Browser or device settings and try again, or choose your city. Your previous location is unchanged."); };
          if (!navigator.geolocation) { bad(); return; }
          navigator.geolocation.getCurrentPosition(p => {
            try { localStorage.setItem("fixer_loc_state", "granted"); localStorage.setItem("fixer_loc", JSON.stringify({ lat: Math.round(p.coords.latitude * 1000) / 1000, lon: Math.round(p.coords.longitude * 1000) / 1000, at: Date.now() })); } catch (_) {}
            closeModal(); toast(t("اتغيّر الموقع ✅", "Location updated ✅"), "ok"); draw();
          }, bad, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
        };
      };
      draw();
      const host = sw.closest(".card");
      host.parentNode.insertBefore(card, host);
    } catch (_) {}
  };
})();


// ---------- المرحلة 2: صورة المشكلة + إعادة حجز نفس الفني ----------
(function () {
  const t = (ar, en) => ((localStorage.getItem("fixer_lang") || "ar") === "ar" ? ar : en);
  const okSrc = s => typeof s === "string" && s.indexOf("data:image/jpeg;base64,") === 0;
  // تصغير الصورة: أطول ضلع 800px، JPEG، لحد ~180KB. بتتخزن جوه الطلب نفسه (من غير أي خدمة تخزين مدفوعة)
  App.compressPhoto = function (file) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onerror = reject;
      fr.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          let scale = Math.min(1, 800 / Math.max(img.width, img.height)), q = 0.7, out = "";
          for (let i = 0; i < 5; i++) {
            const cv = document.createElement("canvas");
            cv.width = Math.max(1, Math.round(img.width * scale)); cv.height = Math.max(1, Math.round(img.height * scale));
            cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
            out = cv.toDataURL("image/jpeg", q);
            if (out.length <= 180000) return resolve(out);
            scale *= 0.8; q = Math.max(0.5, q - 0.05);
          }
          out.length <= 250000 ? resolve(out) : reject(new Error("too_big"));
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  };
  App.photoThumb = function (o, inline) {
    if (!o || !okSrc(o.problemPhoto)) return "";
    return `<span style="display:${inline ? "inline" : "block"};margin:6px 0"><img class="fx-prob-img" src="${o.problemPhoto}" alt="${t("صورة المشكلة", "Problem photo")}" style="width:${inline ? 120 : 96}px;height:${inline ? 90 : 72}px;object-fit:cover;border-radius:10px;cursor:zoom-in;border:1px solid rgba(128,128,128,.35)"></span>`;
  };
  document.addEventListener("click", e => {
    const im = e.target && e.target.closest && e.target.closest(".fx-prob-img");
    if (!im) return;
    e.stopPropagation();
    openModal(`<h3>📷 ${t("صورة المشكلة", "Problem photo")}</h3><img src="${im.getAttribute("src")}" alt="" style="width:100%;border-radius:12px;display:block"><div class="modal-actions" style="margin-top:12px"><button class="btn btn-ghost" id="fx-prob-x" type="button">${t("إغلاق", "Close")}</button></div>`);
    const x = document.getElementById("fx-prob-x"); if (x) x.onclick = closeModal;
  }, true);

  // إعادة الحجز: للعميل صاحب الطلب بس، بعد ما الطلب يخلص أو يتلغي. بتفتح نافذة الطلب العادية (نفس السعر والعمولة والضمان) والعميل بيأكد منها.
  App.canRebook = function (o) {
    return !!(o && App.user && !App.user.visitor && o.clientId === App.user.uid && o.providerId && (o.statusKey === "statusCompleted" || o.statusKey === "statusCancelled") && serviceByKey(o.specialtyKey));
  };
  App.rebook = async function (o) {
    if (!App.canRebook(o)) return;
    const p = await Store.getProvider(o.providerId);
    if (!p || p.verified !== true || p.suspended === true) { toast(t("الفني ده مش متاح للحجز دلوقتي", "This technician is not available right now"), "err"); return; }
    if (Array.isArray(p.specialties) && p.specialties.length && !p.specialties.includes(o.specialtyKey)) { toast(t("الفني ده مبقاش بيقدّم الخدمة دي", "This technician no longer offers this service"), "err"); return; }
    App.openOrderModal(Object.assign({ uid: o.providerId }, p), serviceByKey(o.specialtyKey));
  };
})();
