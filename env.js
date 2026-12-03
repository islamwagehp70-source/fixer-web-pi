// TESTNET environment (branch testnet-a2u, deployed to fixer-testnet-web.vercel.app only).
// Never copy this file to mainnet-listing, and never copy the mainnet env.js here.
window.FIXER_ENV = {
  sandbox: true,                        // Pi Testnet / sandbox
  backendUrl: "https://fixer-testnet-api.vercel.app", // Testnet backend
  firebase: {
    apiKey: "AIzaSyBU8AKz8EsPbj-pyulWH20Eied6_qoYL18",
    authDomain: "fixer-83ee9.firebaseapp.com",
    projectId: "fixer-83ee9",
    storageBucket: "fixer-83ee9.firebasestorage.app",
    messagingSenderId: "575542427933",
    appId: "1:575542427933:web:b72acf8f198a285b56e1f4"
  }  // Testnet Firebase project (fixer-83ee9). Web config is public by design.
};
