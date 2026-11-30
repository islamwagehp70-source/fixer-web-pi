// إعدادات Firebase للويب — من lib/firebase_options.dart في ريبو fixer-flutter-app (نفس مشروع fixer-83ee9)
const FIREBASE_CONFIG = (window.FIXER_ENV && window.FIXER_ENV.firebase) || {
  apiKey: "AIzaSyBU8AKz8EsPbj-pyulWH20Eied6_qoYL18",
  appId: "1:575542427933:web:b72acf8f198a285b56e1f4",
  messagingSenderId: "575542427933",
  projectId: "fixer-83ee9",
  authDomain: "fixer-83ee9.firebaseapp.com",
  storageBucket: "fixer-83ee9.firebasestorage.app",
  measurementId: "G-EE9YC83CR7"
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
