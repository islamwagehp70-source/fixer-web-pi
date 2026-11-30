// Fail-closed guard (mainnet-listing only). If the environment is not fully configured for Mainnet,
// show a neutral screen and stop the page BEFORE any Firebase / Pi / payment script loads.
(function () {
  var E = window.FIXER_ENV;
  var bad = [];
  if (!E) bad.push("env");
  else {
    var f = E.firebase;
    if (!f || !f.projectId || !f.apiKey || !f.appId) bad.push("firebase-missing");
    else if (/fixer-83ee9/.test(JSON.stringify(f))) bad.push("firebase-staging");
    var b = String(E.backendUrl || "");
    if (!b) bad.push("backend-missing");
    else if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}/i.test(b) || /REPLACE|PLACEHOLDER|example/i.test(b)) bad.push("backend-placeholder");
    else if (/fixer-pi-backend\.vercel\.app/i.test(b)) bad.push("backend-staging");
  }
  window.FIXER_BLOCKED = bad;
  if (!bad.length) return;
  var ar = (localStorage.getItem("fixer_lang") || "ar") !== "en";
  document.write('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Fixer</title>' +
    '<body style="margin:0;background:#002048;color:#eef;font-family:Tajawal,Poppins,system-ui,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;text-align:center" dir="' + (ar ? "rtl" : "ltr") + '">' +
    '<div style="padding:24px;max-width:420px"><div style="font-size:22px;color:#F8B020;font-weight:700;margin-bottom:10px">' + (ar ? "المُنقذ" : "Fixer") + '</div>' +
    '<p>' + (ar ? "الخدمة غير متاحة حالياً. حاول لاحقاً." : "The service is not available right now. Please try again later.") + '</p>' +
    '<p style="font-size:14px"><a style="color:#F8B020" href="privacy.html">' + (ar ? "سياسة الخصوصية" : "Privacy Policy") + '</a> · <a style="color:#F8B020" href="terms.html">' + (ar ? "شروط الاستخدام" : "Terms of Use") + '</a></p></div></body>');
  document.close();
  window.stop();
})();
