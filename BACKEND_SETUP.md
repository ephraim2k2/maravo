# Maravo Backend Setup Guide (Firebase + Paystack)

Your backend files are built and ready in this repository:
- `firebase.json` — Firebase project config (Firestore, Storage, Functions, Hosting)
- `firestore.rules` — Production-grade Security Rules (admin-only orders/PII, strict validation on guest measurements & contact messages, payment integrity)
- `firestore.indexes.json` — Composite Firestore indexes
- `storage.rules` — Image upload rules (admin-only writes under `/products/`, public reads)
- `firebase-config.js` — Shared frontend config (stays in safe local demo mode until real keys are pasted)
- `store-backend.js` — Storefront Firebase + Paystack bridge
- `admin-backend.js` — Admin Auth + Firestore + Storage bridge
- `functions/index.js` — Cloud Functions v2 (`initializePaystackTransaction`, `paystackWebhook`, `verifyPaystackPayment`)
- `functions/seed.js` — One-time script to seed products, store settings, and grant the first admin user

---

## 1. Create / Connect Your Firebase Project

```bash
# Sign in to Firebase CLI
npx -y firebase-tools@latest login

# Option A: Create a new project (replace with a unique ID)
npx -y firebase-tools@latest projects:create maravo-clothing --display-name "Maravo Bespoke"

# Switch active project
npx -y firebase-tools@latest use maravo-clothing
```

Enable **Authentication (Email/Password)**, **Cloud Firestore**, **Firebase Storage**, and upgrade to the **Blaze plan** (required for Cloud Functions & outbound Paystack API calls).

---

## 2. Paste Your Keys into `firebase-config.js`

```bash
# Create a Web App and grab its SDK config
npx -y firebase-tools@latest apps:create web maravo-web
npx -y firebase-tools@latest apps:sdkconfig WEB <APP_ID>
```

Paste the returned values into `firebase-config.js`:
- `FIREBASE_CONFIG`
- `PAYSTACK_PUBLIC_KEY` (`pk_test_...` while testing, `pk_live_...` when going live)
- `FUNCTIONS_BASE_URL` (printed after deploying functions in Step 4, e.g. `https://europe-west1-maravo-clothing.cloudfunctions.net`)

---

## 3. Set Your Paystack Secret Key

Never put your Paystack **secret** key (`sk_...`) in frontend files. Store it as a Firebase Functions secret:

```bash
npx -y firebase-tools@latest functions:secrets:set PAYSTACK_SECRET_KEY
```

---

## 4. Install Dependencies & Deploy Backend

```bash
cd functions && npm install && cd ..
npx -y firebase-tools@latest deploy --only firestore:rules,firestore:indexes,storage,functions
```

After deployment, note the function URLs printed by Firebase CLI and update `FUNCTIONS_BASE_URL` in `firebase-config.js`.

---

## 5. Seed Products & Create Your First Admin User

1. In Firebase Console → **Authentication → Users**, create your admin account (email + password) and copy its **UID**.
2. Run the seed script once:

```bash
cd functions
node seed.js <YOUR_ADMIN_UID>
```

This creates the 6 initial outfits in `products/`, creates `settings/store`, and grants admin access to your UID.

---

## 6. Configure Paystack Webhook

In **Paystack Dashboard → Settings → API Keys & Webhooks**, set the **Webhook URL** to:

```
https://europe-west1-<YOUR_PROJECT_ID>.cloudfunctions.net/paystackWebhook
```

Every successful card, bank transfer, or USSD payment will be verified server-side via HMAC SHA-512 and automatically mark the order **Confirmed / Paid** inside Firestore and `admin.html`.
