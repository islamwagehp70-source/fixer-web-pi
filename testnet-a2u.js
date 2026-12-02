// ---------------------------------------------------------------------------------------------
// TESTNET ONLY - standalone A2U test page. Not part of the main app, never linked from it.
//
// Flow: Pi Browser -> Pi.authenticate(["payments","wallet_address","username"]) -> POST the Pi
// access token to the testnet backend, which sends a tiny Test-Pi amount to this Pioneer's wallet.
//
// Hard stops:
//   - refuses to run on the mainnet hosts below;
//   - refuses to run when BACKEND_URL has not been set to the testnet backend;
//   - the backend itself answers 404 unless TESTNET_A2U_ENABLED=1.
// ---------------------------------------------------------------------------------------------
(function () {
  "use strict";

  // Set this to the backend deployment of the testnet-a2u branch. It must contain "testnet-a2u".
  var BACKEND_URL = "https://fixer-testnet-api.vercel.app";

  var BLOCKED_HOSTS = ["fixer-main.vercel.app", "fixer.app", "www.fixer.app"];

  // Scopes A2U needs: payments + wallet_address (Pi requires wallet_address for app_to_user).
  var SCOPES = ["payments", "wallet_address", "username"];
  var INIT_TIMEOUT_MS = 15000;
  var AUTH_TIMEOUT_MS = 45000;

  var el = {
    login: document.getElementById("login"),
    claim: document.getElementById("claim"),
    who: document.getElementById("who"),
    out: document.getElementById("out")
  };

  var accessToken = null;
  var username = "";

  function show(html) { el.out.innerHTML = html; }

  function kv(label, value) {
    if (!value) return "";
    return '<div class="kv"><b>' + label + "</b> " + String(value) + "</div>";
  }

  function fatal(message) {
    el.login.hidden = true;
    el.claim.hidden = true;
    show('<div class="bad">' + message + "</div>");
  }

  var host = String(location.hostname || "").toLowerCase();
  for (var i = 0; i < BLOCKED_HOSTS.length; i++) {
    if (host === BLOCKED_HOSTS[i]) {
      fatal("الصفحة دي للتيستنت بس، وممنوع تشتغل على نطاق التطبيق الأساسي.");
      return;
    }
  }
  if (BACKEND_URL.indexOf("testnet") === -1 || BACKEND_URL.indexOf("fixer-main") !== -1) {
    fatal("الباك إند بتاع التيستنت مش متظبط في الصفحة (BACKEND_URL).");
    return;
  }
  if (typeof Pi === "undefined") {
    fatal("مكتبة Pi مش محمّلة. افتح الصفحة من داخل Pi Browser.");
    return;
  }

  // Pi docs: you must settle the promise returned by Pi.init() before any other Pi SDK call.
  // A never-settling SDK call used to leave the button stuck on "بنسجل الدخول..." forever, so
  // every SDK call below is raced against a timer that reports exactly what did not answer.
  function withTimeout(promise, ms, timeoutMessage) {
    return new Promise(function (resolve, reject) {
      var done = false;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        reject(new Error(timeoutMessage));
      }, ms);
      Promise.resolve(promise).then(function (value) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(value);
      }, function (err) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        reject(err);
      });
    });
  }

  var initPromise = null;
  function ensureInit() {
    if (initPromise) return initPromise;
    var raw;
    try {
      raw = Pi.init({ version: "2.0", sandbox: false });
    } catch (e) {
      initPromise = Promise.reject(new Error(
        "Pi.init رفض يشتغل: " + (e && e.message ? e.message : "خطأ غير معروف")
      ));
      return initPromise;
    }
    initPromise = withTimeout(
      raw,
      INIT_TIMEOUT_MS,
      "مكتبة Pi ماردّتش على التهيئة (Pi.init) خلال " + (INIT_TIMEOUT_MS / 1000) + " ثانية. " +
      "اتأكد إن الصفحة مفتوحة من داخل Pi Browser، وإن رابط الصفحة هو نفس الرابط المسجّل للتطبيق في البورتال."
    );
    return initPromise;
  }

  function onIncompletePaymentFound(payment) {
    // A leftover incomplete payment must be reported to the backend that owns it; for this test
    // page we only surface it so the tester knows something is pending.
    show('<div class="bad">فيه عملية قديمة غير مكتملة: ' + String(payment && payment.identifier || "") + "</div>");
  }

  el.login.addEventListener("click", function () {
    el.login.disabled = true;
    el.login.textContent = "بنسجل الدخول...";
    show('<div class="kv"><b>الخطوة</b> بنجهز مكتبة Pi...</div>');

    ensureInit()
      .then(function () {
        show('<div class="kv"><b>الخطوة</b> بانتظار موافقتك في Pi Browser... (الصلاحيات: ' + SCOPES.join(", ") + ')</div>');
        var authCall;
        try {
          authCall = Pi.authenticate(SCOPES, onIncompletePaymentFound);
        } catch (e) {
          throw new Error("Pi.authenticate رفض يبدأ: " + (e && e.message ? e.message : "خطأ غير معروف"));
        }
        return withTimeout(
          authCall,
          AUTH_TIMEOUT_MS,
          "Pi.authenticate ماردّتش على الطلب خلال " + (AUTH_TIMEOUT_MS / 1000) + " ثانية، " +
          "والصلاحيات المطلوبة كانت: " + SCOPES.join(", ") + ". الأسباب المحتملة: " +
          "الصفحة مش مفتوحة على الرابط المسجّل للتطبيق في البورتال، أو نافذة الموافقة اتقفلت، " +
          "أو التطبيق مش مربوط بمحفظة فطلب wallet_address بيقف."
        );
      })
      .then(function (auth) {
        accessToken = auth && auth.accessToken ? auth.accessToken : null;
        username = (auth && auth.user && auth.user.username) || "";
        if (!accessToken) {
          throw new Error(
            "Pi رجّعت رد من غير accessToken. الرد اللي وصل: " +
            JSON.stringify(auth || {}).slice(0, 300)
          );
        }
        el.who.textContent = username ? "مسجل الدخول: @" + username : "مسجل الدخول";
        el.login.hidden = true;
        el.claim.hidden = false;
        show("");
      })
      .catch(function (err) {
        el.login.disabled = false;
        el.login.textContent = "تسجيل الدخول بـ Pi";
        show(
          '<div class="bad">فشل تسجيل الدخول: ' +
          (err && err.message ? err.message : "خطأ غير معروف") +
          "</div>" +
          kv("الصفحة", location.hostname + location.pathname) +
          kv("Pi SDK", typeof Pi === "undefined" ? "مش محمّل" : "محمّل")
        );
      });
  });

  el.claim.addEventListener("click", function () {
    if (!accessToken) { show('<div class="bad">سجل الدخول الأول.</div>'); return; }
    el.claim.disabled = true;
    el.claim.textContent = "بنرسل...";
    show("");
    fetch(BACKEND_URL.replace(/\/+$/, "") + "/testnet/a2u/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accessToken: accessToken })
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (body) {
          return { status: res.status, body: body || {} };
        });
      })
      .then(function (r) {
        var b = r.body;
        if (r.status === 200 && b.ok) {
          show(
            '<div class="ok">تم استلام Test-Pi.</div>' +
            kv("Payment", b.paymentId) +
            kv("Txid", b.txid) +
            kv("لمحفظتك", b.toAddress) +
            kv("الشبكة", b.network) +
            kv("الاتجاه", b.direction)
          );
          el.claim.hidden = true;
          return;
        }
        var messages = {
          not_found: "مسار الاختبار مقفول على السيرفر (TESTNET_A2U_ENABLED مش متظبط).",
          testnet_a2u_not_configured: "مفاتيح التيستنت مش متظبطة على السيرفر.",
          pi_backend_not_installed: "مكتبة pi-backend لسه مش متثبتة على السيرفر.",
          testnet_a2u_sdk_init_failed: "السيرفر مش قادر يهيئ مكتبة Pi. غالباً seed المحفظة غلط.",
          ledger_not_configured: "السيرفر مش متظبط على قاعدة البيانات.",
          already_paid: "الحساب ده استلم قبل كده.",
          payment_in_progress: "فيه عملية شغالة بالفعل لنفس الحساب، استنى شوية.",
          wrong_network: "السيرفر شاف إن العملية مش على Testnet فألغاها. مفيش حاجة اتحركت.",
          pi_verification_failed: "Pi رفضت التوكن. سجل دخول تاني.",
          a2u_failed: "فشلت العملية."
        };
        var msg = messages[b.error] || ("خطأ غير متوقع: " + (b.error || r.status));
        show('<div class="bad">' + msg + "</div>" + kv("Txid", b.txid) + kv("تفاصيل", b.details && (b.details.error || b.details.message)));
        el.claim.disabled = false;
        el.claim.textContent = "استلم Test-Pi";
      })
      .catch(function (err) {
        show('<div class="bad">مش قادر أوصل للسيرفر: ' + (err && err.message ? err.message : "خطأ شبكة") + "</div>");
        el.claim.disabled = false;
        el.claim.textContent = "استلم Test-Pi";
      });
  });
})();
