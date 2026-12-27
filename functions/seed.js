/* ==========================================================================
   MARAVO — One-time Firestore Seed & First Admin Bootstrap Script
   Usage (after authenticating with `GOOGLE_APPLICATION_CREDENTIALS` or gcloud):
     cd functions && npm install
     node seed.js <ADMIN_USER_UID>
   ========================================================================== */

const admin = require('firebase-admin');

admin.initializeApp();
const db = admin.firestore();

const INITIAL_PRODUCTS = [
  {
    id: 'mrv-01',
    code: 'MRV-01',
    name: 'The Crimson Weave Complete Set',
    category: 'sets',
    price: 60000,
    fabric: 'Textured Waffle-Weave Cotton · 340 GSM',
    image: 'images/issue04-01.webp',
    description:
      'Three-piece relaxed half-sleeve tunic, wide-leg trousers, and matching structured cap tailored to your exact measurements.',
    active: true,
  },
  {
    id: 'mrv-02',
    code: 'MRV-02',
    name: 'Structured Crimson Cap & Tunic',
    category: 'headwear',
    price: 60000,
    fabric: 'Textured Waffle-Weave Cotton · 340 GSM',
    image: 'images/issue04-02.webp',
    description:
      'Deep crimson lattice weave tunic with concealed button placket and hand-blocked matching cap sized to your crown.',
    active: true,
  },
  {
    id: 'mrv-03',
    code: 'MRV-03',
    name: 'Concealed-Placket Kaftan Tunic',
    category: 'tops',
    price: 60000,
    fabric: 'Heavy Textured Cotton Blend · 340 GSM',
    image: 'images/issue04-03.webp',
    description:
      'Clean collarless neckline, extended shoulder line, deep side pockets, and crisp side vents.',
    active: true,
  },
  {
    id: 'mrv-04',
    code: 'MRV-04',
    name: 'Wide-Leg Lounge Tailored Set',
    category: 'sets',
    price: 60000,
    fabric: 'Textured Waffle-Weave Cotton · 340 GSM',
    image: 'images/issue04-04.webp',
    description:
      'Two-piece tunic and wide-leg trouser cut with generous seat and thigh ease.',
    active: true,
  },
  {
    id: 'mrv-05',
    code: 'MRV-05',
    name: 'Side-Vent Wide Trousers',
    category: 'trousers',
    price: 60000,
    fabric: 'Textured Waffle-Weave Cotton · 340 GSM',
    image: 'images/issue04-05.webp',
    description:
      'Straight-fall wide-leg trousers with pressed centre crease and deep double-turned hems.',
    active: true,
  },
  {
    id: 'mrv-06',
    code: 'MRV-06',
    name: 'Draped Half-Sleeve Tunic (Profile)',
    category: 'tops',
    price: 60000,
    fabric: 'Textured Waffle-Weave Cotton · 340 GSM',
    image: 'images/issue04-06.webp',
    description:
      'Wide-mouth elbow sleeve, balanced front-to-back hem drop, and reinforced side-slit bar tacks.',
    active: true,
  },
];

async function run() {
  const adminUid = process.argv[2];

  // Seed products
  const batch = db.batch();
  for (const prod of INITIAL_PRODUCTS) {
    const ref = db.collection('products').doc(prod.id);
    batch.set(
      ref,
      {
        ...prod,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  }

  // Seed public store settings
  batch.set(
    db.doc('settings/store'),
    {
      brand: 'MARAVO',
      workshopCity: 'lagos',
      phone: '+2348000000000',
      email: 'orders@maravo.com',
      freeShipThreshold: 250000,
      localFee: 4000,
      interstateFee: 8500,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  // Grant first admin privileges if UID was provided
  if (adminUid) {
    batch.set(
      db.doc(`admins/${adminUid}`),
      {
        role: 'superadmin',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    await admin.auth().setCustomUserClaims(adminUid, { admin: true });
    console.log(`Granted admin claim and admins/${adminUid} doc.`);
  }

  await batch.commit();
  console.log('Seeded 6 products and settings/store successfully.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
