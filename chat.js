// مرحلة 5هـ: شات حقيقي بين العميل والفني (Firestore chats/{orderId}/messages)
// وضع العرض: ثريد محلي صريح من غير ردود وهمية. الوضع الحقيقي: مزامنة لحظية onSnapshot.
(function () {
  const t = (ar, en) => ((localStorage.getItem("fixer_lang") || "ar") === "ar" ? ar : en);
  const escH = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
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
          ${(typeof App !== "undefined" && App.avatarHTML) ? App.avatarHTML({ fullName: otherName }, "") : ""}
          <div><div class="order-title">${escH(otherName)}</div>
          <div class="meta" style="font-size:12px;color:#777">${demo ? t("شات تجريبي محلي", "Local demo chat") : t("شات مباشر", "Live chat")}</div></div>
        </div>
        <div class="fx-chat-box" id="rc-box"><div class="empty-state">${t("جارٍ التحميل…", "Loading…")}</div></div>
        <div class="fx-chat-input">
          <input id="rc-msg" placeholder="${t("اكتب رسالتك…", "Type your message…")}">
          <button class="btn btn-pi btn-sm" id="rc-send">➤</button>
        </div>`;
      document.getElementById("rc-back").onclick = () => { RealChat.close(); App.go("orderDetails", orderId); };

      let msgs = [];
      const render = () => {
        const box = document.getElementById("rc-box");
        if (!box) return;
        box.innerHTML = msgs.length ? msgs.map(m => {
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
          return;
        }
        try {
          await db().collection("chats").doc(orderId).collection("messages").add({
            senderId: me, text: v, createdAt: serverTimestamp(),
          });
          // المزامنة اللحظية هتعرض الرسالة
        } catch (e) { toast(t("الرسالة ما اتبعتتش: ", "Message not sent: ") + e.message, "err"); }
      };
      document.getElementById("rc-send").onclick = send;
      document.getElementById("rc-msg").addEventListener("keydown", e => { if (e.key === "Enter") send(); });
    },

    close() {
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
