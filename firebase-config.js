/* ==========================================================================
   MARAVO — Shared Firebase + Paystack Client Configuration
   Replace the placeholder values below with your real Firebase web app config
   (from `npx -y firebase-tools@latest apps:sdkconfig WEB <APP_ID>` or the
   Firebase Console → Project Settings → General → Your apps).
   ========================================================================== */

export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyAxBEwKP_Fqh2n-s6lW_B0NjvZPEWA4fZU',
  authDomain: 'maravo-134ad.firebaseapp.com',
  projectId: 'maravo-134ad',
  storageBucket: 'maravo-134ad.firebasestorage.app',
  messagingSenderId: '615697416725',
  appId: '1:615697416725:web:bc3b4692b9c1e2c80a441c',
  measurementId: 'G-XM90ZK2HBJ',
};

// Public Paystack key (pk_test_... for testing, pk_live_... for live orders).
// NEVER put your Paystack secret key (sk_...) in frontend code — it belongs
// in Firebase Functions secrets (`PAYSTACK_SECRET_KEY`).
export const PAYSTACK_PUBLIC_KEY = 'pk_test_YOUR_PAYSTACK_PUBLIC_KEY';

// Base URL of your deployed Cloud Functions (active once deployed on Blaze plan)
export const FUNCTIONS_BASE_URL = 'https://europe-west1-maravo-134ad.cloudfunctions.net';

export function isFirebaseConfigured() {
  return (
    FIREBASE_CONFIG.apiKey &&
    !FIREBASE_CONFIG.apiKey.startsWith('YOUR_') &&
    FIREBASE_CONFIG.projectId &&
    !FIREBASE_CONFIG.projectId.startsWith('YOUR_')
  );
}

export function isPaystackConfigured() {
  return (
    Boolean(PAYSTACK_PUBLIC_KEY) &&
    !PAYSTACK_PUBLIC_KEY.includes('YOUR_PAYSTACK')
  );
}

let cachedServices = null;

/**
 * Lazily loads the Firebase Modular SDK (v11) from Google's CDN only when
 * real credentials are configured, so the storefront stays fast in demo mode.
 */
export async function getFirebaseServices() {
  if (!isFirebaseConfigured()) return null;
  if (cachedServices) return cachedServices;

  const CDN = 'https://www.gstatic.com/firebasejs/11.0.2';
  const [
    { initializeApp, getApps },
    authMod,
    fsMod,
    storageMod,
  ] = await Promise.all([
    import(`${CDN}/firebase-app.js`),
    import(`${CDN}/firebase-auth.js`),
    import(`${CDN}/firebase-firestore.js`),
    import(`${CDN}/firebase-storage.js`),
  ]);

  const app = getApps().length ? getApps()[0] : initializeApp(FIREBASE_CONFIG);
  cachedServices = {
    app,
    auth: authMod.getAuth(app),
    db: fsMod.getFirestore(app),
    storage: storageMod.getStorage(app),
    authMod,
    fsMod,
    storageMod,
  };
  return cachedServices;
}
