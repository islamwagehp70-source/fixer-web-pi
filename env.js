// Mainnet environment switch (branch mainnet-listing only). Edit only these values.
// REPLACE_ME values must be filled before this deployment goes live.
window.FIXER_ENV = {
  sandbox: false,                       // false = Pi Mainnet
  backendUrl: "https://fixer-main-api.vercel.app", // Mainnet backend (has the Mainnet PI_API_KEY), e.g. https://xxx.vercel.app
  firebase: {
    apiKey: "AIzaSyBdmUtyKDgM16ZMR0GWgShp9I-c55WnG0o",
    authDomain: "fixer-mainnet.firebaseapp.com",
    projectId: "fixer-mainnet",
    storageBucket: "fixer-mainnet.firebasestorage.app",
    messagingSenderId: "139651420873",
    appId: "1:139651420873:web:2c585c7a4bda498fb4f318"
  }  // separate Mainnet project. Use null to fall back to the staging project (fixer-83ee9).
};
