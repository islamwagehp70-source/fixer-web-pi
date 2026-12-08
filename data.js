// كتالوج الخدمات والنصوص — منقول حرفيا من fixer-flutter-app:
// lib/features/services/data/service_catalog.dart + lib/core/localization/app_strings.dart

// آخر حل فقط لو config/global ما اتقراش: نفس قيمة الإنتاج الحالية (15%). القيمة الحقيقية بتتقرأ من config/global.
const COMMISSION_RATE = 0.15;
// وضع العرض (Firestore مقفول فيه): نفس قيمة config/global الحالية على الإنتاج — عمولة 15% ورسوم عميل 0.
// الافتراضي الحقيقي بيتقرأ من config/global عن طريق Store.getCommissionRate().
const DEMO_COMMISSION_RATE = 0.15;

// مؤقتًا للتجربة: سعر موحد 5π لكل الخدمات — للرجوع للأسعار الأصلية خلّي USE_FLAT_PRICE = false
const USE_FLAT_PRICE = true;
const FLAT_PRICE_PI = 0.001;

const SERVICE_CATALOG = [
  { key: "cleaningWorkers",     ar: "عاملات نظافة",          en: "Cleaning Workers",            icon: "🧹", basePrice: 150, isLive: true },
  { key: "plumbing",            ar: "سباكة",                 en: "Plumbing",                    icon: "🔧", basePrice: 200, isLive: true },
  { key: "electrical",          ar: "كهرباء",                en: "Electrical",                  icon: "💡", basePrice: 200, isLive: true },
  { key: "carpentry",           ar: "نجارة",                 en: "Carpentry",                   icon: "🪚", basePrice: 250, isLive: true },
  { key: "hvac",                ar: "تكييف وتبريد",          en: "AC & Cooling",                icon: "❄️", basePrice: 300, isLive: true },
  { key: "painting",            ar: "دهانات وديكور",         en: "Painting & Decor",            icon: "🎨", basePrice: 400, isLive: true },
  { key: "applianceRepair",     ar: "صيانة أجهزة كهربائية",  en: "Appliance Repair",            icon: "🔌", basePrice: 250, isLive: true },
  { key: "glassAluminum",       ar: "زجاج وألوميتال",        en: "Glass & Aluminum",            icon: "🪟", basePrice: 350, isLive: true },
  { key: "carpetCleaning",      ar: "تنظيف سجاد وموكيت",     en: "Carpet Cleaning",             icon: "🧶", basePrice: 200, isLive: true },
  { key: "facadeCleaning",      ar: "تنظيف واجهات وزجاج",    en: "Facade & Window Cleaning",    icon: "🏢", basePrice: 300, isLive: true },
  { key: "waterTankCleaning",   ar: "تنظيف خزانات",          en: "Water Tank Cleaning",         icon: "🛢️", basePrice: 250, isLive: true },
  { key: "pestControl",         ar: "مكافحة حشرات",          en: "Pest Control",                icon: "🐜", basePrice: 300, isLive: true },
  { key: "moving",              ar: "نقل وتركيب عفش",        en: "Moving & Furniture Assembly", icon: "🚚", basePrice: 500, isLive: true },
  { key: "gardenMaintenance",   ar: "صيانة حدائق",           en: "Garden Maintenance",          icon: "🌿", basePrice: 200, isLive: true },
  { key: "carWash",             ar: "غسيل سيارات منزلي",     en: "Home Car Wash",               icon: "🚗", basePrice: 100, isLive: true },
  { key: "emergencyPlumber",    ar: "سباك طوارئ ٢٤ ساعة",    en: "24h Emergency Plumber",       icon: "🚨", basePrice: 350, isLive: true },
  { key: "emergencyElectrician",ar: "كهربائي طوارئ ٢٤ ساعة", en: "24h Emergency Electrician",   icon: "⚡", basePrice: 350, isLive: true },
  { key: "locksmith",           ar: "نجار أقفال",            en: "Locksmith",                   icon: "🔑", basePrice: 200, isLive: true },
  // الست خدمات الجداد — بطلب المستخدم 29 نوف (صورهم من المستخدم نفسه)
  { key: "interiorDesign",      ar: "تصميم داخلي وديكور",    en: "Interior Design",             icon: "🛋️", basePrice: 600, isLive: true },
  { key: "elevators",           ar: "صيانة مصاعد",           en: "Elevator Maintenance",        icon: "🛗", basePrice: 500, isLive: true },
  { key: "cctv",                ar: "كاميرات مراقبة",        en: "Security Cameras",            icon: "📹", basePrice: 400, isLive: true },
  { key: "roofing",             ar: "عزل وإصلاح أسطح",       en: "Roofing & Waterproofing",     icon: "🏠", basePrice: 450, isLive: true },
  { key: "poolMaintenance",     ar: "صيانة حمامات سباحة",    en: "Pool Maintenance",            icon: "🏊", basePrice: 350, isLive: true },
  { key: "parquet",             ar: "تركيب وصيانة باركيه",   en: "Parquet Flooring",            icon: "🪵", basePrice: 400, isLive: true },
];

if (USE_FLAT_PRICE) SERVICE_CATALOG.forEach(s => { s.basePrice = FLAT_PRICE_PI; });

// ---------- ضمان المُنقذ (النص معتمد من المالك): زيارة تانية مجانية خلال 48 ساعة لو المشكلة رجعت ----------
function guaranteeHTML(extraStyle) {
  // الضمان بيظهر على Testnet بس: على mainnet الضمان مش شغال فعلياً، فالتطبيق ما يوعدش بيه (قرار الإخفاء 2026-12-05).
  if (!(window.FIXER_ENV && window.FIXER_ENV.sandbox === true)) return "";
  const ar = (localStorage.getItem("fixer_lang") || "ar") === "ar";
  const title = ar ? "ضمان المُنقذ" : "Fixer guarantee";
  const body = ar ? "زيارة تانية مجانية خلال 48 ساعة لو المشكلة رجعت." : "A free second visit within 48 hours if the problem returns.";
  return `<div class="fx-guarantee" role="note" style="display:flex;gap:10px;align-items:center;background:#E7F6EC;color:#14602d;border:1px solid #B5E3C5;border-radius:14px;padding:10px 12px;margin:0 0 12px;font-size:13px;line-height:1.6;${extraStyle || ""}"><span style="font-size:22px">🛡️</span><span><b>${title}:</b> ${body}</span></div>`;
}

// نفس منطق priceFor في التطبيق
function priceFor(specialtyKey) {
  const match = SERVICE_CATALOG.find(s => s.key === specialtyKey) ||
                (specialtyKey === "cleaning" ? SERVICE_CATALOG.find(s => s.key === "cleaningWorkers") : null);
  return match ? match.basePrice : 150;
}

function serviceByKey(key) {
  return SERVICE_CATALOG.find(s => s.key === key) || null;
}

// حساب إجمالي الطلب من نسبتين: عمولة الفني (بتتخصم من سعر الخدمة) ورسوم خدمة العميل (بتتضاف فوقه).
// النسبتين جايين من config/global عن طريق store.js، والدالة دي هي المصدر الوحيد للحساب
// عشان اللي العميل يشوفه في نافذة الطلب يساوي اللي بيتحفظ واللي بيتدفع بالظبط.
function orderTotals(base, commissionRate, customerFeeRate) {
  const r6 = v => Math.round((Number(v) || 0) * 1e6) / 1e6;
  const rate = Number(commissionRate) || 0;
  const feeRate = Number(customerFeeRate) || 0;
  const b = r6(base);
  const commission = r6(b * rate);
  const customerFee = r6(b * feeRate);
  return {
    base: b,
    commissionRate: rate,
    commission,
    customerFeeRate: feeRate,
    customerFee,
    total: r6(b + customerFee),
    providerNet: r6(b - commission),
  };
}

// مفاتيح الحالات — نفس statusKey في التطبيق
const ORDER_STATUSES = {
  statusPending:    { ar: "قيد الانتظار",  en: "Pending",     css: "st-pending" },
  statusInProgress: { ar: "جارٍ التنفيذ",  en: "In Progress", css: "st-progress" },
  statusCompleted:  { ar: "مكتمل",         en: "Completed",   css: "st-done" },
  statusCancelled:  { ar: "ملغية",         en: "Cancelled",   css: "st-cancel" },
};

const STR = {
  appTagline: "خدمات منزلية موثوقة — الدفع بعملة Pi",
  newOrder: "طلب جديد",
  reviewOrder: "راجع تفاصيل الطلب",
  orderUpdated: "تحديث الطلب",
  orderUpdatedBody: "تم تحديث حالة طلبك",
  paymentConfirm: "تأكيد الدفع",
  paymentConfirmBody: "تم تأكيد الدفع",
};
