// PI LIVE: شريط سعر Pi في السوق (للعرض فقط). مش مرتبط بالدفع ولا بأسعار الخدمات ولا بالعمولة.
// المصدر: CoinGecko (سعر Pi/USD من البورصات، تغير 24 ساعة) + ExchangeRate-API (USD/EGP، بيتحدث يوميًا).
// بدون مفاتيح API. بيتنادى من المتصفح بعد تحميل الصفحة وبشكل غير متزامن، مع كاش محلي.
(function () {
  // شريط السعر للتست نت بس: على mainnet (env.sandbox مش true) مفيش نداء لـ CoinGecko ولا ER-API ولا الشريط بيتركّب.
  const SANDBOX = !!(window.FIXER_ENV && window.FIXER_ENV.sandbox === true);
  if (!SANDBOX) return;
  const t = (ar, en) => ((localStorage.getItem("fixer_lang") || "ar") === "ar" ? ar : en);
  const lang = () => (localStorage.getItem("fixer_lang") || "ar");
  const escH = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const PRICE_URL = "https://api.coingecko.com/api/v3/simple/price?ids=pi-network&vs_currencies=usd,egp&include_24hr_change=true&include_last_updated_at=true";
  const FX_URL = "https://open.er-api.com/v6/latest/USD";
  const K_PRICE = "fixer_pilive", K_FX = "fixer_usdegp";
  const REFRESH_MS = 60 * 1000;        // تحديث كل 60 ثانية
  const FX_TTL_MS = 60 * 60 * 1000;    // سعر الصرف بيتخزن ساعة
  const MARKET_FRESH_MS = 5 * 60 * 1000; // بيانات السوق أقدم من 5 دقايق = مش LIVE
  const FETCH_FRESH_MS = 2 * 60 * 1000;  // آخر نداء ناجح أقدم من دقيقتين = مش LIVE
  const BACKOFF_MS = 2 * 60 * 1000;      // بعد 429 أو خطأ

  const css = document.createElement("style");
  css.textContent = `
  .fx4-tick { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; width: 100%; box-sizing: border-box; cursor: pointer;
    background: #fff; border: 1px solid #E3EBF7; border-radius: 14px; padding: 8px 12px; margin: 0 0 12px; color: #002048;
    font-family: inherit; text-align: start; -webkit-tap-highlight-color: transparent; }
  .fx4-tick:active { transform: scale(.995); }
  .fx4-pi { width: 30px; height: 30px; border-radius: 50%; background: #F8B020; color: #002048; font-weight: 800; font-size: 17px;
    display: flex; align-items: center; justify-content: center; flex: 0 0 auto; font-family: Poppins, Tajawal, sans-serif; }
  .fx4-name { font-weight: 800; font-size: 12.5px; letter-spacing: .4px; display: flex; align-items: center; gap: 5px; font-family: Poppins, Tajawal, sans-serif; }
  .fx4-live { display: inline-flex; align-items: center; gap: 4px; font-size: 10px; font-weight: 700; color: #1B8A4B; }
  .fx4-live i { width: 7px; height: 7px; border-radius: 50%; background: #1B8A4B; animation: fx4pulse 1.6s infinite; }
  .fx4-stale { font-size: 10px; font-weight: 700; color: #8A6D00; background: #FFF3CD; border-radius: 8px; padding: 1px 6px; }
  @keyframes fx4pulse { 0% { opacity: 1; } 50% { opacity: .25; } 100% { opacity: 1; } }
  .fx4-prices { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; flex: 1 1 auto; font-weight: 800; font-size: 14px; }
  .fx4-prices small { font-weight: 600; font-size: 11px; color: #5A6B85; margin-inline-start: 2px; }
  .fx4-meta { display: flex; align-items: center; gap: 8px; width: 100%; font-size: 11px; color: #5A6B85; padding-inline-start: 40px; margin-top: -4px; }
  .fx4-chg { font-weight: 800; font-size: 12px; border-radius: 8px; padding: 1px 6px; }
  .fx4-chg.up { color: #1B8A4B; background: #E5F6EC; }
  .fx4-chg.down { color: #C62828; background: #FDECEC; }
  .fx4-chg.flat { color: #5A6B85; background: #EEF3FB; }
  .fx4-sheet h3 { margin: 0 0 10px; color: #002048; }
  .fx4-row { display: flex; justify-content: space-between; gap: 10px; padding: 8px 0; border-bottom: 1px solid #EEF3FB; font-size: 14px; }
  .fx4-row span:first-child { color: #5A6B85; }
  .fx4-row b { text-align: end; }
  .fx4-note { font-size: 12.5px; line-height: 1.8; color: #5A6B85; margin: 12px 0 10px; }
  [data-theme="dark"] .fx4-tick { background: #0F2547; border-color: #2A4570; color: #EAF0F8; }
  [data-theme="dark"] .fx4-prices small, [data-theme="dark"] .fx4-meta { color: #9DB2CC; }
  [data-theme="dark"] .fx4-chg.up { background: rgba(27,138,75,.25); color: #6FE0A0; }
  [data-theme="dark"] .fx4-chg.down { background: rgba(198,40,40,.25); color: #FF9C9C; }
  [data-theme="dark"] .fx4-chg.flat { background: #1B3358; color: #9DB2CC; }
  [data-theme="dark"] .fx4-live { color: #6FE0A0; } [data-theme="dark"] .fx4-live i { background: #6FE0A0; }
  [data-theme="dark"] .fx4-stale { background: #4A3B00; color: #FFD866; }
  [data-theme="dark"] .fx4-sheet h3 { color: #fff; }
  [data-theme="dark"] .fx4-row { border-color: #2A4570; } [data-theme="dark"] .fx4-row span:first-child, [data-theme="dark"] .fx4-note { color: #9DB2CC; }
  `;
  document.head.appendChild(css);

  // ---------- الحالة والكاش ----------
  const load = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (_) { return null; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  let price = load(K_PRICE);   // { usd, chg, cgAt (ثواني), cgEgp, okAt (ms) }
  let fx = load(K_FX);         // { rate, updated (ثواني من المصدر), at (ms) }
  let lastErr = null, lastAttempt = 0, nextAllowed = 0, inflight = false;

  const getJson = async (url) => {
    const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const to = setTimeout(() => ctl && ctl.abort(), 8000);
    try {
      const r = await fetch(url, { signal: ctl ? ctl.signal : undefined, cache: "no-store" });
      if (r.status === 429) { const e = new Error("rate"); e.rate = true; throw e; }
      if (!r.ok) throw new Error("http " + r.status);
      return await r.json();
    } finally { clearTimeout(to); }
  };

  async function refresh(force) {
    if (inflight) return;
    const now = Date.now();
    if (!force && now < nextAllowed) return;
    inflight = true; lastAttempt = now;
    try {
      // سعر الصرف (مرة في الساعة)
      if (!fx || !fx.rate || now - fx.at > FX_TTL_MS) {
        try {
          const j = await getJson(FX_URL);
          const rate = j && j.result === "success" && j.rates && Number(j.rates.EGP);
          if (rate > 0) { fx = { rate, updated: Number(j.time_last_update_unix) || null, at: now }; save(K_FX, fx); }
        } catch (_) { /* نكمل بآخر سعر صرف معروف لو موجود */ }
      }
      const j = await getJson(PRICE_URL);
      const p = j && j["pi-network"];
      if (!p || !(Number(p.usd) > 0)) throw new Error("bad data");
      price = { usd: Number(p.usd), chg: typeof p.usd_24h_change === "number" ? p.usd_24h_change : null,
        cgAt: Number(p.last_updated_at) || null, cgEgp: Number(p.egp) > 0 ? Number(p.egp) : null, okAt: Date.now() };
      save(K_PRICE, price);
      lastErr = null; nextAllowed = Date.now() + REFRESH_MS - 1000;
    } catch (e) {
      lastErr = e && e.rate ? "rate" : "net";
      nextAllowed = Date.now() + (e && e.rate ? BACKOFF_MS : REFRESH_MS);
    } finally { inflight = false; render(); }
  }

  // ---------- الحساب ----------
  function view() {
    if (!price) return null;
    const now = Date.now();
    const marketAge = price.cgAt ? now - price.cgAt * 1000 : Infinity;
    const fetchAge = now - price.okAt;
    const live = !lastErr && marketAge <= MARKET_FRESH_MS && fetchAge <= FETCH_FRESH_MS;
    const egp = fx && fx.rate ? price.usd * fx.rate : price.cgEgp;
    const egpApprox = !(fx && fx.rate) && !!price.cgEgp;
    const stamp = price.cgAt ? price.cgAt * 1000 : price.okAt;
    return { live, usd: price.usd, egp, egpApprox, chg: price.chg, stamp, ageMin: Math.max(0, Math.round((now - stamp) / 60000)), rate: fx && fx.rate, rateAt: fx && fx.updated ? fx.updated * 1000 : (fx && fx.at) };
  }

  const fmtUsd = v => "$" + (v >= 1 ? v.toFixed(2) : v.toFixed(4));
  const fmtEgp = v => (v == null ? "—" : v.toFixed(2));
  const fmtChg = c => (c == null ? "—" : (c > 0 ? "+" : "") + c.toFixed(2) + "%");
  const chgCls = c => (c == null || Math.abs(c) < 0.005 ? "flat" : c > 0 ? "up" : "down");
  const arrow = c => (c == null || Math.abs(c) < 0.005 ? "•" : c > 0 ? "▲" : "▼");
  const fmtTime = ms => { try { return new Date(ms).toLocaleTimeString(lang() === "ar" ? "ar-EG" : "en-GB", { hour: "2-digit", minute: "2-digit" }); } catch (_) { return ""; } };
  const fmtDate = ms => { try { return new Date(ms).toLocaleDateString(lang() === "ar" ? "ar-EG" : "en-GB", { day: "numeric", month: "short", year: "numeric" }); } catch (_) { return ""; } };
  const ageTxt = m => (m < 1 ? t("أقل من دقيقة", "under a minute") : m < 60 ? m + " " + t("د", "min") : Math.round(m / 60) + " " + t("س", "h"));

  // ---------- العرض ----------
  function render() {
    const el = document.getElementById("fx4-tick");
    if (!el) return;
    const v = view();
    const badge = v ? (v.live
      ? `<span class="fx4-live"><i></i>LIVE</span>`
      : `<span class="fx4-stale">${t("غير محدّث", "Not updated")}</span>`)
      : `<span class="fx4-stale">${t("غير متاح", "Unavailable")}</span>`;
    el.innerHTML = `<span class="fx4-pi">π</span>
      <span class="fx4-name">PI LIVE ${badge}</span>
      <span class="fx4-prices">${v ? `<span dir="ltr">${fmtUsd(v.usd)}<small>USD</small></span><span dir="ltr">${fmtEgp(v.egp)}<small>${v.egpApprox ? "~" : ""}EGP</small></span>` : `<span>—</span>`}</span>
      ${v ? `<span class="fx4-meta"><span class="fx4-chg ${chgCls(v.chg)}" dir="ltr">${arrow(v.chg)} ${fmtChg(v.chg)}</span><span>24${t("س", "h")}</span><span>·</span><span>${t("آخر تحديث", "Updated")} ${fmtTime(v.stamp)}${v.live ? "" : " (" + t("منذ ", "") + ageTxt(v.ageMin) + (lang() === "ar" ? "" : " ago") + ")"}</span></span>` : `<span class="fx4-meta"><span>${t("مش قادر أجيب السعر دلوقتي", "Could not load the price right now")}</span></span>`}`;
  }

  function openSheet() {
    if (typeof openModal !== "function") return;
    const v = view();
    const row = (a, b) => `<div class="fx4-row"><span>${a}</span><b>${b}</b></div>`;
    openModal(`<div class="fx4-sheet">
      <h3>π PI LIVE ${v ? (v.live ? '<span class="fx4-live"><i></i>LIVE</span>' : '<span class="fx4-stale">' + t("غير محدّث", "Not updated") + "</span>") : ""}</h3>
      ${v ? row(t("السعر بالدولار", "Price (USD)"), `<span dir="ltr">${fmtUsd(v.usd)}</span>`)
        + row(t("السعر بالجنيه", "Price (EGP)"), `<span dir="ltr">${v.egpApprox ? "~" : ""}${fmtEgp(v.egp)} EGP</span>`)
        + row(t("التغير خلال 24 ساعة", "24h change"), `<span class="fx4-chg ${chgCls(v.chg)}" dir="ltr">${arrow(v.chg)} ${fmtChg(v.chg)}</span>`)
        + row(t("سعر الدولار بالجنيه", "USD to EGP rate"), v.rate ? `<span dir="ltr">${v.rate.toFixed(2)}</span>${v.rateAt ? " · " + fmtDate(v.rateAt) : ""}` : t("غير متاح (تقريبي من CoinGecko)", "Unavailable (approx. from CoinGecko)"))
        + row(t("آخر تحديث للسعر", "Price updated"), fmtTime(v.stamp) + " · " + fmtDate(v.stamp))
        : `<div class="empty-state">${t("مفيش بيانات لسه. جرّب بعد شوية.", "No data yet. Try again shortly.")}</div>`}
      ${row(t("المصدر", "Source"), "CoinGecko · ExchangeRate-API")}
      <div class="fx4-note">${t(
        "للعلم فقط. ده سعر Pi المتداول في السوق (Mainnet) على البورصات، مش سعر الخدمات داخل المُنقذ. " + (SANDBOX ? "التطبيق شغال على Pi Testnet وأسعار الخدمات بـ π ما بتتأثرش بالسعر ده." : "أسعار الخدمات بـ π ما بتتأثرش بالسعر ده.") + " سعر الجنيه = سعر Pi بالدولار × سعر الدولار بالجنيه، وسعر الصرف بيتحدث مرة يوميًا.",
        "For information only. This is the market price of Pi (Mainnet) on exchanges, not a Fixer service price. " + (SANDBOX ? "The app runs on Pi Testnet and service prices in π are not affected by it." : "Service prices in π are not affected by it.") + " EGP = Pi price in USD × USD/EGP rate, which updates once a day.")}</div>
      <button class="btn btn-ghost btn-block" id="fx4-close" type="button">${t("إغلاق", "Close")}</button></div>`);
    const c = document.getElementById("fx4-close");
    if (c) c.onclick = () => closeModal();
  }

  function mount() {
    const s = document.getElementById("screen");
    if (!s) return;
    const old = document.getElementById("fx4-tick");
    if (old) old.remove();
    const el = document.createElement("div");
    el.id = "fx4-tick"; el.className = "fx4-tick"; el.setAttribute("role", "button"); el.tabIndex = 0;
    el.setAttribute("aria-label", "PI LIVE");
    el.onclick = openSheet;
    el.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openSheet(); } };
    s.insertBefore(el, s.firstChild);
    render();
    // التحميل بعد ما الصفحة ترسم (من غير ما يبطّأ أول عرض)
    setTimeout(() => refresh(false), 300);
  }

  // ---------- ربطه بالرئيسية (عميل وفني) ----------
  if (typeof App !== "undefined" && typeof App.viewHome === "function") {
    const origHome = App.viewHome.bind(App);
    App.viewHome = function () {
      const r = origHome.apply(this, arguments);
      try { mount(); } catch (_) {}
      return r;
    };
  }

  if (typeof App !== "undefined" && typeof App.viewProviderHome === "function") {
    const origProv = App.viewProviderHome.bind(App);
    App.viewProviderHome = function () {
      const r = origProv.apply(this, arguments);
      try { mount(); } catch (_) {}
      return r;
    };
  }

  // دورة خفيفة: كل 15 ثانية نحدّث العرض (حالة LIVE/الوقت)، وبنجيب السعر كل 60 ثانية ولو التبويب ظاهر
  setInterval(() => {
    if (document.hidden) return;
    render();
    if (document.getElementById("fx4-tick") && Date.now() - lastAttempt >= REFRESH_MS) refresh(false);
  }, 15000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && document.getElementById("fx4-tick") && Date.now() - lastAttempt >= REFRESH_MS) refresh(false);
  });
  window.addEventListener("online", () => { nextAllowed = 0; if (document.getElementById("fx4-tick")) refresh(true); });
  window.addEventListener("offline", () => { lastErr = "net"; render(); });

  window.FX4 = { refresh, render, _state: () => ({ price, fx, lastErr }) };
})();
