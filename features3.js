// مرحلة 6: خريطة حقيقية (Leaflet + OpenStreetMap) في شاشة تفاصيل الطلب
// تعرض موقع العميل (لو شارك موقعه) وموقع الفني. في وضع العرض موقع الفني تقريبي ثابت.
(function () {
  const t = (ar, en) => ((localStorage.getItem("fixer_lang") || "ar") === "ar" ? ar : en);
  const escH = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const SUEZ = [29.9668, 32.5498];

  const css = document.createElement("style");
  css.textContent = `
    .fx3-map-card { margin: 0 0 14px; }
    .fx3-pin-dot { width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center;
      justify-content: center; font-size: 16px; border: 2.5px solid #fff;
      box-shadow: 0 6px 14px rgba(2,32,72,.35); }
    .leaflet-container { font-family: inherit; direction: ltr; }`;
  document.head.appendChild(css);

  function userLoc() {
    try {
      const j = JSON.parse(localStorage.getItem("fixer_loc") || "null");
      if (j && typeof j.lat === "number" && typeof j.lon === "number") return [j.lat, j.lon];
    } catch (_) { /* ignore */ }
    return null;
  }

  function providerLoc(o) {
    if (o && typeof o.providerLat === "number" && typeof o.providerLon === "number") return [o.providerLat, o.providerLon];
    if (o && o.providerId) {
      // إحداثيات تجريبية ثابتة مشتقة من رقم الفني حوالين موقع العميل أو مركز السويس
      let h = 0;
      for (const ch of String(o.providerId)) h = (h * 31 + ch.charCodeAt(0)) % 997;
      const c = userLoc() || SUEZ;
      return [c[0] + ((h % 17) - 8) * 0.004, c[1] + (((h * 7) % 17) - 8) * 0.004];
    }
    return null;
  }

  function pin(color, glyph) {
    return L.divIcon({
      className: "fx3-pin",
      html: `<div class="fx3-pin-dot" style="background:${color}">${glyph}</div>`,
      iconSize: [34, 34],
      iconAnchor: [17, 17],
    });
  }

  async function maybeMap() {
    if (typeof L === "undefined") return;
    if (document.getElementById("fx3-map")) return;
    const m = location.hash.match(/^#\/orderDetails\/(.+)$/);
    if (!m) return;
    if (document.querySelector(".fx-chat-head, .fx-chat-box")) return; // جوّه الشات — متضيفش الخريطة
    const o = await Store.getOrder(decodeURIComponent(m[1]));
    if (!o) return;
    if (!location.hash.includes("/orderDetails/")) return;
    const screen = document.getElementById("screen");
    if (!screen || document.getElementById("fx3-map")) return;
    const client = userLoc();
    const prov = providerLoc(o);
    if (!client && !prov) return;

    const wrap = document.createElement("div");
    wrap.className = "card fx3-map-card";
    wrap.innerHTML = `
      <div class="order-title" style="margin-bottom:8px">🗺️ ${t("الخريطة", "Map")}</div>
      <div id="fx3-map" style="height:220px;border-radius:14px;overflow:hidden"></div>
      <div style="font-size:12px;color:#8A97AB;margin-top:8px">${client
        ? t("موقعك وموقع الفني على الخريطة", "Your location and the technician on the map")
        : t("موقع الفني التقريبي — شارك موقعك عشان تشوفه قدامك", "Approximate technician location — share your location to see it on the map")}</div>`;
    const backBtn = document.getElementById("back");
    if (backBtn) backBtn.after(wrap); else screen.prepend(wrap);

    const map = L.map("fx3-map", { zoomControl: false }).setView(prov || client, 14);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    if (prov) L.marker(prov, { icon: pin("#002048", "🔧") }).addTo(map).bindTooltip(escH(o.providerName || t("الفني", "Technician")));
    if (client) L.marker(client, { icon: pin("#E89800", "📍") }).addTo(map).bindTooltip(t("أنت", "You"));
    if (prov && client) map.fitBounds([prov, client], { padding: [40, 40] });
  }

  let timer = null;
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(maybeMap, 300);
  }

  window.addEventListener("load", () => {
    const screen = document.getElementById("screen") || document.body;
    new MutationObserver(schedule).observe(screen, { childList: true, subtree: true });
    window.addEventListener("hashchange", schedule);
    schedule();
  });
  window.FixerMap = { refresh: maybeMap };
})();
