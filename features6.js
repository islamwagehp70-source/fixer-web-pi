// شاشة "الدعم" (عميل + فني): تتفتح من الجرس (شاشة الإشعارات). رسائل المستخدم بتتكتب في support/{uid}/messages
// بـ role:"user". ردود الدعم/التعليمات/التحذيرات بتتكتب يدويًا من Firebase Console بـ role:"admin" لحد ما لوحة الأدمن تتفك.
// مفيش أي لمس للقواعد أو لوحة الأدمن. بيانات: نص الرسالة + uid بس.
(function () {
  const lang = () => (localStorage.getItem("fixer_lang") || "ar");
  const t = (ar, en) => (lang() === "ar" ? ar : en);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const css = document.createElement("style");
  css.textContent = `.fx6-sup-btn { display:flex; align-items:center; gap:10px; width:100%; margin:6px 0 12px; padding:12px 14px; border:1px solid var(--primary, #F8B020); border-radius:14px; background:transparent; color:inherit; font:700 15px Tajawal, Poppins, sans-serif; cursor:pointer; }
  .fx6-sup-btn .dot { margin-inline-start:auto; background:#F8B020; color:#002048; border-radius:9px; padding:0 8px; font:800 11px/18px Poppins, Tajawal, sans-serif; }
  .fx6-note { font-size:12.5px; opacity:.75; margin:-6px 0 12px; }
  .fx6-box { display:flex; flex-direction:column; gap:8px; min-height:200px; max-height:52vh; overflow-y:auto; padding:6px 2px; }
  .fx6-msg { max-width:82%; padding:9px 12px; border-radius:14px; font-size:14px; line-height:1.5; white-space:pre-wrap; word-break:break-word; }
  .fx6-msg.me { align-self:flex-start; background:#F8B020; color:#002048; }
  .fx6-msg.adm { align-self:flex-end; background:#0b3a78; color:#fff; border:1px solid #F8B020; }
  .fx6-msg .who { display:block; font-size:11px; font-weight:800; opacity:.85; margin-bottom:2px; }
  .fx6-kinds { display:flex; gap:8px; margin:10px 0 6px; }
  .fx6-kinds button { flex:1; padding:8px; border-radius:10px; border:1px solid #F8B020; background:transparent; color:inherit; font:700 13px Tajawal, Poppins, sans-serif; }
  .fx6-kinds button.on { background:#F8B020; color:#002048; }
  .fx6-send { display:flex; gap:8px; }
  .fx6-send textarea { flex:1; min-height:46px; max-height:110px; border-radius:12px; padding:10px; font:14px Tajawal, Poppins, sans-serif; }`;
  document.head.appendChild(css);

  const isDemo = () => (typeof DEMO_MODE !== "undefined" && DEMO_MODE) || !db();
  const key = (uid) => "fx6_support_" + uid;
  const seenKey = (uid) => "fx6_support_seen_" + uid;
  const ms = (m) => (m.ts ? m.ts : (m.createdAt && m.createdAt.toMillis ? m.createdAt.toMillis() : (m.createdAt ? Date.parse(m.createdAt) || 0 : 0)));

  async function load(uid) {
    if (isDemo()) { try { return JSON.parse(localStorage.getItem(key(uid)) || "[]"); } catch (_) { return []; } }
    const snap = await db().collection("support").doc(uid).collection("messages").orderBy("createdAt", "asc").limit(200).get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }
  async function send(uid, text, kind) {
    if (isDemo()) {
      const arr = await load(uid); arr.push({ senderId: uid, role: "user", kind, text, ts: Date.now() });
      localStorage.setItem(key(uid), JSON.stringify(arr)); return;
    }
    await db().collection("support").doc(uid).collection("messages").add({
      senderId: uid, role: "user", kind, text, createdAt: serverTimestamp(),
    });
  }
  async function unreadAdmin(uid) {
    try {
      const msgs = await load(uid);
      const seen = Number(localStorage.getItem(seenKey(uid)) || 0);
      return msgs.filter(m => m.role === "admin" && ms(m) > seen).length;
    } catch (_) { return 0; }
  }

  let timer = null;
  async function view() {
    const uid = App.user && App.user.uid; if (!uid) return;
    const s = document.getElementById("screen");
    let kind = "problem";
    s.innerHTML = `<div class="section-title">🛟 ${t("الدعم", "Support")}</div>
      <div class="fx6-note">${t("ابعت مشكلتك أو استفسارك لفريق الدعم، وهتلاقي الرد والتعليمات هنا.", "Send your problem or question to support. Replies and instructions appear here.")}</div>
      <div class="fx6-box" id="fx6-box"><div class="empty-state">${t("جارٍ التحميل…", "Loading…")}</div></div>
      <div class="fx6-kinds"><button class="on" data-k="problem">${t("مشكلة", "Problem")}</button><button data-k="question">${t("استفسار", "Question")}</button></div>
      <div class="fx6-send"><textarea id="fx6-in" maxlength="1000" placeholder="${t("اكتب رسالتك للدعم…", "Write to support…")}"></textarea><button class="btn btn-pi" id="fx6-go">${t("إرسال", "Send")}</button></div>`;
    s.querySelectorAll(".fx6-kinds button").forEach(b => b.onclick = () => {
      kind = b.dataset.k; s.querySelectorAll(".fx6-kinds button").forEach(x => x.classList.toggle("on", x === b));
    });
    const render = async () => {
      const box = document.getElementById("fx6-box"); if (!box) return;
      let msgs = [];
      try { msgs = await load(uid); } catch (e) { box.innerHTML = `<div class="empty-state">${t("تعذّر تحميل الرسائل", "Could not load messages")}</div>`; return; }
      box.innerHTML = msgs.length ? msgs.map(m => m.role === "admin"
        ? `<div class="fx6-msg adm"><span class="who">🛟 ${t("الدعم", "Support")}</span>${esc(m.text)}</div>`
        : `<div class="fx6-msg me">${esc(m.text)}</div>`).join("")
        : `<div class="empty-state">${t("مفيش رسائل لسه", "No messages yet")}</div>`;
      box.scrollTop = box.scrollHeight;
      const last = msgs.reduce((a, m) => Math.max(a, ms(m)), 0);
      try { localStorage.setItem(seenKey(uid), String(Math.max(last, Date.now() - 1))); } catch (_) {}
    };
    await render();
    clearInterval(timer);
    timer = setInterval(() => { if (App.route !== "support") { clearInterval(timer); return; } render(); }, 20000);
    document.getElementById("fx6-go").onclick = async () => {
      const inp = document.getElementById("fx6-in"); const v = inp.value.trim(); if (!v) return;
      const btn = document.getElementById("fx6-go"); btn.disabled = true;
      try { await send(uid, v.slice(0, 1000), kind); inp.value = ""; await render(); }
      catch (e) { toast(t("الرسالة ما اتبعتتش: ", "Message not sent: ") + e.message, "err"); }
      btn.disabled = false;
    };
  }

  if (typeof App !== "undefined" && typeof App.viewNotifications === "function") {
    const orig = App.viewNotifications.bind(App);
    App.viewNotifications = async function () {
      const r = await orig.apply(this, arguments);
      const s = document.getElementById("screen"); const uid = this.user && this.user.uid;
      if (s && uid && !(this.user && this.user.visitor) && !document.getElementById("fx6-sup-btn")) {
        const n = await unreadAdmin(uid);
        const b = document.createElement("button");
        b.id = "fx6-sup-btn"; b.className = "fx6-sup-btn";
        b.innerHTML = `<span>🛟</span><span>${t("تواصل مع الدعم", "Contact support")}</span>${n > 0 ? `<span class="dot">${t("رد جديد", "New reply")}</span>` : ""}`;
        b.onclick = () => App.go("support");
        const title = s.querySelector(".section-title");
        if (title) title.insertAdjacentElement("afterend", b); else s.prepend(b);
      }
      return r;
    };
  }
  window.FX6 = { view };
})();
