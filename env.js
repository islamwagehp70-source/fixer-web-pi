// Mainnet environment switch (branch mainnet-listing only). Edit these 3 values, nothing else.
// REPLACE_ME values must be filled before this deployment goes live.
window.FIXER_ENV = {
  sandbox: false,                       // false = Pi Mainnet
  backendUrl: "REPLACE_ME_MAINNET_BACKEND_URL", // Mainnet backend (has the Mainnet PI_API_KEY), e.g. https://xxx.vercel.app
  firebase: null                        // null = same Firebase project as staging (fixer-83ee9). Or paste a separate project's web config object.
};
