// المسافة الحقيقية + اختيار المدينة يدويًا. بيشتغل في أي دولة — من غير أي حاجة مربوطة بمصر.
// الموقع بيتقرا من localStorage (fixer_loc) بس، ومش بيتبعت لأي مكان.
(function () {
  const lang = () => (localStorage.getItem("fixer_lang") || "ar");
  const t = (ar, en) => (lang() === "ar" ? ar : en);
  const escH = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // [اسم عربي, English, دولة عربي, Country, lat, lon]
  const CITIES = [
    ["السويس", "Suez", "مصر", "Egypt", 29.9668, 32.5498], ["القاهرة", "Cairo", "مصر", "Egypt", 30.0444, 31.2357],
    ["الجيزة", "Giza", "مصر", "Egypt", 30.0131, 31.2089], ["الإسكندرية", "Alexandria", "مصر", "Egypt", 31.2001, 29.9187],
    ["بورسعيد", "Port Said", "مصر", "Egypt", 31.2653, 32.3019], ["الإسماعيلية", "Ismailia", "مصر", "Egypt", 30.5965, 32.2715],
    ["المنصورة", "Mansoura", "مصر", "Egypt", 31.0409, 31.3785], ["طنطا", "Tanta", "مصر", "Egypt", 30.7865, 31.0004],
    ["الغردقة", "Hurghada", "مصر", "Egypt", 27.2579, 33.8116], ["شرم الشيخ", "Sharm El-Sheikh", "مصر", "Egypt", 27.9158, 34.33],
    ["الأقصر", "Luxor", "مصر", "Egypt", 25.6872, 32.6396], ["أسوان", "Aswan", "مصر", "Egypt", 24.0889, 32.8998],
    ["أسيوط", "Assiut", "مصر", "Egypt", 27.1809, 31.1837], ["الفيوم", "Fayoum", "مصر", "Egypt", 29.3084, 30.8428],
    ["الرياض", "Riyadh", "السعودية", "Saudi Arabia", 24.7136, 46.6753], ["جدة", "Jeddah", "السعودية", "Saudi Arabia", 21.4858, 39.1925],
    ["مكة المكرمة", "Makkah", "السعودية", "Saudi Arabia", 21.3891, 39.8579], ["الدمام", "Dammam", "السعودية", "Saudi Arabia", 26.4207, 50.0888],
    ["دبي", "Dubai", "الإمارات", "UAE", 25.2048, 55.2708], ["أبوظبي", "Abu Dhabi", "الإمارات", "UAE", 24.4539, 54.3773],
    ["الدوحة", "Doha", "قطر", "Qatar", 25.2854, 51.531], ["مدينة الكويت", "Kuwait City", "الكويت", "Kuwait", 29.3759, 47.9774],
    ["المنامة", "Manama", "البحرين", "Bahrain", 26.2285, 50.586], ["مسقط", "Muscat", "عُمان", "Oman", 23.588, 58.3829],
    ["عمّان", "Amman", "الأردن", "Jordan", 31.9454, 35.9284], ["بيروت", "Beirut", "لبنان", "Lebanon", 33.8938, 35.5018],
    ["بغداد", "Baghdad", "العراق", "Iraq", 33.3152, 44.3661], ["طرابلس", "Tripoli", "ليبيا", "Libya", 32.8872, 13.1913],
    ["تونس", "Tunis", "تونس", "Tunisia", 36.8065, 10.1815], ["الجزائر", "Algiers", "الجزائر", "Algeria", 36.7538, 3.0588],
    ["الدار البيضاء", "Casablanca", "المغرب", "Morocco", 33.5731, -7.5898], ["الخرطوم", "Khartoum", "السودان", "Sudan", 15.5007, 32.5599],
    ["إسطنبول", "Istanbul", "تركيا", "Turkey", 41.0082, 28.9784], ["لندن", "London", "المملكة المتحدة", "United Kingdom", 51.5072, -0.1276],
    ["باريس", "Paris", "فرنسا", "France", 48.8566, 2.3522], ["برلين", "Berlin", "ألمانيا", "Germany", 52.52, 13.405],
    ["مدريد", "Madrid", "إسبانيا", "Spain", 40.4168, -3.7038], ["نيويورك", "New York", "الولايات المتحدة", "USA", 40.7128, -74.006],
    ["لوس أنجلوس", "Los Angeles", "الولايات المتحدة", "USA", 34.0522, -118.2437], ["تورنتو", "Toronto", "كندا", "Canada", 43.6532, -79.3832],
    ["لاغوس", "Lagos", "نيجيريا", "Nigeria", 6.5244, 3.3792], ["نيروبي", "Nairobi", "كينيا", "Kenya", -1.2921, 36.8219],
    ["جوهانسبرغ", "Johannesburg", "جنوب أفريقيا", "South Africa", -26.2041, 28.0473], ["كراتشي", "Karachi", "باكستان", "Pakistan", 24.8607, 67.0011],
    ["دلهي", "Delhi", "الهند", "India", 28.6139, 77.209], ["جاكرتا", "Jakarta", "إندونيسيا", "Indonesia", -6.2088, 106.8456],
    ["مانيلا", "Manila", "الفلبين", "Philippines", 14.5995, 120.9842], ["كوالالمبور", "Kuala Lumpur", "ماليزيا", "Malaysia", 3.139, 101.6869],
    ["ساو باولو", "Sao Paulo", "البرازيل", "Brazil", -23.5505, -46.6333],
  ];

  const RADII = [5, 15, 30, 50];

  function haversine(lat1, lon1, lat2, lon2) {
    const R = 6371, rad = Math.PI / 180;
    const dLat = (lat2 - lat1) * rad, dLon = (lon2 - lon1) * rad;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
  }

  const num = v => typeof v === "number" && isFinite(v);

  function userLoc() {
    try {
      const j = JSON.parse(localStorage.getItem("fixer_loc") || "null");
      if (j && num(j.lat) && num(j.lon)) return j;
    } catch (_) { /* ignore */ }
    return null;
  }

  function radius() {
    const r = parseInt(localStorage.getItem("fixer_radius") || "15", 10);
    return RADII.includes(r) ? r : 15;
  }
  function widenRadius() {
    const i = RADII.indexOf(radius());
    const next = RADII[Math.min(RADII.length - 1, i + 1)];
    try { localStorage.setItem("fixer_radius", String(next)); } catch (_) {}
    return next;
  }
  function canWiden() { return radius() < RADII[RADII.length - 1]; }

  // إحداثيات تجريبية بس للفنيين التجريبيين (pi_demo_prov*) حوالين موقع العميل — عرض فقط، مش بيانات حقيقية
  const DEMO_KM = [1.3, 3.8, 8.5, 13, 24];
  const DEMO_BEARING = [20, 140, 255, 330, 80];
  function demoCoords(uid, center) {
    const m = /^pi_demo_prov(\d+)$/.exec(String(uid || ""));
    if (!m || !center) return null;
    const i = (parseInt(m[1], 10) - 1) % DEMO_KM.length;
    const km = DEMO_KM[i], b = DEMO_BEARING[i] * Math.PI / 180;
    const dLat = (km * Math.cos(b)) / 111.32;
    const dLon = (km * Math.sin(b)) / (111.32 * Math.max(0.2, Math.cos(center.lat * Math.PI / 180)));
    return { lat: Math.round((center.lat + dLat) * 1e4) / 1e4, lon: Math.round((center.lon + dLon) * 1e4) / 1e4 };
  }

  function provCoords(p, center) {
    if (!p) return null;
    if (num(p.latitude) && num(p.longitude)) return { lat: p.latitude, lon: p.longitude };
    return demoCoords(p.uid, center);
  }

  // يرجّع { list, hasLoc, hidden } — list: نفس عناصر الفنيين + _km (أو null)
  // onlyAvailable: لو true بس المتاحين. الفنيين اللي من غير إحداثيات في آخر القائمة وبدون مسافة.
  function rank(providers, opts) {
    const o = opts || {};
    const me = userLoc();
    const base = o.onlyAvailable ? providers.filter(p => p.isOnline) : providers.slice();
    if (!me) return { list: base.map(p => Object.assign({}, p, { _km: null })), hasLoc: false, hidden: 0 };
    const R = radius();
    const withKm = [], noCoords = [];
    let hidden = 0;
    base.forEach(p => {
      const c = provCoords(p, me);
      if (!c) { noCoords.push(Object.assign({}, p, { _km: null })); return; }
      const km = haversine(me.lat, me.lon, c.lat, c.lon);
      if (km <= R) withKm.push(Object.assign({}, p, { _km: Math.round(km * 10) / 10 })); else hidden++;
    });
    withKm.sort((a, b) => a._km - b._km);
    return { list: withKm.concat(noCoords), hasLoc: true, hidden };
  }

  function fmtKm(km) { return (km < 10 ? km.toFixed(1) : String(Math.round(km))) + " " + t("كم", "km"); }

  // ---------- اختيار المدينة يدويًا ----------
  function ensureCss() {
    if (document.getElementById("geo-css")) return;
    const st = document.createElement("style");
    st.id = "geo-css";
    st.textContent = `
      .geo-pick { position: fixed; inset: 0; z-index: 10000; background: rgba(0,32,72,.55); display: flex; align-items: flex-end; justify-content: center; }
      .geo-sheet { background: #fff; width: 100%; max-width: 480px; max-height: 82vh; border-radius: 24px 24px 0 0; padding: 18px 16px 12px; display: flex; flex-direction: column; color: #002048; }
      .geo-sheet h3 { margin: 0 0 4px; font-size: 18px; } .geo-sheet p { margin: 0 0 10px; font-size: 13px; color: #6b7a90; }
      .geo-sheet input { border: 1.5px solid #D5E0F0; border-radius: 12px; padding: 11px 12px; font-family: inherit; font-size: 15px; margin-bottom: 8px; }
      .geo-list { overflow: auto; flex: 1; }
      .geo-city { display: flex; justify-content: space-between; gap: 8px; width: 100%; text-align: start; background: none; border: none; border-bottom: 1px solid #EEF3FB; padding: 12px 4px; font-family: inherit; font-size: 15px; color: #002048; cursor: pointer; }
      .geo-city small { color: #8A97AB; }
      .geo-close { align-self: center; margin-top: 8px; background: none; border: none; color: #6b7a90; font-family: inherit; font-weight: 700; padding: 10px; cursor: pointer; }
      .geo-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; font-size: 12.5px; color: #6b7a90; margin: 4px 0 10px; }
      .geo-bar b { color: #002048; }
      .geo-chip { border: 1.5px solid #D5E0F0; background: #fff; color: #002048; border-radius: 999px; padding: 4px 10px; font-family: inherit; font-weight: 700; font-size: 12px; cursor: pointer; }
      .geo-chip.on { background: #002048; color: #fff; border-color: #002048; }
    `;
    document.head.appendChild(st);
  }

  function pickCity(onDone, opts) {
    const noStore = !!(opts && opts.noStore);
    ensureCss();
    const d = document.createElement("div");
    d.className = "geo-pick";
    d.innerHTML = `<div class="geo-sheet" role="dialog">
      <h3>${t("اختار مدينتك", "Choose your city")}</h3>
      <p>${t("هنستخدمها لحساب المسافة لأقرب فني. بتتحفظ على جهازك بس.", "We use it to calculate the distance to the nearest technician. It is saved on your device only.")}</p>
      <input id="geo-q" type="search" placeholder="${t("ابحث باسم المدينة أو الدولة", "Search city or country")}" autocomplete="off">
      <div class="geo-list" id="geo-list"></div>
      <button class="geo-close" id="geo-x" type="button">${t("إلغاء", "Cancel")}</button></div>`;
    document.body.appendChild(d);
    const listEl = d.querySelector("#geo-list");
    const norm = s => String(s).toLowerCase();
    const draw = q => {
      const n = norm(q || "");
      const rows = CITIES.map((c, i) => ({ c, i })).filter(({ c }) => !n || norm(c.slice(0, 4).join(" ")).includes(n));
      listEl.innerHTML = rows.length ? rows.map(({ c, i }) =>
        `<button class="geo-city" type="button" data-i="${i}"><span>${escH(lang() === "ar" ? c[0] : c[1])}</span><small>${escH(lang() === "ar" ? c[2] : c[3])}</small></button>`).join("")
        : `<p style="padding:14px 4px">${t("مش لاقي المدينة. جرّب اسم تاني أو سمح بمشاركة الموقع.", "City not found. Try another name or allow location sharing.")}</p>`;
    };
    draw("");
    d.querySelector("#geo-q").oninput = e => draw(e.target.value);
    const close = () => d.remove();
    d.querySelector("#geo-x").onclick = () => { close(); };
    d.onclick = e => { if (e.target === d) close(); };
    listEl.onclick = e => {
      const b = e.target.closest(".geo-city");
      if (!b) return;
      const c = CITIES[+b.dataset.i];
      if (!noStore) try {
        localStorage.setItem("fixer_loc", JSON.stringify({ lat: c[4], lon: c[5], at: Date.now(), source: "manual", city: c[1], cityAr: c[0] }));
        localStorage.setItem("fixer_loc_state", "manual");
      } catch (_) {}
      close();
      if (onDone) onDone(c);
    };
  }

  function locLabel() {
    const me = userLoc();
    if (!me) return t("موقعك غير محدد", "Location not set");
    if (me.source === "manual") return lang() === "ar" ? (me.cityAr || me.city) : me.city;
    return t("موقعك الحالي", "Your current location");
  }

  // شريط صغير: الموقع + تغيير + النطاق. refresh = دالة تعيد رسم القايمة
  function bar(refresh) {
    ensureCss();
    const el = document.createElement("div");
    el.className = "geo-bar";
    const R = radius();
    el.innerHTML = `<span>📍 <b>${escH(locLabel())}</b> · <button class="geo-chip" data-act="city" type="button">${t("غيّر المدينة", "Change city")}</button></span>
      <span>${RADII.map(r => `<button class="geo-chip${r === R ? " on" : ""}" data-r="${r}" type="button">${r} ${t("كم", "km")}</button>`).join(" ")}</span>`;
    el.onclick = e => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.act === "city") { pickCity(() => refresh && refresh()); return; }
      if (b.dataset.r) { try { localStorage.setItem("fixer_radius", b.dataset.r); } catch (_) {} refresh && refresh(); }
    };
    return el;
  }


  // ---------- كارت "موقع خدمتي" في لوحة الفني ----------
  const round2 = x => Math.round(Number(x) * 100) / 100;
  // صياغة سطر الموقع المحفوظ (سهلة التغيير): الجملة العربية بالمسافة + سطر ثانوي للإحداثيات
  const APPROX_AR = "حوالي ١ كم حول موقعك";
  const APPROX_EN = "about 1 km around your location";
  const CONSENT_AR = "موقع خدمتك (تقريبي لحوالي 1 كم، مش عنوانك بالظبط) هيظهر للعملاء علشان نرشحك لأقرب طلباتهم. تقدر تغيره أو تمسحه في أي وقت من هنا. موقعك الدقيق مش بيتحفظ.";
  const CONSENT_EN = "Your service area (approximate, about 1 km, not your exact address) will be visible to customers so we can match you with nearby requests. You can change or remove it any time here. Your exact location is never saved.";

  async function providerCard(host) {
    ensureCss();
    if (!host || typeof Store === "undefined" || typeof App === "undefined" || !App.user || !App.user.uid) return;
    const uid = App.user.uid;
    const say = (ar, en, kind) => { if (typeof toast === "function") toast(t(ar, en), kind || "ok"); };
    let saved = null, loadErr = false;
    try { saved = await Store.getProviderLocation(uid); } catch (_) { loadErr = true; }
    const draw = () => {
      const st = saved
        ? `${escH(saved.city || t("موقع محدد", "Location set"))} · ${t(APPROX_AR, APPROX_EN)}<div style="font-size:11.5px;margin-top:3px;opacity:.8">${t("الإحداثيات", "Coordinates")}: <bdi dir="ltr">${saved.lat.toFixed(2)}, ${saved.lon.toFixed(2)}</bdi></div>`
        : (loadErr ? t("مش قادر أقرا الحالة دلوقتي", "Could not read the current status") : t("غير محدد، العملاء مش هيشوفوك على الخريطة", "Not set, customers cannot find you by location"));
      host.innerHTML = `<div class="card" style="padding:14px;margin-bottom:12px">
        <div style="font-weight:800;margin-bottom:4px">📍 ${t("موقع خدمتي", "My service location")}</div>
        <div style="font-size:13px;color:#6b7a90;margin-bottom:10px">${st}</div>
        <div class="geo-bar" style="margin:0">
          <button class="geo-chip" data-a="gps" type="button">${t("استخدم موقعي الحالي", "Use my current location")}</button>
          <button class="geo-chip" data-a="city" type="button">${t("اختار مدينتي", "Choose my city")}</button>
          ${saved ? `<button class="geo-chip" data-a="del" type="button">${t("إزالة موقعي", "Remove my location")}</button>` : ""}
        </div></div>`;
      host.onclick = e => {
        const b = e.target.closest("button[data-a]"); if (!b) return;
        if (b.dataset.a === "city") Geo.pickCity(c => confirmView({ lat: c[4], lon: c[5], city: lang() === "ar" ? c[0] : c[1] }), { noStore: true });
        else if (b.dataset.a === "gps") {
          if (!navigator.geolocation) { say("الجهاز ما بيدعمش تحديد الموقع، اختار مدينتك", "Location is not supported, choose your city", "err"); return; }
          navigator.geolocation.getCurrentPosition(
            p => confirmView({ lat: round2(p.coords.latitude), lon: round2(p.coords.longitude), city: "", acc: Math.round(p.coords.accuracy || 0) }),
            () => say("ما قدرناش نحدد موقعك، اختار مدينتك", "Could not get your location, choose your city", "err"),
            { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
        } else if (b.dataset.a === "del") doDelete();
      };
    };
    const confirmView = pend => {
      const p = { lat: round2(pend.lat), lon: round2(pend.lon), city: pend.city };
      const acc = pend.acc > 0 ? pend.acc : 0;
      const accFmt = acc >= 1000 ? (acc / 1000).toFixed(1) + " " + t("كم", "km") : acc + " " + t("متر", "m");
      const accHtml = acc ? `<div style="font-size:12.5px;margin-bottom:8px;color:${acc > 5000 ? "#B3261E" : "#5A6B85"}">${t("دقة الموقع", "Accuracy")}: ± ${accFmt}${acc > 5000 ? `<br>⚠️ ${t("الموقع تقريبي جدًا وممكن يكون بعيد عنك. الأفضل تختار مدينتك.", "This location is very coarse and may be far from you. Better choose your city.")}` : ""}</div>` : "";
      host.innerHTML = `<div class="card" style="padding:14px;margin-bottom:12px">
        <div style="font-weight:800;margin-bottom:6px">📍 ${t("تأكيد موقع الخدمة", "Confirm service location")}</div>
        <div style="font-size:13px;margin-bottom:8px">${escH(p.city || t("موقعك الحالي", "Your current location"))} · ${p.lat.toFixed(2)}, ${p.lon.toFixed(2)} (${t("مقرّب لحوالي 1 كم", "rounded to about 1 km")})</div>
        ${accHtml}
        <p style="font-size:13px;color:#42536b;line-height:1.7;margin:0 0 10px">${t(CONSENT_AR, CONSENT_EN)}</p>
        <label style="display:flex;gap:8px;align-items:flex-start;font-size:13px;margin-bottom:12px"><input type="checkbox" id="ploc-ok" style="margin-top:3px"> <span>${t("أوافق على إظهار موقع خدمتي التقريبي للعملاء", "I agree to show my approximate service area to customers")}</span></label>
        <div style="display:flex;gap:8px"><button class="btn btn-gold btn-sm" id="ploc-save" type="button" disabled style="opacity:.5">${t("حفظ", "Save")}</button><button class="btn btn-ghost btn-sm" id="ploc-cancel" type="button">${t("إلغاء", "Cancel")}</button>${acc > 5000 ? `<button class="btn btn-ghost btn-sm" id="ploc-city" type="button">${t("اختار مدينتي", "Choose my city")}</button>` : ""}</div></div>`;
      const ok = host.querySelector("#ploc-ok"), sv = host.querySelector("#ploc-save");
      ok.onchange = () => { sv.disabled = !ok.checked; sv.style.opacity = ok.checked ? "1" : ".5"; };
      host.querySelector("#ploc-cancel").onclick = draw;
      const cb = host.querySelector("#ploc-city");
      if (cb) cb.onclick = () => Geo.pickCity(c => confirmView({ lat: c[4], lon: c[5], city: lang() === "ar" ? c[0] : c[1] }), { noStore: true });
      sv.onclick = async () => {
        if (!ok.checked) return;
        sv.disabled = true;
        try {
          saved = await Store.saveProviderLocation(uid, p, App.user.username);
          say("اتحفظ موقع خدمتك ✅", "Service location saved ✅");
        } catch (_) { say("ما اتحفظش. جرّب تاني بعدين.", "Not saved. Please try again later.", "err"); }
        draw();
      };
    };
    const doDelete = async () => {
      try { await Store.clearProviderLocation(uid); saved = null; say("اتمسح موقع خدمتك", "Service location removed"); }
      catch (_) { say("ما اتمسحش. جرّب تاني بعدين.", "Not removed. Please try again later.", "err"); }
      draw();
    };
    draw();
  }

  window.Geo = { providerCard, round2, haversine, userLoc, radius, widenRadius, canWiden, rank, fmtKm, pickCity, bar, demoCoords, provCoords, locLabel, CITIES };
})();
