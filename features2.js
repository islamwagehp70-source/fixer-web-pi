// مرحلة 4 (دفعة 2): سبلاتش + اختيار الدور + لوحة الفني — طبقة إضافية (بيانات تجريبية)
(function () {
  const t = (ar, en) => ((localStorage.getItem("fixer_lang") || "ar") === "ar" ? ar : en);
  const escH = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- ستايلات الدفعة ----------
  const css = `
  .fx2-splash { position: fixed; inset: 0; z-index: 999; background: linear-gradient(160deg, #6B21A8, #3B0764);
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px;
    transition: opacity .5s ease; }
  .fx2-splash.hide { opacity: 0; pointer-events: none; }
  .fx2-splash img { width: 96px; height: 96px; filter: drop-shadow(0 6px 18px rgba(0,0,0,.35)); }
  .fx2-splash .fx2-word { color: #fff; font-size: 30px; font-weight: 800; letter-spacing: .5px; }
  .fx2-splash .fx2-tag { color: #C4B5FD; font-size: 14px; font-weight: 500; }
  .fx2-splash .fx2-load { width: 44px; height: 44px; border-radius: 50%; border: 4px solid rgba(255,255,255,.25);
    border-top-color: #F59E0B; animation: fx2spin 1s linear infinite; margin-top: 8px; }
  @keyframes fx2spin { to { transform: rotate(360deg); } }
  .fx2-role { position: fixed; inset: 0; z-index: 998; background: rgba(31,16,51,.55); backdrop-filter: blur(6px);
    display: flex; align-items: center; justify-content: center; padding: 20px; }
  .fx2-role.hide { display: none; }
  .fx2-role-card { background: #fff; border-radius: 24px; padding: 26px 20px; width: 100%; max-width: 420px;
    box-shadow: 0 18px 50px rgba(20,8,40,.35); text-align: center; }
  .fx2-role-card h2 { color: #3B0764; font-size: 21px; margin: 4px 0 2px; }
  .fx2-role-card p { color: #666; font-size: 13.5px; margin-bottom: 18px; }
  .fx2-role-opt { display: flex; align-items: center; gap: 14px; width: 100%; text-align: start; cursor: pointer;
    border: 2px solid #EDE7FB; background: #FAFAFF; border-radius: 18px; padding: 16px; margin-bottom: 12px;
    font-family: inherit; transition: border-color .15s, transform .1s; }
  .fx2-role-opt:active { transform: scale(.98); }
  .fx2-role-opt:hover { border-color: #6B21A8; }
  .fx2-role-opt .ico { width: 52px; height: 52px; border-radius: 16px; display: flex; align-items: center;
    justify-content: center; font-size: 26px; background: #EDE7FB; flex-shrink: 0; }
  .fx2-role-opt.gold .ico { background: #FEF3C7; }
  .fx2-role-opt b { display: block; color: #1F1F1F; font-size: 16px; }
  .fx2-role-opt span { color: #777; font-size: 12.5px; }
  .fx2-stats { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-bottom: 14px; }
  .fx2-stat { background: #fff; border: 1px solid #E2D9F7; border-radius: 16px; padding: 12px; text-align: center; }
  .fx2-stat b { display: block; color: #6B21A8; font-size: 19px; }
  .fx2-stat span { color: #777; font-size: 11.5px; }
  .fx2-toggle { display: flex; align-items: center; justify-content: space-between; background: #fff;
    border: 1px solid #E2D9F7; border-radius: 16px; padding: 12px 14px; margin-bottom: 14px; }
  .fx2-switch { width: 46px; height: 26px; border-radius: 13px; background: #D8D5E3; position: relative; cursor: pointer; transition: background .2s; border: none; }
  .fx2-switch::after { content: ""; position: absolute; top: 3px; inset-inline-start: 3px; width: 20px; height: 20px;
    border-radius: 50%; background: #fff; transition: transform .2s; }
  .fx2-switch.on { background: #6B21A8; }
  .fx2-switch.on::after { transform: translateX(-20px); }
  [dir="ltr"] .fx2-switch.on::after { transform: translateX(20px); }
  .fx2-req { background: #fff; border: 1px solid #E2D9F7; border-radius: 18px; padding: 14px; margin-bottom: 10px; }
  .fx2-req .fx2-req-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
  .fx2-req .fx2-req-svc { font-weight: 700; color: #1F1F1F; font-size: 15px; }
  .fx2-req .fx2-req-price { color: #B45309; font-weight: 800; font-size: 15px; }
  .fx2-req .fx2-req-meta { color: #777; font-size: 12.5px; margin-bottom: 10px; }
  .fx2-req .fx2-req-actions { display: flex; gap: 8px; }
  .fx2-badge { display: inline-block; background: #FEF3C7; color: #92400E; font-size: 11px; font-weight: 700;
    border-radius: 8px; padding: 2px 8px; }
  .fx2-tabs { display: flex; gap: 8px; margin-bottom: 14px; }
  .fx2-tab { flex: 1; border: 1.5px solid #E2D9F7; background: #fff; color: #6B21A8; border-radius: 12px;
    padding: 9px 4px; font-family: inherit; font-weight: 700; font-size: 13px; cursor: pointer; }
  .fx2-tab.active { background: #6B21A8; color: #fff; border-color: #6B21A8; }
  `;
  const st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  // ---------- سبلاتش ----------
  function showSplash() {
    if (sessionStorage.getItem("fx2_splash")) { maybeShowRole(); return; }
    sessionStorage.setItem("fx2_splash", "1");
    const d = document.createElement("div");
    d.className = "fx2-splash";
    d.innerHTML = `<img src="logo.svg" alt="FIXER">
      <div class="fx2-word">${t("المنقذ", "FIXER")} × π</div>
      <div class="fx2-tag">${t("كل الخدمات المنزلية في مكان واحد", "All home services in one place")}</div>
      <div class="fx2-load"></div>`;
    document.body.appendChild(d);
    setTimeout(() => { d.classList.add("hide"); setTimeout(() => d.remove(), 600); maybeShowRole(); }, 1700);
  }

  // ---------- اختيار الدور ----------
  function maybeShowRole() {
    if (localStorage.getItem("fixer_role")) return;
    const d = document.createElement("div");
    d.className = "fx2-role";
    d.innerHTML = `<div class="fx2-role-card">
      <h2>${t("أهلاً بيك في المنقذ", "Welcome to FIXER")} 👋</h2>
      <p>${t("اختار هتستخدم التطبيق إزاي", "Choose how you will use the app")}</p>
      <button class="fx2-role-opt" data-role="client">
        <div class="ico">🏠</div>
        <div><b>${t("عميل", "Client")}</b><span>${t("اطلب خدمات منزلية وتتبعها", "Request and track home services")}</span></div>
      </button>
      <button class="fx2-role-opt gold" data-role="provider">
        <div class="ico">🛠️</div>
        <div><b>${t("فني / مقدم خدمة", "Provider")}</b><span>${t("استقبل الطلبات ونفذها واكسب", "Receive jobs, do them, earn")}</span></div>
      </button>
    </div>`;
    document.body.appendChild(d);
    d.querySelectorAll("[data-role]").forEach(b => b.onclick = () => {
      localStorage.setItem("fixer_role", b.dataset.role);
      d.classList.add("hide");
      setTimeout(() => d.remove(), 300);
      if (b.dataset.role === "provider") renderProvider();
    });
  }

  const isProvider = () => localStorage.getItem("fixer_role") === "provider";

  // ---------- بيانات تجريبية للفني ----------
  const demoReqs = [
    { id: "req-1", svc: ["سباكة", "Plumbing"], ico: "🔧", addr: t("حي الأربعين، السويس", "Arbaeen, Suez"), km: "1.4", when: t("فوري", "ASAP"), price: 5, urgent: true },
    { id: "req-2", svc: ["كهرباء", "Electrical"], ico: "💡", addr: t("فيصل، السويس", "Faisal, Suez"), km: "2.8", when: t("النهارده 6 م", "Today 6 PM"), price: 5, urgent: false },
    { id: "req-3", svc: ["تكييف وتبريد", "AC"], ico: "❄️", addr: t("الجناين، السويس", "Ganayen, Suez"), km: "3.5", when: t("بكرة 10 ص", "Tomorrow 10 AM"), price: 5, urgent: false },
  ];
  let accepted = [];

  // ---------- لوحة الفني ----------
  function renderProvider() {
    const s = document.getElementById("screen");
    if (!s) return;
    s.innerHTML = `
      <div class="section-title">🛠️ ${t("لوحة الفني", "Provider dashboard")}</div>
      <div class="fx2-toggle">
        <div><b>${t("حالة الاتصال", "Availability")}</b><div style="color:#777;font-size:12px" id="fx2-onoff-lbl">${t("متاح لاستقبال طلبات", "Online, receiving jobs")}</div></div>
        <button class="fx2-switch on" id="fx2-switch" aria-label="toggle"></button>
      </div>
      <div class="fx2-stats">
        <div class="fx2-stat"><b>${demoReqs.length}</b><span>${t("طلبات جديدة", "New requests")}</span></div>
        <div class="fx2-stat"><b id="fx2-acc-count">${accepted.length}</b><span>${t("طلباتي الجارية", "My active jobs")}</span></div>
        <div class="fx2-stat"><b>142.5 π</b><span>${t("أرباح الأسبوع", "This week's earnings")}</span></div>
        <div class="fx2-stat"><b>⭐ 4.8</b><span>${t("تقييمي", "My rating")}</span></div>
      </div>
      <div class="fx2-tabs">
        <button class="fx2-tab active" data-tab="new">${t("طلبات جديدة", "New")}</button>
        <button class="fx2-tab" data-tab="mine">${t("طلباتي", "My jobs")}</button>
        <button class="fx2-tab" data-tab="acct">${t("حسابي", "Account")}</button>
      </div>
      <div id="fx2-tab-body"></div>`;
    const body = document.getElementById("fx2-tab-body");
    const sw = document.getElementById("fx2-switch");
    sw.onclick = () => {
      sw.classList.toggle("on");
      document.getElementById("fx2-onoff-lbl").textContent = sw.classList.contains("on")
        ? t("متاح لاستقبال طلبات", "Online, receiving jobs") : t("غير متاح حالياً", "Offline now");
    };
    const tabNew = () => {
      body.innerHTML = demoReqs.length ? demoReqs.map(r => `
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
    const tabMine = () => {
      body.innerHTML = accepted.length ? accepted.map(r => `
        <div class="fx2-req"><div class="fx2-req-top"><span class="fx2-req-svc">${r.ico} ${t(r.svc[0], r.svc[1])}</span><span class="fx2-req-price">${r.price} π</span></div>
        <div class="fx2-req-meta">📍 ${r.addr} · ${t("العميل في الانتظار", "Client is waiting")}</div>
        <div class="fx2-req-actions"><button class="btn btn-pi btn-sm">▶️ ${t("بدء العمل", "Start job")}</button>
        <button class="btn btn-ghost btn-sm">✔️ ${t("إنهاء", "Complete")}</button></div></div>`).join("")
        : `<div class="empty-state">${t("لسه ماعندكش طلبات مقبولة", "No accepted jobs yet")}</div>`;
    };
    const tabAcct = () => {
      body.innerHTML = `
        <div class="fx2-req"><div class="fx2-req-top"><span class="fx2-req-svc">👷 ${t("محمد سيد — سباك", "Mohamed Sayed — Plumber")}</span></div>
        <div class="fx2-req-meta">${t("حالة التوثيق", "Verification")}: <span class="fx2-badge">⏳ ${t("قيد المراجعة", "Under review")}</span></div>
        <div class="fx2-req-meta">${t("التخصصات", "Specialties")}: ${t("سباكة، تكييف", "Plumbing, AC")} · ${t("الخبرة", "Experience")}: 8 ${t("سنين", "years")}</div></div>
        <div class="fx2-req"><div class="fx2-req-top"><span class="fx2-req-svc">💰 ${t("المحفظة", "Wallet")}</span></div>
        <div class="fx2-req-meta">${t("إجمالي الأرباح", "Total earnings")}: 512.5 π · ${t("عمولة التطبيق 5%", "5% app fee")} · ${t("الصافي", "Net")}: 486.9 π</div>
        <div class="fx2-req-meta" style="color:#999">${t("التسوية يدوية من الإدارة حالياً (وضع تجريبي)", "Manual settlement by admin for now (demo)")}</div></div>`;
    };
    const tabs = { new: tabNew, mine: tabMine, acct: tabAcct };
    s.querySelectorAll(".fx2-tab").forEach(b => b.onclick = () => {
      s.querySelectorAll(".fx2-tab").forEach(x => x.classList.toggle("active", x === b));
      tabs[b.dataset.tab]();
    });
    tabNew();
  }

  // ---------- التكامل مع دورة الرسم ----------
  let busy2 = false;
  function sync() {
    if (busy2) return;
    busy2 = true;
    try {
      if (isProvider() && document.querySelector("#screen .grid")) {
        document.querySelectorAll(".fx-urgent").forEach(x => x.remove());
        const nb = document.getElementById("fx-nearby");
        if (nb) nb.closest(".fx").remove();
        renderProvider();
      }
    } finally { busy2 = false; }
  }

  showSplash();
  setInterval(sync, 1200);
  setTimeout(sync, 500);
})();
