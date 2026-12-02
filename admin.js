// مرحلة 5أ: لوحة الإدارة الكاملة — طبقة إضافية فوق app.js (12 قسم)
// وضع العرض (?demo=1): بيانات محلية موسعة. الوضع الحقيقي: قراءة من Firestore،
// التوثيق والإيقاف شغالين على البيانات الحية (قواعد v4)، والتسوية والبث لسه متعطلين برسالة واضحة.
(function () {
  const t = (ar, en) => ((localStorage.getItem("fixer_lang") || "ar") === "ar" ? ar : en);
  const escH = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtD = v => { try { return fmtDate(v); } catch (_) { return String(v || ""); } };
  const svcOf = k => (typeof serviceByKey === "function" ? serviceByKey(k) : null);
  const svcName = k => { const s = svcOf(k); return s ? (t(s.ar, s.en)) : escH(k); };
  const stOf = k => (typeof ORDER_STATUSES !== "undefined" && ORDER_STATUSES[k]) || { ar: k, en: k, css: "st-pending" };
  const icon = (k, sz) => { const s = svcOf(k); return (s && typeof svcIconImg === "function") ? svcIconImg(s, sz || "sm") : "🛠️"; };

  const css = `
  .adm-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:2px 0 12px;flex-wrap:wrap}
  .adm-title{font-size:20px;font-weight:800;color:var(--primary)}
  [data-theme="dark"] .adm-title{color:#EAF0F8}
  .adm-mode{font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;border:1px solid var(--border)}
  .adm-mode.demo{background:#FFF6E0;color:#8a5a00;border-color:#F0D48A}
  .adm-mode.live{background:#E7F6EC;color:#1d7a3a;border-color:#B5E3C5}
  [data-theme="dark"] .adm-mode.demo{background:#3A2E08;color:#FFC53D;border-color:#5c4a12}
  [data-theme="dark"] .adm-mode.live{background:#0f2f1c;color:#7be0a3;border-color:#1d5233}
  .adm-tabs{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 10px;margin-bottom:12px;scrollbar-width:thin}
  .adm-tab{flex:0 0 auto;border:1px solid var(--border);border-bottom:3px solid var(--depth-light);background:var(--surface);
    color:var(--text);border-radius:999px;padding:8px 14px;font-size:12.5px;font-weight:700;font-family:inherit;cursor:pointer;
    box-shadow:0 3px 8px var(--shadow);transition:transform .1s}
  .adm-tab:active{transform:translateY(2px);border-bottom-width:1px}
  .adm-tab.active{background:linear-gradient(180deg,#12325E,#002048);color:#fff;border-color:#002048;border-bottom-color:#001228}
  .adm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(105px,1fr));gap:10px;margin-bottom:16px}
  .adm-stat{background:var(--surface);border:1px solid var(--border);border-bottom:3px solid var(--depth-light);border-radius:16px;
    padding:12px;text-align:center;box-shadow:0 8px 18px var(--shadow),inset 0 1px 0 rgba(255,255,255,.6)}
  [data-theme="dark"] .adm-stat{box-shadow:0 8px 18px var(--shadow)}
  .adm-stat b{display:block;font-size:20px;color:var(--primary)}
  [data-theme="dark"] .adm-stat b{color:#fff}
  .adm-stat span{font-size:11px;color:#777}
  [data-theme="dark"] .adm-stat span{color:#9db2cc}
  .adm-card{background:var(--surface);border:1px solid var(--border);border-bottom:3px solid var(--depth-light);border-radius:18px;
    padding:14px;margin-bottom:12px;box-shadow:0 10px 22px var(--shadow),inset 0 1px 0 rgba(255,255,255,.6)}
  [data-theme="dark"] .adm-card{box-shadow:0 10px 22px var(--shadow)}
  .adm-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
  .adm-muted{color:#777;font-size:12px}
  [data-theme="dark"] .adm-muted{color:#9db2cc}
  .adm-badge{display:inline-block;font-size:11px;font-weight:700;padding:3px 9px;border-radius:999px;background:#EEF3FB;color:#002048}
  [data-theme="dark"] .adm-badge{background:#1B3050;color:#cfe0f5}
  .adm-badge.ok{background:#E7F6EC;color:#1d7a3a}.adm-badge.warn{background:#FFF3D6;color:#8a5a00}
  .adm-badge.err{background:#FDE8E8;color:#b23b3b}.adm-badge.gold{background:#FFF3D6;color:#8a5a00}
  [data-theme="dark"] .adm-badge.ok{background:#0f2f1c;color:#7be0a3}[data-theme="dark"] .adm-badge.warn{background:#3A2E08;color:#FFC53D}
  [data-theme="dark"] .adm-badge.err{background:#3a1414;color:#ff9c9c}[data-theme="dark"] .adm-badge.gold{background:#3A2E08;color:#FFC53D}
  .adm-btn{border:1px solid var(--border);border-bottom:3px solid var(--depth-light);background:var(--surface);color:var(--text);
    border-radius:12px;padding:7px 12px;font-size:12px;font-weight:700;font-family:inherit;cursor:pointer;box-shadow:0 4px 10px var(--shadow)}
  .adm-btn:active{transform:translateY(2px);border-bottom-width:1px}
  .adm-btn.navy{background:linear-gradient(180deg,#12325E,#002048);color:#fff;border-color:#002048;border-bottom-color:#001228}
  .adm-btn.gold{background:linear-gradient(180deg,#F8B020,#E89800);color:#3a2800;border-color:#E89800;border-bottom-color:#B07500}
  .adm-btn.danger{background:#FDE8E8;color:#b23b3b;border-color:#f0c9c9;border-bottom-color:#dfa3a3}
  .adm-btn[disabled]{opacity:.5;cursor:not-allowed}
  .adm-input{background:var(--surface);border:1px solid var(--border);border-radius:10px;color:var(--text);padding:8px 11px;
    font-family:inherit;font-size:13px}
  .adm-input:focus{outline:2px solid var(--gold)}
  .adm-bar{height:9px;border-radius:5px;background:var(--divider);overflow:hidden;margin-top:5px}
  .adm-bar i{display:block;height:100%;background:linear-gradient(90deg,#F8B020,#E89800);border-radius:5px}
  .adm-chips{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
  .adm-chip{border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:999px;padding:5px 11px;
    font-size:11.5px;font-weight:700;cursor:pointer;font-family:inherit}
  .adm-chip.active{background:#002048;color:#fff;border-color:#002048}
  .adm-table{width:100%;border-collapse:collapse;font-size:12.5px}
  .adm-table th{text-align:start;color:#777;font-size:11px;padding:6px 4px;border-bottom:1px solid var(--border)}
  [data-theme="dark"] .adm-table th{color:#9db2cc}
  .adm-table td{padding:8px 4px;border-bottom:1px solid var(--divider);vertical-align:top}
  .adm-note{font-size:11.5px;color:#8a5a00;background:#FFF6E0;border:1px dashed #E8C56A;border-radius:10px;padding:8px 10px;margin-top:8px}
  [data-theme="dark"] .adm-note{background:#2E2508;color:#FFC53D;border-color:#5c4a12}
  .adm-empty{text-align:center;color:#777;padding:26px 10px;font-size:13px}
  [data-theme="dark"] .adm-empty{color:#9db2cc}
  `;
  const stEl = document.createElement("style"); stEl.textContent = css; document.head.appendChild(stEl);

  // ---------- بيانات العرض التجريبي الموسعة ----------
  const DemoAdmin = {
    complaints: [], settlements: {}, broadcasts: [], seeded: false,
    seed() {
      if (this.seeded || typeof Store === "undefined") return;
      this.seeded = true;
      if (!(typeof DEMO_MODE !== "undefined" && DEMO_MODE)) return;
      Store.seedDemo();
      const day = 864e5, now = Date.now();
      const clients = [
        ["pi_demo_client", "إسلام وجيه", "01002455574", "السويس، الأربعين، شارع الجلاء"],
        ["pi_demo_client_2", "سارة أحمد", "01055544433", "السويس، حي الجناين، شارع 10"],
        ["pi_demo_client_3", "محمود عبد الله", "01011122233", "السويس، فيصل، عمارة 12"],
        ["pi_demo_client_4", "منى سالم", "01099988877", "السويس، السلام 2"],
      ];
      const provs = Store._demo.providers;
      const specs = ["plumbing", "electrical", "cleaningWorkers", "hvac", "carpentry", "painting", "carWash", "pestControl"];
      const stats = ["statusCompleted", "statusCompleted", "statusCompleted", "statusInProgress", "statusPending", "statusCancelled"];
      let n = 1;
      for (let i = 0; i < 14; i++) {
        const c = clients[i % clients.length];
        const p = provs[i % provs.length];
        const spec = specs[i % specs.length];
        const statusKey = stats[i % stats.length];
        const price = (typeof priceFor === "function") ? priceFor(spec) : 5;
        const rate = 0.05;
        const paid = statusKey === "statusCompleted" && i % 4 !== 3;
        Store._demo.orders.push({
          id: "demo-seed-" + (n++),
          clientId: c[0], clientName: c[1], clientPhone: c[2], clientAddress: c[3],
          providerId: p.uid, providerName: p.fullName,
          specialtyKey: spec, notes: "",
          statusKey, price, commissionRate: rate,
          commissionAmount: Math.round(price * rate * 100) / 100,
          providerNetAmount: Math.round(price * (1 - rate) * 100) / 100,
          distanceKm: null, paymentMethod: "pi", isPaid: paid,
          piPaymentId: paid ? "pi_demo_pay_" + i : undefined,
          source: "piWeb",
          createdAt: new Date(now - (i + 1) * 2 * day).toISOString(),
        });
      }
      this.complaints = [
        { id: "c1", from: "سارة أحمد", against: "شركة النيل للصيانة", topic: "تأخر عن المعاد ساعتين", status: "open", at: new Date(now - 1 * day).toISOString() },
        { id: "c2", from: "محمود عبد الله", against: "أحمد محمود", topic: "الشغل محتاج إعادة", status: "open", at: new Date(now - 3 * day).toISOString() },
        { id: "c3", from: "كريم عادل", against: "منى سالم", topic: "العميلة ألغت بعد الوصول", status: "resolved", at: new Date(now - 6 * day).toISOString() },
        { id: "c4", from: "منى سالم", against: "مصطفى حسن", topic: "طلب مبلغ زيادة خارج التطبيق", status: "resolved", at: new Date(now - 9 * day).toISOString() },
      ];
    },
  };

  // ---------- لوحة الإدارة ----------
  const AdminPanel = {
    section: "dash",
    orderFilter: "all",
    orderQuery: "",

    TABS: [
      ["dash", "📊 " + t("الرئيسية", "Dashboard")],
      ["providers", "👷 " + t("مقدمو الخدمة", "Providers")],
      ["clients", "🧑 " + t("العملاء", "Clients")],
      ["orders", "📋 " + t("الطلبات", "Orders")],
      ["chats", "💬 " + t("المحادثات", "Chats")],
      ["wallets", "💰 " + t("المحافظ والتسويات", "Wallets")],
      ["commission", "٪ " + t("العمولة", "Commission")],
      ["complaints", "⚠️ " + t("الشكاوى", "Complaints")],
      ["services", "🛠️ " + t("الخدمات", "Services")],
      ["suggestions", "📥 " + t("خدمات مقترحة", "Suggested services")],
      ["reports", "📈 " + t("التقارير", "Reports")],
      ["notifications", "🔔 " + t("الإشعارات", "Notifications")],
      ["settings", "⚙️ " + t("الإعدادات", "Settings")],
      ["ai", "🤖 " + t("مساعد AI", "AI assistant")],
    ],

    async render() {
      const s = document.getElementById("screen");
      const ok = await Store.isAdmin(App.user && App.user.uid);
      if (!ok) { s.innerHTML = `<div class="adm-empty">${t("الصفحة دي للأدمن بس", "Admins only")}</div>`; return; }
      DemoAdmin.seed();
      const demo = (typeof DEMO_MODE !== "undefined" && DEMO_MODE) || !(typeof db === "function" && db());
      s.innerHTML = `
        <div class="adm-head">
          <div class="adm-title">${t("لوحة الإدارة", "Admin panel")}</div>
          <span class="adm-mode ${demo ? "demo" : "live"}">${demo ? t("وضع تجريبي — بيانات محلية", "Demo — local data") : t("بيانات حية من Firestore", "Live Firestore data")}</span>
        </div>
        <div class="adm-tabs">${this.TABS.map(([k, label]) =>
          `<button class="adm-tab ${k === this.section ? "active" : ""}" data-s="${k}">${label}</button>`).join("")}
        </div>
        <div id="adm-body"><div class="adm-empty">${t("جارٍ التحميل…", "Loading…")}</div></div>`;
      s.querySelectorAll(".adm-tab").forEach(b => b.onclick = () => {
        this.section = b.dataset.s;
        s.querySelectorAll(".adm-tab").forEach(x => x.classList.toggle("active", x === b));
        this.renderSection();
      });
      await this.renderSection();
    },

    async renderSection() {
      const body = document.getElementById("adm-body");
      if (!body) return;
      const fn = {
        dash: () => this.secDash(body),
        providers: () => this.secProviders(body),
        clients: () => this.secClients(body),
        orders: () => this.secOrders(body),
        chats: () => this.secChats(body),
        wallets: () => this.secWallets(body),
        commission: () => this.secCommission(body),
        complaints: () => this.secComplaints(body),
        services: () => this.secServices(body),
        suggestions: () => this.secSuggestions(body),
        reports: () => this.secReports(body),
        notifications: () => this.secNotifications(body),
        settings: () => this.secSettings(body),
        ai: () => this.secAi(body),
      }[this.section] || (() => this.secDash(body));
      await fn();
    },

    orderRow(o, withClient) {
      const st = stOf(o.statusKey);
      return `
      <div class="adm-card adm-order" data-id="${escH(o.id)}" style="cursor:pointer">
        <div class="adm-row">
          <div><b>${icon(o.specialtyKey)} ${svcName(o.specialtyKey)}</b>
            <div class="adm-muted">${escH(o.clientName || "")}${withClient === false ? "" : " ← " + escH(o.providerName || "")}</div></div>
          <span class="st ${st.css}">${t(st.ar, st.en)}</span>
        </div>
        <div class="adm-row" style="margin-top:6px">
          <span class="adm-muted">${fmtD(o.createdAt)}</span>
          <span><b style="color:var(--gold)">${o.price} π</b>
            <span class="adm-badge ${o.isPaid ? "ok" : "warn"}" style="margin-inline-start:6px">${o.isPaid ? t("مدفوع", "Paid") : t("غير مدفوع", "Unpaid")}</span></span>
        </div>
      </div>`;
    },

    async secDash(body) {
      const [stats, orders] = await Promise.all([Store.adminStats(), Store.allOrders()]);
      const card = (v, l, color) => `<div class="adm-stat"><b ${color ? `style="color:${color}"` : ""}>${v}</b><span>${l}</span></div>`;
      body.innerHTML = `
        <div class="adm-grid">
          ${card(stats.total, t("كل الطلبات", "Total"))}
          ${card(stats.pending, t("قيد الانتظار", "Pending"), "#B07500")}
          ${card(stats.inProgress, t("جارٍ التنفيذ", "In progress"), "#2196F3")}
          ${card(stats.completed, t("مكتمل", "Completed"), "#1d7a3a")}
          ${card(stats.cancelled, t("ملغي", "Cancelled"), "#b23b3b")}
          ${card(stats.paidCount, t("مدفوع", "Paid"))}
          ${card(stats.revenue + " π", t("إجمالي المدفوع", "Gross paid"), "#B07500")}
          ${card(stats.commission + " π", t("عمولات محصلة", "Fees collected"), "#B07500")}
        </div>
        <div class="section-title">${t("أحدث الطلبات", "Latest orders")}</div>
        ${orders.slice(0, 6).map(o => this.orderRow(o)).join("") || `<div class="adm-empty">${t("مفيش طلبات", "No orders")}</div>`}`;
      body.querySelectorAll(".adm-order").forEach(c => c.onclick = () => AdminPanel.orderModal(c.dataset.id));
    },

    async secProviders(body) {
      // اللوحة بتعرض كل الفنيين (حتى غير الموثقين) عشان الأدمن يقدر يوثّقهم
      const provs = await Store.allProviders();
      const orders = await Store.allOrders();
      const demo = (typeof DEMO_MODE !== "undefined" && DEMO_MODE) || !(typeof db === "function" && db());
      const doneBy = {}; orders.forEach(o => { if (o.statusKey === "statusCompleted") doneBy[o.providerId] = (doneBy[o.providerId] || 0) + 1; });
      body.innerHTML = provs.length ? provs.map(p => {
        const suspended = demo ? !!DemoAdmin["susp_" + p.uid] : !!p.suspended;
        const verified = demo ? !!(p.verified || DemoAdmin["ver_" + p.uid]) : !!p.verified;
        // التطبيق بيكتب workField (خدمة واحدة)، وspecialties حقل قديم مش مستخدم
        const spec = p.workField ? svcName(p.workField) : ((p.specialties || []).map(k => svcName(k)).join("، ") || "—");
        // المتوسط الحقيقي بقى ratingAvg + ratingCount (الباك إند هو اللي بيكتبهم)
        const rating = (typeof p.ratingAvg === "number" && p.ratingAvg > 0)
          ? `⭐ ${Math.round(p.ratingAvg * 10) / 10}${p.ratingCount ? " (" + p.ratingCount + ")" : ""}`
          : "⭐ —";
        return `
        <div class="adm-card">
          <div class="adm-row">
            <div><b>${escH(p.fullName || p.companyName || p.uid)}</b> ${p.accountType === "company" ? `<span class="adm-badge">${t("شركة", "Company")}</span>` : ""}
              <div class="adm-muted">${spec} · ${escH(p.city || p.governorate || "")}</div></div>
            <span class="adm-badge ${suspended ? "err" : (p.isOnline ? "ok" : "")}">${suspended ? t("موقوف", "Suspended") : (p.isOnline ? t("متاح", "Online") : t("غير متاح", "Offline"))}</span>
          </div>
          <div class="adm-row" style="margin-top:8px">
            <span class="adm-muted">${rating} · ${t("من التطبيق", "jobs")}: ${doneBy[p.uid] || 0} · ${escH(p.phone || "")}</span>
            <span class="adm-badge ${verified ? "ok" : "warn"}">${verified ? t("موثق ✓", "Verified ✓") : t("قيد المراجعة", "Under review")}</span>
          </div>
          <div class="adm-row" style="margin-top:10px;justify-content:flex-start">
            <button class="adm-btn ${verified ? "" : "gold"}" data-act="ver" data-ver="${verified ? 1 : 0}" data-id="${escH(p.uid)}">${verified ? t("إلغاء التوثيق", "Unverify") : t("توثيق ✓", "Verify ✓")}</button>
            <button class="adm-btn ${suspended ? "navy" : "danger"}" data-act="susp" data-susp="${suspended ? 1 : 0}" data-id="${escH(p.uid)}">${suspended ? t("رفع الإيقاف", "Unsuspend") : t("إيقاف", "Suspend")}</button>
          </div>
        </div>`;
      }).join("") : `<div class="adm-empty">${t("مفيش مقدمي خدمة لسه", "No providers yet")}</div>`;
      body.querySelectorAll(".adm-btn").forEach(b => b.onclick = async () => {
        const id = b.dataset.id;
        if (demo) {
          if (b.dataset.act === "ver") DemoAdmin["ver_" + id] = !DemoAdmin["ver_" + id];
          else DemoAdmin["susp_" + id] = !DemoAdmin["susp_" + id];
          toast(t("اتحفظ (وضع تجريبي)", "Saved (demo)"), "ok");
          this.renderSection();
          return;
        }
        const act = b.dataset.act;
        const nextVer = b.dataset.ver !== "1", nextSusp = b.dataset.susp !== "1";
        const msg = act === "ver"
          ? (nextVer ? t("أأكد توثيق الفني ده؟", "Verify this technician?") : t("ألغي توثيق الفني ده؟", "Remove this technician's verification?"))
          : (nextSusp ? t("أوقف الفني ده؟", "Suspend this technician?") : t("أرفع الإيقاف؟", "Lift the suspension?"));
        if (!confirm(msg)) return;
        b.disabled = true;
        try {
          if (act === "ver") await Store.setProviderVerified(id, nextVer, (App.user && App.user.uid) || null);
          else await Store.setProviderSuspended(id, nextSusp);
          toast(t("اتحفظ ✅", "Saved ✅"), "ok");
          this.renderSection();
        } catch (e) {
          b.disabled = false;
          toast(t("فشل الحفظ: ", "Save failed: ") + (e.message || e), "err");
        }
      });
    },

    async secClients(body) {
      // المصدر الأساسي بقى مجموعة clients نفسها، والطلبات بتضيف عدّاد وإجمالي مدفوع
      const [clients, orders] = await Promise.all([Store.allClients(), Store.allOrders()]);
      const map = {};
      (clients || []).forEach(c => {
        map[c.uid] = { name: c.fullName || c.uid, phone: c.phone || "", address: c.address || "", count: 0, spent: 0 };
      });
      orders.forEach(o => {
        const c = map[o.clientId] || (map[o.clientId] = { name: o.clientName || o.clientId, phone: o.clientPhone || "", address: o.clientAddress || "", count: 0, spent: 0 });
        c.count++; if (o.isPaid) c.spent += Number(o.price) || 0;
      });
      const rows = Object.entries(map);
      body.innerHTML = rows.length ? `
        <div class="adm-card" style="overflow-x:auto"><table class="adm-table">
          <tr><th>${t("العميل", "Client")}</th><th>${t("التليفون", "Phone")}</th><th>${t("الطلبات", "Orders")}</th><th>${t("إجمالي الدفع", "Total paid")}</th></tr>
          ${rows.map(([id, c]) => `<tr>
            <td><b>${escH(c.name || id)}</b><div class="adm-muted">${escH(c.address || "")}</div></td>
            <td>${escH(c.phone || "")}</td><td>${c.count}</td><td><b style="color:var(--gold)">${Math.round(c.spent * 100) / 100} π</b></td>
          </tr>`).join("")}
        </table></div>` : `<div class="adm-empty">${t("مفيش عملاء لسه", "No clients yet")}</div>`;
    },

    async secOrders(body) {
      const orders = await Store.allOrders();
      const f = this.orderFilter, q = this.orderQuery.trim();
      const filtered = orders.filter(o =>
        (f === "all" || o.statusKey === f) &&
        (!q || (o.clientName || "").includes(q) || (o.providerName || "").includes(q) || (o.id || "").includes(q)));
      const chip = (k, l) => `<button class="adm-chip ${f === k ? "active" : ""}" data-f="${k}">${l}</button>`;
      body.innerHTML = `
        <div class="adm-row" style="margin-bottom:10px">
          <input class="adm-input" id="adm-q" placeholder="${t("دور باسم العميل أو الفني أو رقم الطلب", "Search client, provider or id")}" value="${escH(q)}" style="flex:1;min-width:180px">
        </div>
        <div class="adm-chips">
          ${chip("all", t("الكل", "All"))}
          ${chip("statusPending", t("قيد الانتظار", "Pending"))}
          ${chip("statusInProgress", t("جارٍ التنفيذ", "In progress"))}
          ${chip("statusCompleted", t("مكتمل", "Completed"))}
          ${chip("statusCancelled", t("ملغي", "Cancelled"))}
        </div>
        ${filtered.map(o => this.orderRow(o)).join("") || `<div class="adm-empty">${t("لا نتائج", "No results")}</div>`}`;
      body.querySelectorAll(".adm-chip").forEach(c => c.onclick = () => { this.orderFilter = c.dataset.f; this.renderSection(); });
      const qEl = document.getElementById("adm-q");
      qEl.oninput = () => { this.orderQuery = qEl.value; clearTimeout(this._qt); this._qt = setTimeout(() => this.renderSection(), 350); };
      body.querySelectorAll(".adm-order").forEach(c => c.onclick = () => AdminPanel.orderModal(c.dataset.id));
    },

    async secWallets(body) {
      const orders = await Store.allOrders();
      const provs = await Store.allProviders();
      const demo = (typeof DEMO_MODE !== "undefined" && DEMO_MODE) || !(typeof db === "function" && db());
      const w = {};
      orders.filter(o => o.statusKey === "statusCompleted" && o.isPaid).forEach(o => {
        const x = w[o.providerId] || (w[o.providerId] = { name: o.providerName, gross: 0, fee: 0, net: 0, count: 0 });
        x.gross += Number(o.price) || 0; x.fee += Number(o.commissionAmount) || 0;
        x.net += Number(o.providerNetAmount) || 0; x.count++;
      });
      const r2 = v => Math.round(v * 100) / 100;
      const rows = Object.entries(w);
      body.innerHTML = `
        <div class="adm-note">${t("التسوية مع الفنيين يدوية حالياً (تحويل Pi مباشر) — مدفوعات التطبيق للفني أوتوماتيك لسه متأكدةاش من Pi.", "Provider settlement is manual for now (direct Pi transfer) — automatic app-to-user payouts are not confirmed by Pi yet.")}</div>
        ${rows.length ? rows.map(([id, x]) => {
          const settled = DemoAdmin.settlements[id] || 0;
          const due = r2(x.net - settled);
          return `
          <div class="adm-card">
            <div class="adm-row">
              <div><b>${escH(x.name || id)}</b><div class="adm-muted">${x.count} ${t("طلب مكتمل مدفوع", "paid completed orders")}</div></div>
              <span class="adm-badge ${due > 0 ? "warn" : "ok"}">${due > 0 ? t("مستحق ", "Due ") + due + " π" : t("مسواة ✓", "Settled ✓")}</span>
            </div>
            <div class="adm-row" style="margin-top:8px">
              <span class="adm-muted">${t("إجمالي", "Gross")}: ${r2(x.gross)} π · ${t("عمولة", "Fee")}: ${r2(x.fee)} π · ${t("صافي", "Net")}: ${r2(x.net)} π</span>
              <button class="adm-btn navy" data-id="${escH(id)}" ${due <= 0 || !demo ? "disabled" : ""}>${t("تسجيل تسوية", "Record settlement")}</button>
            </div>
          </div>`;
        }).join("") : `<div class="adm-empty">${t("مفيش أرباح مستحقة لسه", "No earnings yet")}</div>`}`;
      if (!demo) body.insertAdjacentHTML("beforeend", `<div class="adm-note">${t("تسجيل التسوية محتاج مجموعة settlements وقواعد ليها (بند مؤجل في v5) — متعطل حالياً.", "Recording settlements needs a settlements collection and rules (deferred to v5) — disabled for now.")}</div>`);
      body.querySelectorAll(".adm-btn").forEach(b => b.onclick = () => {
        const id = b.dataset.id, x = w[id];
        DemoAdmin.settlements[id] = (DemoAdmin.settlements[id] || 0) + (x ? r2(x.net - (DemoAdmin.settlements[id] || 0)) : 0);
        toast(t("اتسجلت التسوية (وضع تجريبي)", "Settlement recorded (demo)"), "ok");
        this.renderSection();
      });
    },

    async secCommission(body) {
      const rate = await Store.getCommissionRate();
      const pct = Math.round(rate * 1000) / 10;
      body.innerHTML = `
        <div class="adm-card">
          <div class="adm-row" style="margin-bottom:10px"><b>${t("نسبة العمولة", "Commission rate")}</b>
            <span class="adm-badge gold" id="adm-rate-cur">${pct}%</span></div>
          <div class="adm-row" style="justify-content:flex-start">
            <input class="adm-input" id="adm-rate-input" type="number" min="0" max="50" step="0.5" value="${pct}" style="width:110px">
            <button class="adm-btn gold" id="adm-rate-save">${t("حفظ النسبة", "Save rate")}</button>
          </div>
          <div class="adm-muted" style="margin-top:8px">${t("بتتطبق على الطلبات الجديدة بس. الافتراضي 5% زي ما اتفقنا.", "Applies to new orders only. Default 5% as agreed.")}</div>
          <div class="adm-muted" style="margin-top:6px">${t("مثال على سعر 5π: عمولة", "Example at 5π: fee")} <b>${(5 * rate).toFixed(2)} π</b> · ${t("صافي الفني", "provider net")} <b>${(5 * (1 - rate)).toFixed(2)} π</b></div>
        </div>`;
      document.getElementById("adm-rate-save").onclick = async () => {
        const v = parseFloat(document.getElementById("adm-rate-input").value);
        if (!(v >= 0 && v <= 50)) { toast(t("النسبة لازم تكون بين 0 و 50", "Rate must be 0-50"), "err"); return; }
        try {
          await Store.setCommissionRate(v / 100);
          document.getElementById("adm-rate-cur").textContent = v + "%";
          toast(t("اتحفظت النسبة ✅", "Rate saved ✅"), "ok");
        } catch (e) { toast(t("فشل الحفظ: ", "Save failed: ") + e.message, "err"); }
      };
    },

    async secComplaints(body) {
      let items = DemoAdmin.complaints.slice();
      const demo = (typeof DEMO_MODE !== "undefined" && DEMO_MODE) || !(typeof db === "function" && db());
      if (!demo) {
        try {
          const snap = await db().collection("reports").get();
          items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        } catch (_) { items = []; }
      }
      body.innerHTML = items.length ? items.map(c => `
        <div class="adm-card">
          <div class="adm-row">
            <div><b>${escH(c.topic || c.title || "")}</b>
              <div class="adm-muted">${escH(c.from || "")} ${c.against ? "· " + t("ضد", "against") + " " + escH(c.against) : ""}</div></div>
            <span class="adm-badge ${c.status === "resolved" ? "ok" : "warn"}">${c.status === "resolved" ? t("اتحلت ✓", "Resolved ✓") : t("مفتوحة", "Open")}</span>
          </div>
          <div class="adm-row" style="margin-top:8px">
            <span class="adm-muted">${fmtD(c.at || c.createdAt)}</span>
            ${c.status === "resolved" ? "" : `<button class="adm-btn navy" data-id="${escH(c.id)}">${t("تعليم كمحلولة", "Mark resolved")}</button>`}
          </div>
        </div>`).join("") : `<div class="adm-empty">${t("مفيش شكاوى 🎉", "No complaints 🎉")}</div>`;
      body.querySelectorAll(".adm-btn").forEach(b => b.onclick = () => {
        if (!demo) { toast(t("الكتابة على بيانات حية متعطلة حاليا", "Live writes are disabled for now"), "err"); return; }
        const c = DemoAdmin.complaints.find(x => x.id === b.dataset.id);
        if (c) c.status = "resolved";
        toast(t("اتعلمت كمحلولة ✅", "Marked resolved ✅"), "ok");
        this.renderSection();
      });
    },

    async secServices(body) {
      const rate = await Store.getCommissionRate();
      body.innerHTML = `
        ${typeof USE_FLAT_PRICE !== "undefined" && USE_FLAT_PRICE ? `<div class="adm-note">${t("وضع السعر الموحد شغال: كل الخدمات", "Flat price mode is on: every service")} ${FLAT_PRICE_PI}π. ${t("الأسعار الأصلية محفوظة في الكتالوج.", "Original prices are kept in the catalog.")}</div>` : ""}
        <div class="adm-card" style="overflow-x:auto"><table class="adm-table">
          <tr><th></th><th>${t("الخدمة", "Service")}</th><th>${t("السعر", "Price")}</th><th>${t("العمولة", "Fee")}</th><th>${t("صافي الفني", "Net")}</th></tr>
          ${allServices().map(s => `<tr>
            <td>${icon(s.key)}</td>
            <td><b>${t(s.ar, s.en)}</b><div class="adm-muted">${s.key}</div></td>
            <td><b style="color:var(--gold)">${s.basePrice} π</b></td>
            <td>${Math.round(s.basePrice * rate * 100) / 100} π</td>
            <td>${Math.round(s.basePrice * (1 - rate) * 100) / 100} π</td>
          </tr>`).join("")}
        </table></div>`;
    },

    // ---------- الخدمات المقترحة (من الفنيين والعملاء) ----------
    async secSuggestions(body) {
      let list = [];
      try { list = await Store.listServiceSuggestions("pending"); } catch (e) { list = []; }
      if (!list.length) {
        body.innerHTML = `<div class="adm-empty">${t("مفيش اقتراحات مستنية المراجعة", "No suggestions waiting for review")}</div>`;
        return;
      }
      body.innerHTML = `
        <div class="adm-note">${t("راجع الاقتراح، عدّل لو محتاج، وبعدين وافق. الموافقة بتنشر الخدمة في كتالوج التطبيق وتضيفها لخدمات الفني اللي اقترحها.", "Review it, edit if needed, then approve. Approving publishes the service to the app catalog and adds it to the suggesting technician's services.")}</div>
        ${list.map(sg => `
        <div class="adm-card" data-id="${escH(sg.id)}">
          <div class="adm-row">
            <b>${escH(sg.ar || sg.name || "—")}</b>
            <span class="adm-badge ${sg.role === "technician" ? "warn" : ""}">${sg.role === "technician" ? t("فني", "Technician") : t("عميل", "Client")}</span>
          </div>
          <div class="adm-muted">${escH(sg.username || sg.suggestedBy || "")} · ${fmtD(sg.createdAt)}</div>
          <div class="adm-grid" style="grid-template-columns:1fr 1fr;margin-top:10px">
            <label class="adm-muted">${t("بالعربي", "Arabic")}<input class="adm-input sg-ar" style="width:100%" value="${escH(sg.ar || sg.name || "")}"></label>
            <label class="adm-muted">${t("بالإنجليزي", "English")}<input class="adm-input sg-en" style="width:100%" value="${escH(sg.en || "")}"></label>
            <label class="adm-muted">${t("أيقونة", "Icon")}<input class="adm-input sg-icon" style="width:100%" maxlength="4" value="${escH(sg.icon || "🛠️")}"></label>
            <label class="adm-muted">${t("السعر (π)", "Price (π)")}<input class="adm-input sg-price" type="number" min="1" step="1" style="width:100%" value="${escH(sg.basePrice || (typeof FLAT_PRICE_PI !== "undefined" ? FLAT_PRICE_PI : 0))}"></label>
          </div>
          ${sg.description ? `<div class="adm-muted" style="margin-top:8px">${escH(sg.description)}</div>` : ""}
          <div class="adm-row" style="margin-top:10px;gap:8px">
            <button class="adm-btn navy sg-approve">✅ ${t("موافقة ونشر", "Approve & publish")}</button>
            <button class="adm-btn danger sg-reject">✖ ${t("رفض", "Reject")}</button>
          </div>
        </div>`).join("")}`;
      body.querySelectorAll(".adm-card[data-id]").forEach(card => {
        const id = card.dataset.id;
        const sg = list.find(x => x.id === id) || {};
        const val = sel => { const el = card.querySelector(sel); return el ? el.value.trim() : ""; };
        const appr = card.querySelector(".sg-approve");
        if (appr) appr.onclick = async () => {
          const ar = val(".sg-ar"), en = val(".sg-en"), icon = val(".sg-icon") || "🛠️", price = Number(val(".sg-price"));
          if (!ar) return toast(t("اسم الخدمة بالعربي مطلوب", "Arabic name is required"), "err");
          if (!(price > 0)) return toast(t("السعر لازم يكون أكبر من صفر", "Price must be above zero"), "err");
          appr.disabled = true;
          const res = await Store.approveServiceSuggestion(id, {
            ar, en: en || ar, icon, basePrice: price, description: sg.description || "",
            suggestedBy: sg.suggestedBy || null, approvedBy: (App.user && App.user.uid) || null,
          });
          appr.disabled = false;
          if (res && res.ok) { toast(t("اتنشرت الخدمة ✅", "Service published ✅"), "ok"); this.renderSection(); }
          else toast(t("فشل النشر — الصلاحيات لسه مش مفعّلة", "Publish failed — permissions are not enabled yet"), "err");
        };
        const rej = card.querySelector(".sg-reject");
        if (rej) rej.onclick = async () => {
          if (!confirm(t("ترفض الاقتراح ده؟", "Reject this suggestion?"))) return;
          rej.disabled = true;
          const res = await Store.rejectServiceSuggestion(id);
          rej.disabled = false;
          if (res && res.ok) { toast(t("اترفض", "Rejected"), "ok"); this.renderSection(); }
          else toast(t("فشل الرفض — الصلاحيات لسه مش مفعّلة", "Reject failed — permissions are not enabled yet"), "err");
        };
      });
    },

    async secReports(body) {
      const orders = await Store.allOrders();
      const bySvc = {};
      orders.forEach(o => { const k = o.specialtyKey; bySvc[k] = (bySvc[k] || 0) + 1; });
      const top = Object.entries(bySvc).sort((a, b) => b[1] - a[1]).slice(0, 6);
      const max = top.length ? top[0][1] : 1;
      const paid = orders.filter(o => o.isPaid);
      const revenue = paid.reduce((s, o) => s + (Number(o.price) || 0), 0);
      const fee = paid.reduce((s, o) => s + (Number(o.commissionAmount) || 0), 0);
      body.innerHTML = `
        <div class="adm-grid">
          <div class="adm-stat"><b>${orders.length}</b><span>${t("إجمالي الطلبات", "Total orders")}</span></div>
          <div class="adm-stat"><b>${Math.round(revenue * 100) / 100} π</b><span>${t("المدفوعات", "Payments")}</span></div>
          <div class="adm-stat"><b>${Math.round(fee * 100) / 100} π</b><span>${t("العمولات", "Fees")}</span></div>
        </div>
        <div class="adm-card">
          <b>${t("أكثر الخدمات طلباً", "Most ordered services")}</b>
          ${top.map(([k, n]) => `
            <div style="margin-top:10px"><div class="adm-row"><span>${icon(k)} ${svcName(k)}</span><b>${n}</b></div>
            <div class="adm-bar"><i style="width:${Math.round(n / max * 100)}%"></i></div></div>`).join("") || `<div class="adm-empty">${t("لا بيانات", "No data")}</div>`}
        </div>
        <button class="adm-btn navy" id="adm-csv">⬇️ ${t("تصدير الطلبات CSV", "Export orders CSV")}</button>`;
      document.getElementById("adm-csv").onclick = () => {
        const head = ["id", "client", "provider", "service", "status", "price_pi", "fee_pi", "net_pi", "paid", "created_at"];
        const rows = orders.map(o => [o.id, o.clientName, o.providerName, o.specialtyKey, o.statusKey, o.price, o.commissionAmount, o.providerNetAmount, o.isPaid ? "yes" : "no", o.createdAt]);
        const csv = "﻿" + [head].concat(rows).map(r => r.map(v => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`).join(",")).join("\n");
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
        a.download = "fixer-orders.csv"; a.click();
        toast(t("اتنزل الملف ✅", "File downloaded ✅"), "ok");
      };
    },


    // ---------- المحادثات: عرض فقط للأدمن (قراءة من chats/{orderId}/messages) ----------
    async secChats(body) {
      const orders = await Store.allOrders();
      body.innerHTML = `
        <div class="adm-card">
          <b>${t("المحادثات", "Conversations")}</b>
          <div class="adm-muted" style="margin-top:6px">${t("عرض فقط — مفيش حذف ولا تعديل من هنا. المحادثات محفوظة وبتفضل موجودة.", "Read-only — no delete or edit here. Conversations stay stored.")}</div>
        </div>
        <div class="section-title">${t("اختار طلب عشان تشوف محادثته", "Pick an order to view its conversation")}</div>
        ${orders.length ? orders.map(o => `
          <div class="adm-card adm-order" data-chat="${escH(o.id)}" style="cursor:pointer">
            <div class="adm-row">
              <div><b>${icon(o.specialtyKey)} ${svcName(o.specialtyKey)}</b>
                <div class="adm-muted">${escH(o.clientName || "")} ← ${escH(o.providerName || "")}</div></div>
              <span class="st ${stOf(o.statusKey).css}">${t(stOf(o.statusKey).ar, stOf(o.statusKey).en)}</span>
            </div>
            <div class="adm-row" style="margin-top:6px">
              <span class="adm-muted">${fmtD(o.createdAt)}</span>
              <span class="adm-muted">💬 ${t("فتح المحادثة", "Open chat")}</span>
            </div>
          </div>`).join("") : `<div class="adm-empty">${t("مفيش طلبات", "No orders")}</div>`}`;
      body.querySelectorAll("[data-chat]").forEach(c => c.onclick = () => this.openChat(c.dataset.chat, body));
    },

    async openChat(orderId, body) {
      body.innerHTML = `<div class="adm-empty">${t("جارٍ تحميل المحادثة…", "Loading conversation…")}</div>`;
      let order = null, msgs = [];
      try {
        const d = await db().collection("orders").doc(orderId).get();
        order = d.exists ? { id: d.id, ...d.data() } : null;
      } catch (_) {}
      try {
        const snap = await db().collection("chats").doc(orderId).collection("messages").orderBy("createdAt", "asc").limit(300).get();
        msgs = snap.docs.map(x => ({ id: x.id, ...x.data() }));
      } catch (_) { msgs = []; }
      const nameOf = (sid) => {
        if (order && sid === order.clientId) return order.clientName || t("العميل", "Client");
        if (order && sid === order.providerId) return order.providerName || t("الفني", "Provider");
        return t("النظام", "System");
      };
      const textOf = (m) => (m.type === "system" || m.text === "welcome") ? t("بداية المحادثة بين الطرفين", "Conversation started") : String(m.text || "");
      body.innerHTML = `
        <button class="adm-btn" id="adm-chat-back" type="button">← ${t("رجوع للمحادثات", "Back to conversations")}</button>
        <div class="adm-card" style="margin-top:10px">
          <b>${order ? icon(order.specialtyKey) + " " + svcName(order.specialtyKey) : escH(orderId)}</b>
          <div class="adm-muted" style="margin-top:6px">${t("رقم الطلب", "Order")}: ${escH(orderId)}</div>
          <div class="adm-muted">${t("العميل", "Client")}: ${escH(order ? order.clientName || "" : "")} · ${t("الفني", "Provider")}: ${escH(order ? order.providerName || "" : "")}</div>
          <div class="adm-muted">${order ? t(stOf(order.statusKey).ar, stOf(order.statusKey).en) + " · " + fmtD(order.createdAt) + " · " + escH(order.price) + " π" : ""}</div>
          <div class="adm-note" style="margin-top:8px">${t("عرض فقط — مفيش حذف ولا تعديل من هنا.", "Read-only — no delete or edit here.")}</div>
        </div>
        ${msgs.length ? msgs.map(m => `
          <div class="adm-card" style="margin-top:8px">
            <div class="adm-row"><b>${escH(nameOf(m.senderId))}</b><span class="adm-muted">${fmtD(m.createdAt)}</span></div>
            <div style="margin-top:6px;white-space:pre-wrap">${escH(textOf(m))}</div>
          </div>`).join("") : `<div class="adm-empty">${t("مفيش رسائل في المحادثة دي", "No messages in this conversation")}</div>`}`;
      const back = document.getElementById("adm-chat-back");
      if (back) back.onclick = () => this.secChats(body);
    },

    async secNotifications(body) {
      const demo = (typeof DEMO_MODE !== "undefined" && DEMO_MODE) || !(typeof db === "function" && db());
      body.innerHTML = `
        <div class="adm-card">
          <b>${t("رسالة جماعية (Broadcast)", "Broadcast")}</b>
          <div style="margin-top:10px"><input class="adm-input" id="adm-bc-title" placeholder="${t("العنوان", "Title")}" style="width:100%"></div>
          <div style="margin-top:8px"><textarea class="adm-input" id="adm-bc-body" rows="3" placeholder="${t("نص الرسالة", "Message")}" style="width:100%"></textarea></div>
          <div class="adm-row" style="margin-top:10px;justify-content:flex-start">
            <button class="adm-btn gold" id="adm-bc-send" ${demo ? "" : "disabled"}>📣 ${t("إرسال للكل", "Send to all")}</button>
          </div>
          ${demo ? "" : `<div class="adm-note">${t("الإرسال الحقيقي متعطل في الكود (بيكتب إشعار لكل مستخدم). القواعد بتسمح بيه، بس محتاج قرار وتفعيل.", "Real sending is disabled in the code (writes one notification per user). The rules allow it; it needs a decision and enabling.")}</div>`}
        </div>
        ${DemoAdmin.broadcasts.length ? `<div class="section-title">${t("أرسلت قبل كده", "Sent before")}</div>` +
          DemoAdmin.broadcasts.map(b => `<div class="adm-card"><b>${escH(b.title)}</b><div class="adm-muted">${escH(b.body)} · ${fmtD(b.at)}</div></div>`).join("") : ""}`;
      const btn = document.getElementById("adm-bc-send");
      if (btn && demo) btn.onclick = async () => {
        const title = document.getElementById("adm-bc-title").value.trim();
        const msg = document.getElementById("adm-bc-body").value.trim();
        if (!title || !msg) { toast(t("اكتب العنوان والرسالة", "Write title and message"), "err"); return; }
        DemoAdmin.broadcasts.unshift({ title, body: msg, at: new Date().toISOString() });
        try { for (const p of Store._demo.providers) await Store.notify(p.uid, title, msg, "broadcast", null); } catch (_) {}
        toast(t("اتبعت (وضع تجريبي) ✅", "Sent (demo) ✅"), "ok");
        this.renderSection();
      };
    },

    async secSettings(body) {
      const demo = (typeof DEMO_MODE !== "undefined" && DEMO_MODE) || !(typeof db === "function" && db());
      const st = DemoAdmin.settings || (DemoAdmin.settings = { tagline: "خدمات منزلية موثوقة — الدفع بعملة Pi فقط", support: "01002455574", maintenance: false });
      body.innerHTML = `
        <div class="adm-card">
          <div class="field"><label>${t("جملة التطبيق", "Tagline")}</label><input class="adm-input" id="adm-set-tag" value="${escH(st.tagline)}" style="width:100%"></div>
          <div class="field"><label>${t("رقم الدعم", "Support phone")}</label><input class="adm-input" id="adm-set-sup" value="${escH(st.support)}" style="width:100%"></div>
          <div class="adm-row" style="margin-top:6px">
            <span>${t("وضع الصيانة", "Maintenance mode")}</span>
            <button class="adm-btn ${st.maintenance ? "danger" : ""}" id="adm-set-maint" ${demo ? "" : "disabled"}>${st.maintenance ? t("شغال 🛑", "ON 🛑") : t("مطفي", "OFF")}</button>
          </div>
          <div class="adm-muted" style="margin-top:10px">${t("النسخة: fixer-web-pi · Pi only · عمولة افتراضية 5%", "Build: fixer-web-pi · Pi only · default fee 5%")}</div>
          <button class="adm-btn navy" id="adm-set-save" style="margin-top:10px" ${demo ? "" : "disabled"}>${t("حفظ", "Save")}</button>
          <div class="adm-note">${demo ? t("في وضع العرض الحفظ محلي بس.", "In demo mode the save is local only.") : t("الجملة ورقم الدعم ووضع الصيانة مش متخزنين على السيرفر لسه، فالحفظ متعطل بدل ما يوهمك إنه اتحفظ. نسبة العمولة وحدها هي اللي بتتحفظ فعلاً من تبويب العمولة.", "Tagline, support phone and maintenance mode are not stored on the server yet, so Save is disabled instead of pretending it saved. Only the commission rate really persists, from its own tab.")}</div>
        </div>`;
      if (demo) {
        document.getElementById("adm-set-maint").onclick = () => { st.maintenance = !st.maintenance; this.renderSection(); };
        document.getElementById("adm-set-save").onclick = () => {
          st.tagline = document.getElementById("adm-set-tag").value;
          st.support = document.getElementById("adm-set-sup").value;
          toast(t("اتحفظ ✅", "Saved ✅"), "ok");
        };
      }
    },

    async secAi(body) {
      body.innerHTML = `
        <div class="adm-card" style="text-align:center;padding:28px 16px">
          <div style="font-size:42px">🤖</div>
          <b style="font-size:17px">${t("مساعد الإدارة الذكي", "Admin AI assistant")}</b>
          <div class="adm-badge gold" style="margin-top:8px">${t("قريباً — Placeholder", "Coming soon — placeholder")}</div>
          <div class="adm-muted" style="margin-top:12px;line-height:1.9">
            ${t("المخطط: ملخصات يومية للطلبات والشكاوى، اقتراحات تسعير، وكشف فنيين مشبوهين.", "Planned: daily order/complaint digests, pricing suggestions, suspicious-provider flags.")}<br>
            ${t("مفيش API مجاني مضمون حالياً — لما يتوفر هيتوصل هنا.", "No guaranteed free API right now — it will plug in here when available.")}
          </div>
        </div>`;
    },
  };

  // نافذة تفاصيل الطلب للإدارة (نسخة اللوحة المستقلة) — عرض فقط على البيانات الحية
  AdminPanel.orderModal = async function (id) {
    const o = await Store.getOrder(id);
    if (!o) { toast(t("الطلب مش موجود", "Order not found"), "err"); return; }
    const demo = (typeof DEMO_MODE !== "undefined" && DEMO_MODE) || !(typeof db === "function" && db());
    const st = stOf(o.statusKey);
    const row = (k, v) => `<div class="adm-row" style="padding:7px 0;border-bottom:1px solid var(--divider)"><span class="adm-muted">${k}</span><b style="text-align:end">${v}</b></div>`;
    openModal(`
      <h3>${icon(o.specialtyKey)} ${svcName(o.specialtyKey)} <span class="st ${st.css}" style="margin-inline-start:6px">${t(st.ar, st.en)}</span></h3>
      ${row(t("رقم الطلب", "Order id"), escH(o.id))}
      ${row(t("العميل", "Client"), escH(o.clientName || ""))}
      ${row(t("تليفون العميل", "Client phone"), `<span dir="ltr">${escH(o.clientPhone || "-")}</span>`)}
      ${row(t("العنوان", "Address"), escH(o.clientAddress || "-"))}
      ${row(t("الفني", "Provider"), escH(o.providerName || ""))}
      ${row(t("السعر", "Price"), (o.price == null ? "-" : o.price + " π"))}
      ${row(t("العمولة", "Fee"), (o.commissionAmount == null ? "-" : o.commissionAmount + " π"))}
      ${row(t("صافي الفني", "Provider net"), (o.providerNetAmount == null ? "-" : o.providerNetAmount + " π"))}
      ${row(t("الدفع", "Payment"), o.isPaid ? t("مدفوع", "Paid") : t("غير مدفوع", "Unpaid"))}
      ${row(t("التاريخ", "Date"), fmtD(o.createdAt))}
      ${o.notes ? row(t("ملاحظات", "Notes"), escH(o.notes)) : ""}
      ${demo ? `<div class="adm-row" style="margin-top:12px;justify-content:flex-start">
        ${["statusPending", "statusInProgress", "statusCompleted", "statusCancelled"].map(k => `<button class="adm-chip ${o.statusKey === k ? "active" : ""}" data-st="${k}">${t(stOf(k).ar, stOf(k).en)}</button>`).join("")}</div>
        <div class="adm-note">${t("تغيير الحالة تجريبي ومحلي بس.", "Status change is local demo only.")}</div>`
        : `<div class="adm-note">${t("عرض فقط. تعديل الطلبات من لوحة الأدمن مش مفعّل على البيانات الحية.", "View only. Editing orders from the admin panel is not enabled on live data.")}</div>`}
      <div class="adm-row" style="margin-top:12px"><button class="adm-btn navy" id="adm-om-close">${t("إغلاق", "Close")}</button></div>`);
    document.getElementById("adm-om-close").onclick = closeModal;
    document.querySelectorAll("#modal [data-st]").forEach(b => b.onclick = async () => {
      await Store.updateOrderStatus(o.id, b.dataset.st, "demo-admin");
      closeModal(); toast(t("اتحدثت الحالة (وضع تجريبي)", "Status updated (demo)"), "ok");
      AdminPanel.renderSection();
    });
  };

  // ---------- الربط: زر الإدارة في القائمة بيفتح اللوحة الكاملة ----------
  App.viewAdmin = function () { AdminPanel.render(); };
  window.AdminPanel = AdminPanel;
})();
