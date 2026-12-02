// إعدادات Firebase للويب — مشروع mainnet (fixer-mainnet)، نفس قيم env.js في التطبيق الأساسي.
// دي مفاتيح عامة بتوصل للمتصفح أصلاً — مفيش أي سر هنا. الدخول إيميل/باسورد + مستند admins/{uid}.
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBdmUtyKDgM16ZMR0GWgShp9I-c55WnG0o",
  appId: "1:139651420873:web:2c585c7a4bda498fb4f318",
  messagingSenderId: "139651420873",
  projectId: "fixer-mainnet",
  authDomain: "fixer-mainnet.firebaseapp.com",
  storageBucket: "fixer-mainnet.firebasestorage.app"
};

// وضع التطوير المحلي: بدون Pi Browser وبدون Firestore (بيانات تجريبية في الذاكرة)
// يتحول تلقائيا لـ false داخل Pi Browser أو عند نجاح الاتصال بفايربيز
let DEMO_MODE = false;

let _db = null;
function initFirebase() {
  try {
    if (typeof firebase !== "undefined" && !firebase.apps.length) {
      firebase.initializeApp(FIREBASE_CONFIG);
    }
    if (typeof firebase !== "undefined") {
      _db = firebase.firestore();
      return true;
    }
  } catch (e) {
    console.warn("تعذر تهيئة Firebase:", e);
  }
  return false;
}

function db() { return _db; }
function serverTimestamp() {
  return firebase.firestore.FieldValue.serverTimestamp();
}
