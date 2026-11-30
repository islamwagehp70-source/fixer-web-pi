// المرحلة 1 (نموذج تجريبي): سجل العمليات، الشكاوى بالأولوية والمؤقت وقرار بضغطة، النقاط، العروض.
// كله بيانات وهمية محلية في الذاكرة. مفيش أي قراءة أو كتابة على Firestore من الملف ده.
(function () {
  const t = (ar, en) => ((localStorage.getItem("fixer_lang") || "ar") === "ar" ? ar : en);
  const escH = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtD = v => { try { return fmtDate(v); } catch (_) { return String(v || ""); } };
  const isDemo = () => (typeof DEMO_MODE !== "undefined" && DEMO_MODE);
  const P = window.AdminPanel, D = window.DemoAdmin, L = window.AdminLog;
  const HOUR = 36e5;
  const liveNote = body => { body.innerHTML = `<div class="adm-card"><b>${t("القسم ده تجريبي", "This section is demo only")}</b>
    <div class="adm-note">${t("بيشتغل في وضع التجربة (?demo=1) ببيانات وهمية. التفعيل على بيانات حية محتاج Backend وقواعد Firestore محدثة بموافقتك.", "It works in demo mode (?demo=1) with fake data. Going live needs a backend and updated Firestore rules, with your approval.")}</div></div>`; };

  // ---------- بيانات تجريبية ----------
  const X = {
    seeded: false,
    points: { rules: { perOrder: 10, invite: 25, enabled: true }, balances: {}, ledger: [] },
    offers: [],
    seed() {
      if (this.seeded) return; this.seeded = true;
      const now = Date.now();
      ["pi_demo_client", "pi_demo_client_2", "pi_demo_client_3", "pi_demo_client_4"].forEach((id, i) => { this.points.balances[id] = [120, 45, 0, 310][i]; });
      this.points.names = { pi_demo_client: "إسلام وجيه", pi_demo_client_2: "سارة أحمد", pi_demo_client_3: "محمود عبد الله", pi_demo_client_4: "منى سالم" };
      this.points.ledger = [
        { at: new Date(now - 26 * HOUR).toISOString(), uid: "pi_demo_client_4", delta: 50, reason: t("مكافأة دعوة صديق", "Invite reward"), by: "auto" },
        { at: new Date(now - 50 * HOUR).toISOString(), uid: "pi_demo_client", delta: 10, reason: t("طلب مكتمل", "Completed order"), by: "auto" },
      ];
      this.offers = [
        { code: "WELCOME5", kind: "percent", value: 10, expires: new Date(now + 20 * 864e5).toISOString().slice(0, 10), limit: 100, used: 37, on: true },
        { code: "RAMADAN", kind: "fixed", value: 1, expires: new Date(now + 3 * 864e5).toISOString().slice(0, 10), limit: 50, used: 49, on: true },
        { code: "OLD2025", kind: "percent", value: 20, expires: new Date(now - 10 * 864e5).toISOString().slice(0, 10), limit: 30, used: 12, on: false },
      ];
      D.complaints = [
        { id: "c1", from: "سارة أحمد", against: "شركة النيل للصيانة", topic: "تأخر عن المعاد ساعتين", status: "open", priority: "high", at: new Date(now - 6 * HOUR).toISOString() },
        { id: "c2", from: "محمود عبد الله", against: "أحمد محمود", topic: "الشغل محتاج إعادة", status: "review", priority: "med", at: new Date(now - 20 * HOUR).toISOString() },
        { id: "c3", from: "منى سالم", against: "مصطفى حسن", topic: "طلب مبلغ زيادة خارج التطبيق", status: "open", priority: "high", at: new Date(now - 1 * HOUR).toISOString() },
        { id: "c4", from: "كريم عادل", against: "منى سالم", topic: "العميلة ألغت بعد الوصول", status: "open", priority: "low", at: new Date(now - 30 * HOUR).toISOString() },
        { id: "c5", from: "إسلام وجيه", against: "محمد سيد", topic: "السعر اختلف عن المتفق عليه", status: "resolved", priority: "med", at: new Date(now - 80 * HOUR).toISOString(), decision: "warn" },
      ];
      if (!L.items.length) {
        L.items = [
          { id: 1, at: new Date(now - 5 * HOUR).toISOString(), actor: "demo-admin", action: "provider.verify", target: "أحمد محمود", detail: "", orderId: null },
          { id: 2, at: new Date(now - 30 * HOUR).toISOString(), actor: "demo-admin", action: "commission.set", target: "global", detail: "5%", orderId: null },
          { id: 3, at: new Date(now - 55 * HOUR).toISOString(), actor: "demo-admin", action: "complaint.decide", target: "c5", detail: "warn", orderId: null },
        ]; L.seq = 4;
      }
    },
  };
  const PRI = { high: ["عاجلة", "High", 4, "err"], med: ["متوسطة", "Medium", 24, "warn"], low: ["منخفضة", "Low", 72, ""] };
  const STAT = { open: ["مفتوحة", "Open", "warn"], review: ["قيد المراجعة", "In review", "gold"], resolved: ["اتحلت", "Resolved", "ok"] };
  const DEC = { refund: ["تسوية للعميل", "Settle for client"], warn: ["إنذار للفني", "Warn provider"], suspend: ["إيقاف الفني", "Suspend provider"], dismiss: ["رفض الشكوى", "Dismiss"] };
  const slaText = c => {
    const target = PRI[c.priority][2] * HOUR, left = new Date(c.at).getTime() + target - Date.now();
    const h = Math.abs(Math.round(left / HOUR));
    return left < 0 ? [t("متأخرة ", "Overdue ") + h + t(" س", "h"), "err"] : [t("باقي ", "Left ") + h + t(" س", "h"), left < 3 * HOUR ? "warn" : "ok"];
  };
  const confirmBox = (title, bodyHtml, onOk) => {
    openModal(`<h3>${title}</h3>${bodyHtml}<div class="adm-row" style="margin-top:14px;justify-content:flex-start">
      <button class="adm-btn navy" id="adm-cf-ok">${t("تأكيد", "Confirm")}</button><button class="adm-btn" id="adm-cf-no">${t("إلغاء", "Cancel")}</button></div>`);
    document.getElementById("adm-cf-no").onclick = closeModal;
    document.getElementById("adm-cf-ok").onclick = () => { if (onOk() !== false) closeModal(); };
  };

  // ---------- الشكاوى ----------
  P.secComplaints = async function (body) {
    if (!isDemo()) { liveNote(body); return; }
    X.seed();
    const f = P.cmpFilter || "all";
    const list = D.complaints.slice().sort((a, b) => (a.status === "resolved") - (b.status === "resolved") || PRI[a.priority][2] - PRI[b.priority][2]);
    const shown = list.filter(c => f === "all" || c.status === f || c.priority === f);
    const chip = (k, l) => `<button class="adm-chip ${f === k ? "active" : ""}" data-f="${k}">${l}</button>`;
    body.innerHTML = `
      <div class="adm-chips">${chip("all", t("الكل", "All"))}${chip("high", t("عاجلة", "High"))}${chip("open", t("مفتوحة", "Open"))}${chip("review", t("قيد المراجعة", "In review"))}${chip("resolved", t("اتحلت", "Resolved"))}</div>
      ${shown.map(c => { const sl = c.status === "resolved" ? null : slaText(c); return `
        <div class="adm-card">
          <div class="adm-row"><div><b>${escH(c.topic)}</b><div class="adm-muted">${escH(c.from)} · ${t("ضد", "against")} ${escH(c.against)}</div></div>
            <span class="adm-badge ${STAT[c.status][2]}">${t(STAT[c.status][0], STAT[c.status][1])}</span></div>
          <div class="adm-row" style="margin-top:8px;justify-content:flex-start;gap:6px">
            <span class="adm-badge ${PRI[c.priority][3]}">${t("أولوية: ", "Priority: ")}${t(PRI[c.priority][0], PRI[c.priority][1])}</span>
            ${sl ? `<span class="adm-badge ${sl[1]}">⏱ ${sl[0]}</span>` : `<span class="adm-badge">${t("القرار: ", "Decision: ")}${c.decision ? t(DEC[c.decision][0], DEC[c.decision][1]) : "-"}</span>`}
            <span class="adm-muted">${fmtD(c.at)}</span></div>
          ${c.status === "resolved" ? "" : `<div class="adm-row" style="margin-top:10px;justify-content:flex-start;gap:6px">
            ${c.status === "open" ? `<button class="adm-btn" data-a="review" data-id="${c.id}">${t("بدء المراجعة", "Start review")}</button>` : ""}
            ${Object.keys(DEC).map(k => `<button class="adm-btn ${k === "suspend" ? "danger" : "navy"}" data-a="${k}" data-id="${c.id}">${t(DEC[k][0], DEC[k][1])}</button>`).join("")}</div>`}
        </div>`; }).join("") || `<div class="adm-empty">${t("مفيش شكاوى", "No complaints")}</div>`}
      <div class="adm-note">${t("تجريبي: القرارات محلية ومش بتنفذ حاجة على بيانات حقيقية.", "Demo: decisions are local and do not change real data.")}</div>`;
    body.querySelectorAll(".adm-chip").forEach(c => c.onclick = () => { P.cmpFilter = c.dataset.f; P.renderSection(); });
    body.querySelectorAll("[data-a]").forEach(b => b.onclick = () => {
      const c = D.complaints.find(x => x.id === b.dataset.id), a = b.dataset.a;
      if (a === "review") { c.status = "review"; L.add("complaint.review", c.id, c.topic); toast(t("بدأت المراجعة", "Review started"), "ok"); P.renderSection(); return; }
      confirmBox(t("تأكيد القرار: ", "Confirm decision: ") + t(DEC[a][0], DEC[a][1]),
        `<div class="adm-muted" style="margin-bottom:8px">${escH(c.topic)}</div><textarea class="adm-input" id="adm-dec-note" rows="3" style="width:100%" placeholder="${t("سبب القرار (اختياري)", "Reason (optional)")}"></textarea>`,
        () => { c.status = "resolved"; c.decision = a; L.add("complaint.decide", c.id, a + (document.getElementById("adm-dec-note").value ? ": " + document.getElementById("adm-dec-note").value.slice(0, 80) : "")); toast(t("اتسجل القرار (تجريبي)", "Decision saved (demo)"), "ok"); P.renderSection(); });
    });
  };

  // ---------- النقاط ----------
  P.secPoints = async function (body) {
    if (!isDemo()) { liveNote(body); return; }
    X.seed();
    const pt = X.points, r = pt.rules;
    body.innerHTML = `
      <div class="adm-card"><b>${t("قواعد النقاط", "Points rules")}</b>
        <div class="adm-row" style="margin-top:10px;justify-content:flex-start;gap:10px">
          <label class="adm-muted">${t("نقاط لكل طلب مكتمل", "Points per completed order")}<br><input class="adm-input" id="adm-pr-order" type="number" min="0" max="500" value="${r.perOrder}" style="width:110px"></label>
          <label class="adm-muted">${t("مكافأة دعوة صديق", "Invite reward")}<br><input class="adm-input" id="adm-pr-inv" type="number" min="0" max="1000" value="${r.invite}" style="width:110px"></label>
          <label class="adm-muted">${t("تفعيل", "Enabled")}<br><button class="adm-btn ${r.enabled ? "navy" : ""}" id="adm-pr-on">${r.enabled ? t("شغال", "On") : t("مطفي", "Off")}</button></label>
        </div>
        <button class="adm-btn gold" id="adm-pr-save" style="margin-top:10px">${t("حفظ القواعد", "Save rules")}</button>
        <div class="adm-note">${t("النقاط مش فلوس ومش بتتدفع بيها. محتاجة Backend عشان تتحسب وتتأمن (حاليا النقاط محلية في التطبيق).", "Points are not money and cannot pay for orders. They need a backend to be calculated and protected (today points are local in the app).")}</div></div>
      <div class="section-title">${t("أرصدة العملاء", "Client balances")}</div>
      ${Object.keys(pt.balances).map(id => `<div class="adm-card"><div class="adm-row"><div><b>${escH(pt.names[id])}</b><div class="adm-muted">${id}</div></div>
        <div style="text-align:end"><b style="color:var(--gold);font-size:18px">${pt.balances[id]}</b> ${t("نقطة", "pts")}</div></div>
        <div class="adm-row" style="margin-top:8px;justify-content:flex-start"><button class="adm-btn navy" data-d="1" data-id="${id}">+ ${t("إضافة", "Add")}</button><button class="adm-btn danger" data-d="-1" data-id="${id}">− ${t("خصم", "Deduct")}</button></div></div>`).join("")}
      <div class="section-title">${t("آخر الحركات", "Recent ledger")}</div>
      <div class="adm-card" style="overflow-x:auto"><table class="adm-table"><tr><th>${t("العميل", "Client")}</th><th>${t("النقاط", "Points")}</th><th>${t("السبب", "Reason")}</th><th>${t("بواسطة", "By")}</th><th>${t("الوقت", "When")}</th></tr>
      ${pt.ledger.slice(0, 12).map(e => `<tr><td>${escH(pt.names[e.uid] || e.uid)}</td><td><b style="color:${e.delta > 0 ? "#1d7a3a" : "#b23b3b"}">${e.delta > 0 ? "+" : ""}${e.delta}</b></td><td>${escH(e.reason)}</td><td>${escH(e.by)}</td><td>${fmtD(e.at)}</td></tr>`).join("")}</table></div>`;
    document.getElementById("adm-pr-on").onclick = () => { r.enabled = !r.enabled; P.renderSection(); };
    document.getElementById("adm-pr-save").onclick = () => {
      const a = parseInt(document.getElementById("adm-pr-order").value, 10), b = parseInt(document.getElementById("adm-pr-inv").value, 10);
      if (!(a >= 0 && a <= 500 && b >= 0 && b <= 1000)) { toast(t("قيم غير صالحة", "Invalid values"), "err"); return; }
      r.perOrder = a; r.invite = b; L.add("points.rules", "rules", `${a}/${b}/${r.enabled ? "on" : "off"}`); toast(t("اتحفظت (تجريبي)", "Saved (demo)"), "ok");
    };
    body.querySelectorAll("[data-d]").forEach(b => b.onclick = () => {
      const id = b.dataset.id, sign = parseInt(b.dataset.d, 10);
      confirmBox((sign > 0 ? t("إضافة نقاط: ", "Add points: ") : t("خصم نقاط: ", "Deduct points: ")) + escH(pt.names[id]),
        `<input class="adm-input" id="adm-pt-n" type="number" min="1" max="1000" placeholder="${t("عدد النقاط", "Points")}" style="width:100%;margin-bottom:8px">
         <textarea class="adm-input" id="adm-pt-why" rows="2" style="width:100%" placeholder="${t("السبب (إجباري)", "Reason (required)")}"></textarea>`,
        () => {
          const n = parseInt(document.getElementById("adm-pt-n").value, 10), why = document.getElementById("adm-pt-why").value.trim();
          if (!(n >= 1 && n <= 1000)) { toast(t("اكتب عدد من 1 لـ 1000", "Enter 1 to 1000"), "err"); return false; }
          if (why.length < 3) { toast(t("اكتب السبب", "Reason is required"), "err"); return false; }
          if (sign < 0 && n > pt.balances[id]) { toast(t("الخصم أكبر من الرصيد", "More than balance"), "err"); return false; }
          pt.balances[id] += sign * n; pt.ledger.unshift({ at: new Date().toISOString(), uid: id, delta: sign * n, reason: why, by: "demo-admin" });
          L.add(sign > 0 ? "points.add" : "points.deduct", pt.names[id], n + " - " + why.slice(0, 60)); toast(t("اتسجلت (تجريبي)", "Recorded (demo)"), "ok"); P.renderSection();
        });
    });
  };

  // ---------- العروض ----------
  P.secOffers = async function (body) {
    if (!isDemo()) { liveNote(body); return; }
    X.seed();
    const today = new Date().toISOString().slice(0, 10);
    body.innerHTML = `
      <div class="adm-card"><b>${t("عرض جديد", "New offer")}</b>
        <div class="adm-row" style="margin-top:10px;justify-content:flex-start;gap:8px">
          <input class="adm-input" id="adm-of-code" placeholder="${t("الكود (A-Z و 0-9)", "Code (A-Z, 0-9)")}" maxlength="20" style="width:150px;direction:ltr">
          <select class="adm-input" id="adm-of-kind"><option value="percent">${t("نسبة %", "Percent %")}</option><option value="fixed">${t("مبلغ π", "Amount π")}</option></select>
          <input class="adm-input" id="adm-of-val" type="number" min="1" step="0.5" placeholder="${t("القيمة", "Value")}" style="width:90px">
          <input class="adm-input" id="adm-of-exp" type="date" min="${today}" style="direction:ltr">
          <input class="adm-input" id="adm-of-lim" type="number" min="1" placeholder="${t("حد الاستخدام", "Usage limit")}" style="width:120px">
        </div>
        <button class="adm-btn gold" id="adm-of-add" style="margin-top:10px">${t("إضافة العرض", "Add offer")}</button>
        <div class="adm-note">${t("النسبة من 1 لـ 50%، والمبلغ الثابت لحد 5π (سعر الخدمة الموحد). الخصم الفعلي على الطلب محتاج Backend يتحقق من الكود قبل الدفع بـ Pi. هنا تجريبي.", "Percent 1 to 50, fixed up to 5π (flat service price). Applying a discount to a real order needs a backend that checks the code before the Pi payment. Demo only here.")}</div></div>
      ${X.offers.map((o, i) => { const exp = o.expires < today, full = o.used >= o.limit; const st = !o.on ? [t("معطل", "Disabled"), ""] : exp ? [t("منتهي", "Expired"), "err"] : full ? [t("اكتمل", "Used up"), "warn"] : [t("شغال", "Active"), "ok"];
        return `<div class="adm-card"><div class="adm-row"><div><b dir="ltr">${escH(o.code)}</b>
          <div class="adm-muted">${o.kind === "percent" ? o.value + "%" : o.value + " π"} · ${t("ينتهي", "Ends")} ${escH(o.expires)}</div></div>
          <span class="adm-badge ${st[1]}">${st[0]}</span></div>
          <div class="adm-row" style="margin-top:8px"><span class="adm-muted">${t("الاستخدام", "Used")} ${o.used}/${o.limit}</span>
            <button class="adm-btn ${o.on ? "danger" : "navy"}" data-t="${i}">${o.on ? t("تعطيل", "Disable") : t("تفعيل", "Enable")}</button></div>
          <div class="adm-bar"><i style="width:${Math.min(100, Math.round(o.used / o.limit * 100))}%"></i></div></div>`; }).join("")}`;
    document.getElementById("adm-of-add").onclick = () => {
      const code = document.getElementById("adm-of-code").value.trim().toUpperCase(), kind = document.getElementById("adm-of-kind").value,
        val = parseFloat(document.getElementById("adm-of-val").value), exp = document.getElementById("adm-of-exp").value, lim = parseInt(document.getElementById("adm-of-lim").value, 10);
      const bad = m => { toast(m, "err"); };
      if (!/^[A-Z0-9]{3,20}$/.test(code)) return bad(t("الكود 3 لـ 20 حرف إنجليزي/رقم", "Code: 3-20 letters/digits"));
      if (X.offers.some(o => o.code === code)) return bad(t("الكود موجود قبل كده", "Code already exists"));
      if (!(val > 0) || (kind === "percent" && val > 50) || (kind === "fixed" && val > 5)) return bad(t("القيمة خارج الحد", "Value out of range"));
      if (!exp || exp < today) return bad(t("اختار تاريخ انتهاء قادم", "Pick a future expiry"));
      if (!(lim >= 1)) return bad(t("حد الاستخدام لازم 1 أو أكتر", "Limit must be 1 or more"));
      X.offers.unshift({ code, kind, value: val, expires: exp, limit: lim, used: 0, on: true });
      L.add("offer.create", code, (kind === "percent" ? val + "%" : val + " π")); toast(t("اتضاف (تجريبي)", "Added (demo)"), "ok"); P.renderSection();
    };
    body.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { const o = X.offers[+b.dataset.t]; o.on = !o.on; L.add("offer.toggle", o.code, o.on ? "on" : "off"); P.renderSection(); });
  };

  // ---------- سجل العمليات ----------
  P.secAudit = async function (body) {
    if (!isDemo()) { liveNote(body); return; }
    X.seed();
    const f = P.auditFilter || "all";
    const GL = { order: ["الطلبات", "Orders"], provider: ["الفنيين", "Providers"], wallet: ["المحافظ", "Wallets"], commission: ["العمولة", "Commission"], broadcast: ["البث", "Broadcast"], settings: ["الإعدادات", "Settings"], complaint: ["الشكاوى", "Complaints"], points: ["النقاط", "Points"], offer: ["العروض", "Offers"] };
    const grp = a => a.split(".")[0];
    const groups = [...new Set(L.items.map(x => grp(x.action)))];
    const shown = L.items.filter(x => f === "all" || grp(x.action) === f);
    body.innerHTML = `
      <div class="adm-chips"><button class="adm-chip ${f === "all" ? "active" : ""}" data-f="all">${t("الكل", "All")}</button>${groups.map(g => `<button class="adm-chip ${f === g ? "active" : ""}" data-f="${g}">${GL[g] ? t(GL[g][0], GL[g][1]) : g}</button>`).join("")}</div>
      <div class="adm-card" style="overflow-x:auto"><table class="adm-table"><tr><th>${t("الوقت", "When")}</th><th>${t("بواسطة", "By")}</th><th>${t("الإجراء", "Action")}</th><th>${t("على", "Target")}</th><th>${t("تفاصيل", "Details")}</th></tr>
      ${shown.map(x => `<tr><td>${fmtD(x.at)}</td><td>${escH(x.actor)}</td><td><b>${escH(L.label(x.action))}</b></td><td>${escH(x.target)}</td><td>${escH(x.detail)}</td></tr>`).join("") || `<tr><td colspan="5" class="adm-empty">${t("لا سجلات", "No entries")}</td></tr>`}</table></div>
      <div class="adm-note">${t("تجريبي: السجل في ذاكرة المتصفح وبيتمسح مع إعادة التحميل. على الحي هيتكتب من Backend موثوق عشان ما يتعدلش.", "Demo: the log lives in browser memory and clears on reload. Live, it must be written by a trusted backend so it cannot be edited.")}</div>`;
    body.querySelectorAll(".adm-chip").forEach(c => c.onclick = () => { P.auditFilter = c.dataset.f; P.renderSection(); });
  };
})();
