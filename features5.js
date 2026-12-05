// عدّاد رسائل الشات غير المقروءة على تبويب الشات (للعميل) / الطلبات الواردة (للفني، لأن الفني ملوش تبويب شات).
// بيتحسب من إشعارات type=chat غير المقروءة (طلب واحد = إشعار واحد). تحديث كل 60 ثانية والتبويب ظاهر.
(function () {
  const css = document.createElement("style");
  css.textContent = `#main-nav button { position: relative; }
  .fx5-badge { position: absolute; top: 2px; inset-inline-end: 8px; min-width: 18px; height: 18px; padding: 0 5px; box-sizing: border-box;
    border-radius: 9px; background: #F8B020; color: #002048; font: 800 11px/18px Poppins, Tajawal, sans-serif; text-align: center;
    box-shadow: 0 0 0 2px #002048; pointer-events: none; }
  .fx5-badge.fx5-badge-red { background: #E5322D; color: #fff; box-shadow: 0 0 0 2px #fff; }`;
  document.head.appendChild(css);
  const fmt = n => (n > 99 ? "99+" : String(n)); // العدد الحقيقي لحد 99
  let busy = false, again = false;
  async function refresh() {
    if (typeof App === "undefined" || !App.user || App.user.visitor || !App.user.uid) return;
    if (busy) { again = true; return; } // طلب تحديث جه أثناء تحديث شغال: نعيده بعده (ما يضيعش)
    busy = true;
    try {
      const n = await Store.unreadChatOrders(App.user.uid);
      const btn = document.querySelector('#main-nav button[data-r="' + "chats" + '"]');
      document.querySelectorAll(".fx5-badge").forEach(e => e.remove());
      if (btn && n > 0) {
        const b = document.createElement("span");
        b.className = "fx5-badge"; b.textContent = fmt(n);
        b.setAttribute("aria-label", n + " unread");
        btn.appendChild(b);
      }
      // ملاحظة 3: شارة على "طلباتي" طول ما فيه طلب متسجلش دفعه
      const obtn = document.querySelector('#main-nav button[data-r="orders"]');
      if (obtn) {
        const list = await Store.myOrders(App.user.uid);
        const weekAgo = Date.now() - 7 * 24 * 3600 * 1000; // الشارة بتعدّ طلبات آخر 7 أيام بس (النقطة الحمراء على كل طلب بتفضل زي ما هي)
        const unpaid = list.filter(o => !o.isPaid && o.statusKey !== "statusCancelled" && Store._ms(o.createdAt) >= weekAgo).length;
        const ob = obtn.querySelector(".fx5-badge-red");
        if (unpaid > 0) {
          const badge = ob || document.createElement("span");
          badge.className = "fx5-badge fx5-badge-red";
          badge.textContent = fmt(unpaid);
          badge.setAttribute("aria-label", unpaid + " unpaid");
          if (!ob) obtn.appendChild(badge);
        } else if (ob) ob.remove();
      }
    } catch (_) {} finally { busy = false; if (again) { again = false; setTimeout(refresh, 0); } }
  }
  if (typeof App !== "undefined" && typeof App.renderShell === "function") {
    const orig = App.renderShell.bind(App);
    App.renderShell = function () { const r = orig.apply(this, arguments); setTimeout(refresh, 400); return r; };
  }
  // تحديث الشارات عند كل تنقل بين الشاشات
  if (typeof App !== "undefined" && typeof App.go === "function") {
    const origGo = App.go.bind(App);
    App.go = function () { const r = origGo.apply(this, arguments); setTimeout(refresh, 250); return r; };
  }
  setInterval(() => { if (!document.hidden) refresh(); }, 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
  window.FX5 = { refresh };
})();
