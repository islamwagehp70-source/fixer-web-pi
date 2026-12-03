// Fail-closed guard (TESTNET branch only, testnet-a2u). Inverse of the mainnet guard: if the environment is not
// the Testnet one (sandbox, testnet backend, fixer-83ee9), show a neutral screen and stop BEFORE any
// Firebase / Pi / payment script loads. Never copy this file to mainnet-listing.
(function () {
  var E = window.FIXER_ENV;
  var bad = [];
  if (!E) bad.push("env");
  else {
    var f = E.firebase;
    if (!f || !f.projectId || !f.apiKey || !f.appId) bad.push("firebase-missing");
    else if (f.projectId !== "fixer-83ee9" || /fixer-mainnet/.test(JSON.stringify(f))) bad.push("firebase-not-testnet");
    var b = String(E.backendUrl || "");
    if (!b) bad.push("backend-missing");
    else if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}/i.test(b) || /REPLACE|PLACEHOLDER|example/i.test(b)) bad.push("backend-placeholder");
    else if (!/fixer-testnet-api\.vercel\.app/i.test(b)) bad.push("backend-not-testnet");
  }
  if (E && E.sandbox !== true) bad.push("sandbox-off");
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
