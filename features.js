// مرحلة 4 (دفعة 1): شاشات لوحة التصميم الجديدة — طبقة إضافية بدون تعديل app.js
// استغاثة عاجلة + أقرب الفنيين + المكافآت + شات مع خريطة (بيانات تجريبية محلية)
(function () {
  const t = (ar, en) => ((localStorage.getItem("fixer_lang") || "ar") === "ar" ? ar : en);
  const escH = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- استغاثة عاجلة ----------
  function urgentBanner() {
    const d = document.createElement("div");
    d.className = "fx fx-urgent";
    d.innerHTML = `<div class="fx-urgent-title">🚨 ${t("استغاثة عاجلة", "Urgent help")}</div>
      <div class="fx-urgent-sub">${t("اطلب مساعدة فورية في الحالات الطارئة", "Request immediate help in emergencies")}</div>`;
    d.onclick = openUrgentModal;
    return d;
  }

  // ---------- كارت اقتراح خدمة (جنب بانر الاستغاثة في الرئيسية) ----------
  function suggestMini() {
    const b = document.createElement("button");
    b.className = "fx fx-suggest-mini";
    b.type = "button";
    b.innerHTML = `<span class="fx-suggest-plus">+</span><b>${t("اقترح خدمة", "Suggest")}</b><span class="fx-suggest-sub">${t("مش لاقيها؟ قولنا", "Missing one? Tell us")}</span>`;
    b.onclick = () => { if (typeof window.FixerOpenSuggest === "function") window.FixerOpenSuggest(); };
    return b;
  }

  function openUrgentModal() {
    const opts = `<option value="" selected disabled>${t("اختر الخدمة", "Choose the service")}</option>` + SERVICE_CATALOG.filter(s => s.isLive)
      .map(s => `<option value="${s.key}">${s.icon} ${t(s.ar, s.en)}</option>`).join("");
    openModal(`
      <h3>🚨 ${t("استغاثة عاجلة", "Urgent help")}</h3>
      <div class="field"><label>${t("الخدمة المطلوبة", "Needed service")}</label><select id="fx-u-svc">${opts}</select></div>
      <div class="field"><label>${t("العنوان بالتفصيل", "Full address")}</label><input id="fx-u-address" placeholder="${t("الشارع، العمارة، الدور…", "Street, building, floor…")}" value="${escH(App.user.address || "")}"></div>
      <div class="field"><label>${t("رقم تليفون للتواصل", "Contact phone")}</label><input id="fx-u-phone" placeholder="01xxxxxxxxx" value="${escH(App.user.phone || "")}"></div>
      <div class="field"><label>${t("وصف سريع (اختياري)", "Quick description (optional)")}</label><textarea id="fx-u-notes" placeholder="${t("اشرح الطارئ باختصار…", "Briefly describe the emergency…")}"></textarea></div>
      <div class="modal-actions">
        <button class="btn btn-gold" id="fx-u-go">🚨 ${t("إرسال الاستغاثة", "Send urgent request")}</button>
        <button class="btn btn-danger" id="fx-u-cancel">${t("إلغاء", "Cancel")}</button>
      </div>`);
    document.getElementById("fx-u-cancel").onclick = closeModal;
    document.getElementById("fx-u-go").onclick = async () => {
      const key = document.getElementById("fx-u-svc").value;
      const address = document.getElementById("fx-u-address").value.trim();
      const phone = document.getElementById("fx-u-phone").value.trim();
      if (!address || !phone) { toast(t("اكتب العنوان ورقم التليفون", "Enter the address and phone number"), "err"); return; }
      if (!key) { toast(t("اختر الخدمة الأول", "Choose the service first"), "err"); return; }
      const svc = serviceByKey(key);
      const providers = await Store.listProviders(key);
      const p = providers.find(x => x.isOnline) || providers[0];
      if (!p) { toast(t("مفيش فنيين متاحين دلوقتي — جرب بعد شوية", "No technicians available right now — try again soon"), "err"); return; }
      Object.assign(App.user, { address, phone, fullName: App.user.fullName || App.user.username });
      await Store.saveClientProfile(App.user.uid, App.user);
      const notes = "🚨 " + t("استغاثة عاجلة", "URGENT") + (document.getElementById("fx-u-notes").value.trim() ? " — " + document.getElementById("fx-u-notes").value.trim() : "");
      const orderId = await Store.createOrder({
        client: { ...App.user },
        providerId: p.uid,
        providerName: p.fullName || p.companyName || "",
        specialtyKey: svc.key,
        notes,
      });
      closeModal();
      if (orderId) {
        toast(t("اتبعتت الاستغاثة لأقرب فني متاح 🚨", "Urgent request sent to the nearest available technician 🚨"), "ok");
        App.go("orderDetails", orderId);
      }
    };
  }

  // ---------- أقرب الفنيين ----------
  async function nearbySection() {
    const wrap = document.createElement("div");
    wrap.className = "fx";
    wrap.innerHTML = `<div class="section-title">📍 ${t("منقذ قريب — أقرب الفنيين إليك", "Nearest rescuers to you")}</div><div id="fx-geo-bar"></div><div class="fx-nearby" id="fx-nearby"><div class="empty-state">${t("جارٍ التحميل…", "Loading…")}</div></div>`;
    const box = wrap.querySelector("#fx-nearby");
    const barHost = wrap.querySelector("#fx-geo-bar");
    let providers = null;
    const draw = async () => {
      if (!providers) providers = await Store.listProviders();
      barHost.innerHTML = "";
      barHost.appendChild(Geo.bar(draw));
      if (!Geo.userLoc()) {
        box.innerHTML = `<div class="empty-state">${t("حدّد مدينتك أو شارك موقعك عشان نعرض أقرب الفنيين ليك.", "Set your city or share your location to see the nearest technicians.")}<br><button class="btn btn-gold btn-sm" id="fx-geo-set" type="button" style="margin-top:10px">${t("اختار مدينتك", "Choose your city")}</button></div>`;
        box.querySelector("#fx-geo-set").onclick = () => Geo.pickCity(draw);
        return;
      }
      const r = Geo.rank(providers, { onlyAvailable: true });
      const sorted = r.list.slice(0, 6);
      if (!sorted.length) {
        const more = Geo.canWiden() && r.hidden > 0
          ? `<br><button class="btn btn-gold btn-sm" id="fx-geo-wide" type="button" style="margin-top:10px">${t("وسّع النطاق", "Widen the range")}</button>` : "";
        box.innerHTML = `<div class="empty-state">${t("مفيش فنيين قريبين حاليا", "No nearby technicians right now")}${more}</div>`;
        const w = box.querySelector("#fx-geo-wide");
        if (w) w.onclick = () => { Geo.widenRadius(); draw(); };
        return;
      }
      box.innerHTML = sorted.map((p, i) => {
        const svc = serviceByKey((p.specialties || [])[0]);
        // المسافة جاية من Geo.rank في p._km — كانت متغير مفقود (dist) وبتكسر رسم القسم كله
        const dist = (p._km != null && typeof Geo.fmtKm === "function") ? Geo.fmtKm(p._km) + " · " : "";
        const rateTxt = Number(p.ratingCount) > 0 && p.ratingAvg != null
          ? `⭐ ${p.ratingAvg} (${p.ratingCount})`
          : `⭐ ${t("من غير تقييم", "No ratings yet")}`;
        return `<div class="card fx-near-card" data-i="${i}">
        <div class="fx-ava"><span>${p.accountType === "company" ? "🏢" : "👷"}</span></div>
        <div class="info">
          <div class="name">${escH(p.fullName || p.companyName || t("فني", "Technician"))}</div>
          <div class="meta">${rateTxt} · ${svc ? t(svc.ar, svc.en) : ""}</div>
          <div class="meta">${dist}${p.isOnline ? t("متاح", "Available") : t("مش متاح", "Unavailable")}</div>
        </div>
        <button class="btn btn-gold btn-sm">${t("احجز", "Book")}</button>
      </div>`;
      }).join("");
      box.querySelectorAll(".fx-near-card").forEach(c => c.onclick = () => {
        const p = sorted[+c.dataset.i];
        const svc = p && serviceByKey((p.specialties || [])[0]);
        if (p && svc) App.openOrderModal(p, svc);
      });
    };
    await draw();
    return wrap;
  }

  // ---------- المكافآت ----------
  // الرصيد بيتحسب من أحداث كسب موثقة في طلبات العميل نفسها، قراءة بس:
  // طلب مكتمل ومدفوع = +٢٠، وتقييم ٥ نجوم على طلب = +١٥. مفيش قيمة افتراضية ومفيش كتابة في المتصفح،
  // فأي حساب من غير أحداث بيبدأ من صفر. نقاط الدعوة = صفر لحد ما يبقى فيه إحالة موثقة (مفيش بيانات إحالة).
  const PTS_PER_COMPLETED = 20;
  const PTS_PER_FIVE_STAR = 15;

  function pointsBreakdown(orders) {
    let completed = 0, fiveStar = 0;
    (orders || []).forEach(o => {
      if (!o) return;
      if (o.statusKey === "statusCompleted" && o.isPaid) completed++;
      if (o.rating && Number(o.rating.stars) === 5) fiveStar++;
    });
    return { completed, fiveStar, invites: 0, total: completed * PTS_PER_COMPLETED + fiveStar * PTS_PER_FIVE_STAR };
  }

  async function viewRewards() {
    // الرصيد من الجانبين: كعميل (طلباتي) وكفني (الطلبات المسندة ليّ). قراءة بس، بدون أي كتابة.
    let clientOrders = [], providerOrders = [];
    try { clientOrders = await Store.myOrders(App.user && App.user.uid); } catch (_) { clientOrders = []; }
    try { providerOrders = await Store.providerOrders(App.user && App.user.uid); } catch (_) { providerOrders = []; }
    const asClient = pointsBreakdown(clientOrders);
    const asProvider = pointsBreakdown(providerOrders);
    const pts = asClient.total + asProvider.total;
    const rows = [
      ["🛠️", t("أكمل طلب", "Complete an order"), "+" + PTS_PER_COMPLETED + " " + t("نقطة", "pts")],
      ["⭐", t("قيّم 5 نجوم", "Rate 5 stars"), "+" + PTS_PER_FIVE_STAR + " " + t("نقطة", "pts")],
      ["👥", t("دعوة صديق", "Invite a friend"), "+25 " + t("نقطة", "pts")],
    ];
    document.getElementById("screen").innerHTML = `
      <button class="back-link" id="fx-back">${t("→ رجوع", "← Back")}</button>
      <div class="section-title">🎁 ${t("المكافآت", "Rewards")}</div>
      <div class="fx-points-card">
        <div class="fx-points-label">${t("نقاطي", "My points")}</div>
        <div class="fx-points-num">${pts} <span>${t("نقطة", "pts")}</span></div>
        <button class="btn btn-gold" id="fx-redeem">${t("استبدل الآن", "Redeem now")}</button>
      </div>
      <div class="section-title">${t("اشتغل واكسب نقط", "Earn more points")}</div>
      <div class="list">
        ${rows.map(r => `<div class="card order-head"><div class="order-title">${r[0]} ${r[1]}</div><span class="order-price">${r[2]}</span></div>`).join("")}
      </div>
      <div class="empty-state" style="padding-top:14px">${t(
        "كعميل: " + asClient.completed + " طلب مكتمل ومدفوع × ٢٠، و" + asClient.fiveStar + " تقييم ٥ نجوم × ١٥ = " + asClient.total + " نقطة.",
        "As a client: " + asClient.completed + " completed and paid × 20, and " + asClient.fiveStar + " five-star ratings × 15 = " + asClient.total + " pts.")}</div>
      <div class="empty-state" style="padding-top:4px">${t(
        "كفني: " + asProvider.completed + " طلب مكتمل ومدفوع × ٢٠، و" + asProvider.fiveStar + " تقييم ٥ نجوم استقبلته × ١٥ = " + asProvider.total + " نقطة.",
        "As a technician: " + asProvider.completed + " completed and paid × 20, and " + asProvider.fiveStar + " five-star ratings received × 15 = " + asProvider.total + " pts.")}</div>
      <div class="empty-state" style="padding-top:4px">${t(
        "الدعوات مش بتتحسب لحد ما يبقى فيه إحالة موثقة.",
        "Invites are not counted until there is a verified referral.")}</div>
      <div class="empty-state" style="padding-top:6px">${t("تقدر تستبدل النقاط بخصومات قريبًا", "You'll be able to redeem points for discounts soon")}</div>`;
    document.getElementById("fx-back").onclick = () => App.go("profile");
    document.getElementById("fx-redeem").onclick = () => toast(t("الاستبدال هيتفعل قريبًا 🎁", "Redemption is coming soon 🎁"), "ok");
  }

  // ---------- شات مع الفني + خريطة ----------
  function chatKey(id) { return "fixer_chat_" + id; }
  function loadChat(id) {
    try { return JSON.parse(localStorage.getItem(chatKey(id)) || "null") || [
      { me: false, text: t("مرحبًا! أنا في طريقي إليك 👋", "Hi! I'm on my way to you 👋"), ts: Date.now() - 60000 },
      { me: false, text: t("هوصل خلال 8 دقايق تقريبًا", "I'll arrive in about 8 minutes"), ts: Date.now() - 30000 },
    ]; } catch { return []; }
  }

  async function viewChat(orderId) {
    const o = await Store.getOrder(orderId);
    if (!o) { toast(t("الطلب مش موجود", "Order not found"), "err"); return; }
    const msgs = loadChat(orderId);
    const render = () => {
      document.getElementById("fx-chat-box").innerHTML = msgs.map(m =>
        `<div class="fx-bubble-row ${m.me ? "me" : "them"}"><div class="fx-bubble ${m.me ? "me" : "them"}">${escH(m.text)}</div>${m.me && typeof App !== "undefined" && App.avatarHTML ? App.avatarHTML(App.user, "fx-avatar-sm") : ""}</div>`).join("");
      const box = document.getElementById("fx-chat-box");
      box.scrollTop = box.scrollHeight;
    };
    document.getElementById("screen").innerHTML = `
      <button class="back-link" id="fx-back">${t("→ رجوع للطلب", "← Back to order")}</button>
      <div class="fx-chat-head">
        ${(typeof App !== "undefined" && App.avatarHTML) ? App.avatarHTML({ fullName: o.providerName || "" }, "") : ""}
        <div><div class="order-title">${escH(o.providerName || t("الفني", "Technician"))}</div>
        <div class="meta" style="color:var(--text-2);font-size:12px"><span class="online-dot"></span>${t("متصل الآن", "Online now")}</div></div>
      </div>
      <div class="fx-map">
        <svg viewBox="0 0 300 120" width="100%" height="100%" preserveAspectRatio="none">
          <path d="M20,95 C80,20 170,110 250,35" stroke="#7B3FF2" stroke-width="4" fill="none" stroke-dasharray="8 6" stroke-linecap="round"/>
          <circle cx="20" cy="95" r="9" fill="#7B3FF2"/><circle cx="20" cy="95" r="4" fill="#fff"/>
          <circle cx="250" cy="35" r="10" fill="#FFB300"/><circle cx="250" cy="35" r="4" fill="#fff"/>
        </svg>
        <div class="fx-map-label">${t("الموقع الحالي — يصل خلال 8 دقائق تقريبًا", "Current location — arriving in about 8 minutes")} · 1.2 ${t("كم", "km")}</div>
      </div>
      <div class="fx-chat-box" id="fx-chat-box"></div>
      <div class="fx-chat-input">
        <input id="fx-msg" placeholder="${t("اكتب رسالتك…", "Type your message…")}">
        <button class="btn btn-pi btn-sm" id="fx-send">➤</button>
      </div>`;
    document.getElementById("fx-back").onclick = () => App.go("orderDetails", orderId);
    render();
    const send = () => {
      const inp = document.getElementById("fx-msg");
      const v = inp.value.trim();
      if (!v) return;
      msgs.push({ me: true, text: v, ts: Date.now() });
      localStorage.setItem(chatKey(orderId), JSON.stringify(msgs));
      inp.value = "";
      render();
      setTimeout(() => {
        msgs.push({ me: false, text: t("تمام، شكرًا لك 🙏", "Okay, thank you 🙏"), ts: Date.now() });
        localStorage.setItem(chatKey(orderId), JSON.stringify(msgs));
        render();
      }, 1400);
    };
    document.getElementById("fx-send").onclick = send;
    document.getElementById("fx-msg").addEventListener("keydown", e => { if (e.key === "Enter") send(); });
  }

  // ---------- حقن عناصر الشاشات بعد كل رسم ----------
  let busy = false;
  async function inject() {
    if (busy) return;
    busy = true;
    try {
      // الرئيسية: بانر الاستغاثة + كارت اقتراح خدمة جنبه + أقرب الفنيين
      const grid = document.querySelector("#screen .grid");
      const homeTitle = document.querySelector("#screen .section-title");
      if (grid && homeTitle && !document.querySelector(".fx-urgent")) {
        const row = document.createElement("div");
        row.className = "fx fx-urg-row";
        row.appendChild(urgentBanner());
        row.appendChild(suggestMini());
        homeTitle.parentElement.insertBefore(row, homeTitle);
        grid.after(await nearbySection());
      }
      // حسابي: زر المكافآت
      const psave = document.getElementById("p-save");
      if (psave && !document.getElementById("fx-rewards-btn")) {
        const b = document.createElement("button");
        b.id = "fx-rewards-btn";
        b.className = "btn btn-gold btn-block fx";
        b.style.marginTop = "14px";
        b.textContent = "🎁 " + t("المكافآت ونقاطي", "Rewards & my points");
        b.onclick = viewRewards;
        const scr = document.getElementById("screen");
        if (scr) scr.appendChild(b); else psave.closest(".card").after(b);
        if (window.FX2 && typeof FX2.pinBottom === "function") FX2.pinBottom();
      }
      // تفاصيل الطلب: زر الشات
      const m = location.hash.match(/^#\/orderDetails\/(.+)$/);
      const backBtn = document.getElementById("back");
      if (m && backBtn && !document.getElementById("fx-chat-btn")) {
        const b = document.createElement("button");
        b.id = "fx-chat-btn";
        b.className = "btn btn-pi fx";
        b.textContent = "💬 " + t("شات مع الفني", "Chat with technician");
        b.onclick = () => { if (window.RealChat) RealChat.open(decodeURIComponent(m[1])); };
        const actions = document.querySelector("#screen .modal-actions");
        if (actions) actions.prepend(b); else backBtn.after(b);
      }
    } finally { busy = false; }
  }

  // إعادة الحقن بعد تبديل اللغة
  document.addEventListener("click", e => {
    if (e.target && e.target.id === "lang-switch") {
      setTimeout(() => { document.querySelectorAll(".fx").forEach(x => x.remove()); inject(); }, 400);
    }
  }, true);

  let timer = null;
  new MutationObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(inject, 250);
  }).observe(document.body, { childList: true, subtree: true });
  window.addEventListener("hashchange", () => setTimeout(inject, 350));
  setInterval(() => { inject(); }, 1200);
  setTimeout(inject, 400);
})();
