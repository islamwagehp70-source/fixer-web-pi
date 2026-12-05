// مرحلة 5هـ: شات حقيقي بين العميل والفني (Firestore chats/{orderId}/messages)
// وضع العرض: ثريد محلي صريح من غير ردود وهمية. الوضع الحقيقي: مزامنة لحظية onSnapshot.
(function () {
  const t = (ar, en) => ((localStorage.getItem("fixer_lang") || "ar") === "ar" ? ar : en);
  const escH = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const st = document.createElement("style");
  st.textContent = `.fx-peer-btn{background:none;border:0;padding:0;cursor:pointer;border-radius:50%;line-height:0;-webkit-tap-highlight-color:transparent}
  .fx-peer-btn .fx-avatar{outline:2px solid #F8B020;outline-offset:2px}
  .fx-sys-msg{text-align:center;max-width:92%;margin:8px auto;padding:8px 12px;border-radius:12px;background:#FFF3CD;color:#6B5000;font-size:12.5px;line-height:1.8}
  [data-theme="dark"] .fx-sys-msg{background:#3A2E08;color:#FFD866}
  .fx-peer-top{display:flex;align-items:center;gap:14px;margin-bottom:12px}
  .fx-peer-top h3{margin:0;color:var(--pi-purple,#002048)} .fx-peer-top span{font-size:12.5px;color:#5A6B85}
  .fx-peer-row{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid #EEF3FB;font-size:14px}
  .fx-peer-row span{color:#5A6B85} .fx-peer-row b{text-align:end}
  .fx-peer-note{font-size:12.5px;line-height:1.8;color:#5A6B85;margin:10px 0}
  [data-theme="dark"] .fx-peer-top h3{color:#fff} [data-theme="dark"] .fx-peer-row{border-color:#2A4570}
  [data-theme="dark"] .fx-peer-top span,[data-theme="dark"] .fx-peer-row span,[data-theme="dark"] .fx-peer-note{color:#9DB2CC}`;
  document.head.appendChild(st);
  const chatKey = id => "fixer_realchat_" + id;
  let unsubscribe = null;

  const RealChat = {
    async open(orderId) {
      const o = await Store.getOrder(orderId);
      if (!o) { toast(t("الطلب مش موجود", "Order not found"), "err"); return; }
      const me = App.user && App.user.uid;
      const isClient = me === o.clientId;
      const otherName = isClient ? (o.providerName || t("الفني", "Technician")) : (o.clientName || t("العميل", "Client"));
      const demo = (typeof DEMO_MODE !== "undefined" && DEMO_MODE) || !(typeof db === "function" && db());
      const s = document.getElementById("screen");
      s.innerHTML = `
        <button class="back-link" id="rc-back">${t("→ رجوع للطلب", "← Back to order")}</button>
        <div class="fx-chat-head">
          <button type="button" class="fx-peer-btn" id="rc-peer" aria-label="${t("عرض الملف الشخصي", "View profile")}">${(typeof App !== "undefined" && App.avatarHTML) ? App.avatarHTML({ fullName: otherName }, "") : ""}</button>
          <div><div class="order-title">${escH(otherName)}</div>
          <div class="meta" style="font-size:12px;color:#777">${demo ? t("شات تجريبي محلي", "Local demo chat") : t("شات مباشر", "Live chat")}</div></div>
        </div>
        <div class="fx-chat-box" id="rc-box"><div class="empty-state">${t("جارٍ التحميل…", "Loading…")}</div></div>
        <div class="fx-chat-input">
          <input id="rc-msg" placeholder="${t("اكتب رسالتك…", "Type your message…")}">
          <button class="btn btn-pi btn-sm" id="rc-send">➤</button>
        </div>`;
      Store.markChatRead(me, orderId).then(() => { if (window.FX5) FX5.refresh(); });
      RealChat._watchNotifs(me, orderId, demo);
      document.getElementById("rc-peer").onclick = () => RealChat.showPeer(o, isClient, otherName);
      document.getElementById("rc-back").onclick = () => { RealChat.close(); App.go("orderDetails", orderId); };

      let msgs = [];
      const render = () => {
        const box = document.getElementById("rc-box");
        if (!box) return;
        box.innerHTML = msgs.length ? msgs.map(m => {
          if (m.type === "system") return `<div class="fx-sys-msg">${m.text === "welcome" ? t("👋 أهلاً بيكم في المُنقذ. تم بدء التواصل بين العميل والفني بخصوص الطلب ده، اتفقوا على التفاصيل هنا. الدفع بعملة Pi جوه التطبيق.", "👋 Welcome to Fixer. Contact between the client and the technician has started for this order. Agree on the details here. Payment is in Pi inside the app.") : escH(m.text)}</div>`;
          const mine = m.senderId === me;
          const ava = mine && typeof App !== "undefined" && App.avatarHTML ? App.avatarHTML(App.user, "fx-avatar-sm") : "";
          return `<div class="fx-bubble-row ${mine ? "me" : "them"}"><div class="fx-bubble ${mine ? "me" : "them"}">${escH(m.text)}</div>${ava}</div>`;
        }).join("")
          : `<div class="empty-state">${t("ابدأ المحادثة 👋", "Start the conversation 👋")}</div>`;
        box.scrollTop = box.scrollHeight;
      };

      if (demo) {
        try { msgs = JSON.parse(localStorage.getItem(chatKey(orderId)) || "[]"); } catch (_) { msgs = []; }
        render();
      } else {
        try {
          const ref = db().collection("chats").doc(orderId).collection("messages").orderBy("createdAt", "asc").limit(100);
          unsubscribe = ref.onSnapshot(snap => {
            msgs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            render();
          }, err => {
            const box = document.getElementById("rc-box");
            if (box) box.innerHTML = `<div class="empty-state">${t("الشات المباشر محتاج قواعد Firestore بتاعة الشات تتفعل", "Live chat needs the chat Firestore rules enabled")}</div>`;
          });
        } catch (e) {
          const box = document.getElementById("rc-box");
          if (box) box.innerHTML = `<div class="empty-state">${t("الشات غير متاح حالياً", "Chat unavailable right now")}</div>`;
        }
      }

      const send = async () => {
        const inp = document.getElementById("rc-msg");
        const v = inp.value.trim();
        if (!v) return;
        inp.value = "";
        if (demo) {
          msgs.push({ senderId: me, text: v, ts: Date.now() });
          try { localStorage.setItem(chatKey(orderId), JSON.stringify(msgs)); } catch (_) {}
          render();
          Store.notifyChatMessage(orderId, isClient ? o.providerId : o.clientId);
          return;
        }
        try {
          await db().collection("chats").doc(orderId).collection("messages").add({
            senderId: me, text: v, createdAt: serverTimestamp(),
          });
          // المزامنة اللحظية هتعرض الرسالة
          Store.notifyChatMessage(orderId, isClient ? o.providerId : o.clientId);
        } catch (e) { toast(t("الرسالة ما اتبعتتش: ", "Message not sent: ") + e.message, "err"); }
      };
      document.getElementById("rc-send").onclick = send;
      document.getElementById("rc-msg").addEventListener("keydown", e => { if (e.key === "Enter") send(); });
    },

    // ملف الطرف التاني: عرض فقط، حقول محددة بس (من غير هاتف ولا عنوان ولا موقع ولا بيانات خاصة)
    async showPeer(o, isClient, otherName) {
      const demo = (typeof DEMO_MODE !== "undefined" && DEMO_MODE) || !(typeof db === "function" && db());
      const peerId = isClient ? o.providerId : o.clientId;
      let p = null, note = "";
      if (!demo && peerId) {
        try {
          const d = await db().collection(isClient ? "providers" : "clients").doc(peerId).get();
          p = d.exists ? d.data() : null;
        } catch (e) { note = t("بيانات الملف مش متاحة دلوقتي. الاسم من الطلب بس.", "Profile details are not available right now. Name from the order only."); }
      }
      const safeImg = u => (typeof u === "string" && (u.indexOf("data:image/jpeg;base64,") === 0 || u.indexOf("https://") === 0)) ? u : "";
      const name = (p && (p.companyName || p.fullName)) || otherName || (isClient ? t("الفني", "Technician") : t("العميل", "Client"));
      const photo = p ? safeImg(isClient ? (p.profileImageUrl || p.photo) : p.photo) : "";
      const ava = App.avatarHTML({ fullName: name, photo }, "fx-avatar-lg");
      const row = (a, b) => b ? `<div class="fx-peer-row"><span>${a}</span><b dir="auto">${escH(b)}</b></div>` : "";
      let rows = "";
      if (p && isClient) {
        const verified = p.verified === true;
        const svcs = Array.isArray(p.specialties) ? p.specialties.map(k => { const sv = (typeof serviceByKey === "function") ? serviceByKey(k) : null; return sv ? t(sv.ar, sv.en) : ""; }).filter(Boolean).join("، ") : "";
        rows = `<div class="fx-peer-row"><span>${t("التوثيق", "Verification")}</span><b>${verified ? `<span class="fx-vwrap"><span class="fx-vshield">${window.fxShield ? fxShield(15) : "✅"}</span><span>${t("موثّق", "Verified")}</span></span>` : t("غير موثّق", "Not verified")}</b></div>`
          + row(t("النوع", "Type"), p.accountType === "company" ? t("شركة", "Company") : p.accountType === "individual" ? t("فرد", "Individual") : "")
          + row(t("التخصصات", "Services"), svcs)
          + row(t("المنطقة", "Area"), [p.city, p.governorate].filter(Boolean).join("، "))
          + row(t("نبذة", "About"), p.bio || p.workField || "");
      } else if (p) {
        rows = row(t("اسم المستخدم", "Username"), p.piUsername ? "@" + p.piUsername : "");
      }
      if (isClient && peerId) {
        let revs = null;
        try { revs = await Store.listProviderReviews(peerId, 10); } catch (_) { revs = null; }
        if (revs === null) rows += `<div class="fx-peer-note">${t("التقييمات مش متاحة دلوقتي.", "Reviews are not available right now.")}</div>`;
        else if (!revs.length) rows += `<div class="fx-peer-row"><span>${t("التقييمات", "Reviews")}</span><b>${t("لسه مفيش تقييمات", "No reviews yet")}</b></div>`;
        else {
          const avg = revs.reduce((a, r) => a + Number(r.stars || 0), 0) / revs.length;
          rows += `<div class="fx-peer-row"><span>${t("التقييمات", "Reviews")}</span><b>⭐ ${avg.toFixed(1)} (${revs.length})</b></div>`
            + revs.slice(0, 5).map(r => `<div class="fx-peer-note" style="text-align:start">${"★".repeat(Number(r.stars) || 0)}${"☆".repeat(5 - (Number(r.stars) || 0))}${r.comment ? " — " + escH(r.comment) : ""}</div>`).join("")
            + `<div class="fx-peer-note">${t("التقييمات من عملاء أنهوا طلباتهم فعلاً.", "Reviews come only from customers with a completed booking.")}</div>`;
        }
      }
      if (!photo) rows += `<div class="fx-peer-note">${t("مفيش صورة شخصية مرفوعة لحد دلوقتي.", "No profile photo uploaded yet.")}</div>`;
      if (note) rows += `<div class="fx-peer-note">${note}</div>`;
      openModal(`<div class="fx-peer"><div class="fx-peer-top">${ava}<div><h3>${escH(name)}</h3><span>${isClient ? t("مقدم الخدمة", "Service provider") : t("العميل", "Client")}</span></div></div>${rows}
        <div class="fx-peer-note">${t("للعرض فقط. بيانات التواصل والعنوان مش بتظهر.", "View only. Contact details and address are never shown.")}</div>
        <button class="btn btn-ghost btn-block" id="fx-peer-x" type="button">${t("إغلاق", "Close")}</button></div>`);
      const x = document.getElementById("fx-peer-x"); if (x) x.onclick = () => closeModal();
    },

    // طول ما شاشة الشات مفتوحة: أي إشعار شات جديد للأوردر ده بيتعلّم مقروء أول ما يوصل (فرسالة جاية جوه المحادثة المفتوحة ما بتسيبش شارة).
    // بيقف لوحده لو الشاشة اتغيّرت. على الحي: مستمع لحظي على إشعارات المستخدم للأوردر ده. في demo: فحص كل 1.5 ثانية.
    _watchNotifs(me, orderId, demo) {
      this._stopWatch();
      const alive = () => !!document.getElementById("rc-box");
      const sweep = async () => { if (!alive()) { this._stopWatch(); return; } await Store.markChatRead(me, orderId); if (window.FX5) FX5.refresh(); };
      if (demo) {
        this._wt = setInterval(async () => {
          if (!alive()) { this._stopWatch(); return; }
          try { if ((await Store.myNotifications(me)).some(n => n.type === "chat" && !n.read && n.orderId === orderId)) await sweep(); } catch (_) {}
        }, 1500);
        return;
      }
      try {
        this._wu = db().collection("notifications").where("userId", "==", me).where("orderId", "==", orderId).onSnapshot(snap => {
          if (!alive()) { this._stopWatch(); return; }
          if (snap.docs.some(d => { const n = d.data(); return n.type === "chat" && n.read === false; })) sweep();
        }, () => {});
      } catch (_) {}
    },
    _stopWatch() {
      if (this._wu) { try { this._wu(); } catch (_) {} this._wu = null; }
      if (this._wt) { clearInterval(this._wt); this._wt = null; }
    },

    close() {
      this._stopWatch();
      if (unsubscribe) { try { unsubscribe(); } catch (_) {} unsubscribe = null; }
    },
  };
  window.RealChat = RealChat;

  // إعادة توجيه زر الشات الموجود (features.js بيحقنه) للشات الحقيقي
  setInterval(() => {
    const b = document.getElementById("fx-chat-btn");
    if (b && !b.dataset.rc) {
      b.dataset.rc = "1";
      const m = location.hash.match(/^#\/orderDetails\/(.+)$/);
      if (m) b.onclick = () => RealChat.open(decodeURIComponent(m[1]));
    }
  }, 1200);
})();
