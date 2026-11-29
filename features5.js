// عدّاد رسائل الشات غير المقروءة على تبويب الشات (للعميل) / الطلبات الواردة (للفني، لأن الفني ملوش تبويب شات).
// بيتحسب من إشعارات type=chat غير المقروءة (طلب واحد = إشعار واحد). تحديث كل 60 ثانية والتبويب ظاهر.
(function () {
  const css = document.createElement("style");
  css.textContent = `#main-nav button { position: relative; }
  .fx5-badge { position: absolute; top: 2px; inset-inline-end: 8px; min-width: 18px; height: 18px; padding: 0 5px; box-sizing: border-box;
    border-radius: 9px; background: #F8B020; color: #002048; font: 800 11px/18px Poppins, Tajawal, sans-serif; text-align: center;
    box-shadow: 0 0 0 2px #002048; pointer-events: none; }`;
  document.head.appendChild(css);
  let busy = false;
  async function refresh() {
    if (busy || typeof App === "undefined" || !App.user || App.user.visitor || !App.user.uid) return;
    busy = true;
    try {
      const n = await Store.unreadChatOrders(App.user.uid);
      const isProv = localStorage.getItem("fixer_role") === "provider";
      const btn = document.querySelector('#main-nav button[data-r="' + (isProv ? "incoming" : "chats") + '"]');
      document.querySelectorAll(".fx5-badge").forEach(e => e.remove());
      if (btn && n > 0) {
        const b = document.createElement("span");
        b.className = "fx5-badge"; b.textContent = n > 9 ? "9+" : String(n);
        b.setAttribute("aria-label", n + " unread");
        btn.appendChild(b);
      }
    } catch (_) {} finally { busy = false; }
  }
  if (typeof App !== "undefined" && typeof App.renderShell === "function") {
    const orig = App.renderShell.bind(App);
    App.renderShell = function () { const r = orig.apply(this, arguments); setTimeout(refresh, 400); return r; };
  }
  setInterval(() => { if (!document.hidden) refresh(); }, 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
  window.FX5 = { refresh };
})();
