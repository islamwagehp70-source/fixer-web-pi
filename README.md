# FIXER × Pi — نسخة الويب لشبكة Pi Network

تطبيق ويب لخدمات الصيانة المنزلية (فيكسر) مخصص لـ Pi Browser:

- **تسجيل الدخول:** Pi Authentication فقط (مفيش إيميل/باسورد) — التزاما بقواعد إدراج Mainnet.
- **الدفع:** Pi فقط عبر Pi SDK، مع approve/complete من الباك إند (fixer-pi-backend).
- **البيانات:** نفس مشروع Firebase `fixer-83ee9` ونفس مخطط collections بتاع تطبيق Flutter
  (clients / providers / orders / notifications / reports).

## الملفات

| الملف | الوظيفة |
|---|---|
| `index.html` | هيكل التطبيق (RTL عربي) |
| `styles.css` | التصميم |
| `data.js` | كتالوج الخدمات والحالات — منقول حرفيا من التطبيق |
| `firebase-config.js` | إعدادات Firebase للويب (من `firebase_options.dart`) |
| `pi.js` | غلاف Pi SDK: دخول + مدفوعات |
| `store.js` | طبقة البيانات — نفس منطق `OrderRepository` و`NotificationRepository` |
| `app.js` | الشاشات والتوجيه |

## التشغيل

- ملفات ثابتة — أي استضافة static تكفي.
- `SANDBOX_MODE = true` في `pi.js` أثناء التطوير (Testnet). تتغير بعد تسجيل التطبيق في Pi Developer Portal.
- خارج Pi Browser يشتغل "وضع العرض" التجريبي ببيانات محلية (للتطوير فقط).
- `PI_BACKEND_URL` في `pi.js` يتحدد لما الباك إند يتستضاف.

## مصادر إعادة الاستخدام

- `fixer-flutter-app` — نموذج البيانات والكتالوج والعمولة (5%).
- `fixer-pi-backend.-` — مسار approve/complete للمدفوعات.
- `fixer-pi-sandbox` + `islamwagehp70-source.github.io` — تدفق Pi SDK المجرب.
- `fixer-admin-web` — أسلوب الواجهة (HTML/JS خفيف بدون أطر).
