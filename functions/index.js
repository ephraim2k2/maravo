/* ==========================================================================
   MARAVO — Firebase Cloud Functions v2 (Hardened Paystack + Firestore Backend)
   Secrets required before deploy:
     npx -y firebase-tools@latest functions:secrets:set PAYSTACK_SECRET_KEY
   ========================================================================== */

const crypto = require('node:crypto');
const admin = require('firebase-admin');
const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');

admin.initializeApp();
const db = admin.firestore();

const PAYSTACK_SECRET_KEY = defineSecret('PAYSTACK_SECRET_KEY');

const REGION = 'europe-west1';
const ALLOWED_ORIGINS = [
  'https://ephraim2k2.github.io',
  'http://localhost:5500',
  'http://127.0.0.1:5500',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5000',
];

const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

function isAllowedOrigin(origin) {
  if (!origin || typeof origin !== 'string') return false;
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  try {
    const parsed = new URL(origin);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname.endsWith('.vercel.app') ||
        parsed.hostname.endsWith('.web.app') ||
        parsed.hostname.endsWith('.firebaseapp.com'))
    );
  } catch {
    return false;
  }
}

function applyCors(req, res) {
  const origin = req.headers.origin;
  if (isAllowedOrigin(origin)) {
    res.set('Access-Control-Allow-Origin', origin);
  }
  res.set('Vary', 'Origin');
  res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.set('X-Content-Type-Options', 'nosniff');
}

function sanitizeCallbackUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return undefined;
  try {
    const parsed = new URL(rawUrl);
    if (isAllowedOrigin(parsed.origin)) {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

function cleanStr(val, maxLen) {
  return String(val ?? '').trim().slice(0, maxLen);
}

function generateOrderRef() {
  const now = new Date();
  const yy = String(now.getUTCFullYear()).slice(-2);
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `MRV-${yy}${mm}-${rand}`;
}

function computeDeliveryFee(subtotal, city, settings) {
  const freeThreshold = Number(settings?.freeShipThreshold ?? 250000);
  if (subtotal >= freeThreshold) return 0;

  const localFee = Number(settings?.localFee ?? 4000);
  const interstateFee = Number(settings?.interstateFee ?? 8500);
  const normalizedCity = String(city || '').toLowerCase();
  const localCity = String(settings?.workshopCity || 'lagos').toLowerCase();
  return normalizedCity.includes(localCity) ? localFee : interstateFee;
}

/**
 * POST /initializePaystackTransaction
 * - Enforces origin allowlist when Origin header is present.
 * - Strictly validates all inputs and item counts.
 * - Recomputes authoritative NGN prices + delivery fee from Firestore.
 * - Creates order in Firestore with status 'Pending' & paymentStatus 'awaiting_payment'.
 * - Initializes transaction on Paystack using secret key.
 */
exports.initializePaystackTransaction = onRequest(
  {
    region: REGION,
    secrets: [PAYSTACK_SECRET_KEY],
    maxInstances: 10,
    timeoutSeconds: 30,
  },
  async (req, res) => {
    applyCors(req, res);
    if (req.method === 'OPTIONS') return res.status(204).send('');
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    if (req.headers.origin && !isAllowedOrigin(req.headers.origin)) {
      return res.status(403).json({ error: 'Origin not allowed.' });
    }

    try {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const clientName = cleanStr(body.clientName, 120);
      const email = cleanStr(body.email, 200);
      const phone = cleanStr(body.phone, 40);
      const address = cleanStr(body.address, 300);
      const city = cleanStr(body.city, 100);
      const items = body.items;
      const safeCallbackUrl = sanitizeCallbackUrl(body.callbackUrl);

      if (!clientName || !email || !address || !city || phone.length < 7) {
        return res.status(400).json({ error: 'Name, email, valid phone number, delivery address, and city are required.' });
      }
      if (!EMAIL_RE.test(email)) {
        return res.status(400).json({ error: 'Please provide a valid email address.' });
      }
      if (!Array.isArray(items) || items.length === 0 || items.length > 30) {
        return res.status(400).json({ error: 'Order must include between 1 and 30 items.' });
      }

      const settingsSnap = await db.doc('settings/store').get();
      const settings = settingsSnap.exists ? settingsSnap.data() : {};

      const resolvedItems = [];
      let subtotal = 0;

      for (const rawItem of items) {
        const productId = cleanStr(rawItem?.id, 80);
        const qty = Math.floor(Number(rawItem?.qty));
        if (!productId || !/^[a-zA-Z0-9_-]+$/.test(productId)) {
          return res.status(400).json({ error: 'Invalid product ID.' });
        }
        if (!Number.isFinite(qty) || qty < 1 || qty > 20) {
          return res.status(400).json({ error: 'Item quantity must be between 1 and 20.' });
        }

        const prodSnap = await db.collection('products').doc(productId).get();
        if (!prodSnap.exists || prodSnap.data().active === false) {
          return res.status(404).json({ error: 'One of the selected garments is unavailable.' });
        }

        const prod = prodSnap.data();
        const unitPrice = Number(prod.price);
        if (!Number.isFinite(unitPrice) || unitPrice < 0) {
          return res.status(500).json({ error: 'Invalid product pricing configuration.' });
        }

        subtotal += unitPrice * qty;
        resolvedItems.push({
          id: productId,
          code: cleanStr(prod.code || productId.toUpperCase(), 40),
          name: cleanStr(prod.name, 160),
          color: cleanStr(rawItem.color || 'Default', 80),
          sizing: cleanStr(rawItem.sizing || 'Custom Measurements', 120),
          note: cleanStr(rawItem.note || '', 300),
          qty,
          price: unitPrice,
        });
      }

      const deliveryFee = computeDeliveryFee(subtotal, city, settings);
      const total = subtotal + deliveryFee;
      const amountInKobo = Math.round(total * 100);

      if (amountInKobo < 10000) {
        return res.status(400).json({ error: 'Order total is below the minimum payable amount.' });
      }

      // Sanitize optional measurement object
      let cleanMeasurements = null;
      if (body.measurements && typeof body.measurements === 'object') {
        const rawVals = body.measurements.values && typeof body.measurements.values === 'object'
          ? body.measurements.values
          : {};
        const cleanVals = {};
        for (const [k, v] of Object.entries(rawVals).slice(0, 15)) {
          if (/^[a-zA-Z]{2,20}$/.test(k)) {
            cleanVals[k] = cleanStr(v, 20);
          }
        }
        cleanMeasurements = {
          unit: body.measurements.unit === 'in' ? 'in' : 'cm',
          fit: cleanStr(body.measurements.fit || 'Relaxed', 60),
          values: cleanVals,
          notes: cleanStr(body.measurements.notes || '', 1000),
        };
      }

      const ref = generateOrderRef();

      await db.collection('orders').doc(ref).set({
        ref,
        clientName,
        email,
        phone,
        address,
        city,
        items: resolvedItems,
        subtotal,
        deliveryFee,
        total,
        currency: 'NGN',
        amountInKobo,
        status: 'Pending',
        paymentStatus: 'awaiting_payment',
        paystackReference: ref,
        measurements: cleanMeasurements,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      const secret = PAYSTACK_SECRET_KEY.value();
      const paystackRes = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secret}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          amount: amountInKobo,
          currency: 'NGN',
          reference: ref,
          ...(safeCallbackUrl ? { callback_url: safeCallbackUrl } : {}),
          metadata: {
            orderRef: ref,
            clientName,
            phone,
            city,
          },
        }),
      });

      const paystackData = await paystackRes.json();
      if (!paystackRes.ok || !paystackData.status) {
        await db.collection('orders').doc(ref).update({
          paymentStatus: 'init_failed',
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        return res.status(502).json({ error: 'Unable to initialize payment gateway.' });
      }

      return res.status(200).json({
        reference: ref,
        accessCode: paystackData.data.access_code,
        authorizationUrl: paystackData.data.authorization_url,
        subtotal,
        deliveryFee,
        total,
        currency: 'NGN',
      });
    } catch (err) {
      console.error('initializePaystackTransaction error:', err);
      return res.status(500).json({ error: 'Internal server error initializing payment.' });
    }
  }
);

/**
 * Atomic helper to mark an order paid inside a Firestore transaction,
 * preventing race conditions between webhook and client verify calls.
 */
async function markOrderPaidAtomically(ref, paidAmount, currency, channel, txId) {
  const orderRef = db.collection('orders').doc(ref);
  return db.runTransaction(async (t) => {
    const snap = await t.get(orderRef);
    if (!snap.exists) return { found: false, paid: false };

    const order = snap.data();
    const amountMatches =
      Number(paidAmount) === Number(order.amountInKobo) && String(currency) === 'NGN';

    if (!amountMatches) {
      if (order.paymentStatus !== 'paid') {
        t.update(orderRef, {
          paymentStatus: 'amount_mismatch',
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }
      return { found: true, paid: false, order };
    }

    if (order.paymentStatus !== 'paid') {
      t.update(orderRef, {
        status: 'Confirmed',
        paymentStatus: 'paid',
        paidAt: admin.firestore.FieldValue.serverTimestamp(),
        paystackChannel: channel ? cleanStr(channel, 60) : null,
        paystackTransactionId: txId ?? null,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }

    return { found: true, paid: true, order };
  });
}

/**
 * POST /paystackWebhook
 * Verifies HMAC SHA-512 signature using timingSafeEqual before updating Firestore.
 */
exports.paystackWebhook = onRequest(
  {
    region: REGION,
    secrets: [PAYSTACK_SECRET_KEY],
    maxInstances: 10,
    timeoutSeconds: 30,
  },
  async (req, res) => {
    if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

    const signature = req.headers['x-paystack-signature'];
    if (!signature || typeof signature !== 'string' || !req.rawBody) {
      return res.status(401).send('Missing signature');
    }

    const secret = PAYSTACK_SECRET_KEY.value();
    const expectedHash = crypto
      .createHmac('sha512', secret)
      .update(req.rawBody)
      .digest('hex');

    const sigBuf = Buffer.from(signature, 'utf8');
    const expBuf = Buffer.from(expectedHash, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return res.status(401).send('Invalid signature');
    }

    try {
      const event = req.body;
      if (event?.event === 'charge.success' && event?.data?.reference) {
        const ref = cleanStr(event.data.reference, 60);
        if (/^MRV-[A-Z0-9-]+$/i.test(ref)) {
          await markOrderPaidAtomically(
            ref,
            event.data.amount,
            event.data.currency,
            event.data.channel,
            event.data.id
          );
        }
      }
      return res.status(200).send('OK');
    } catch (err) {
      console.error('paystackWebhook error:', err);
      return res.status(500).send('Error');
    }
  }
);

/**
 * GET /verifyPaystackPayment?reference=MRV-XXXX-XXXXXX
 * Verifies payment directly against Paystack API and atomically updates Firestore.
 */
exports.verifyPaystackPayment = onRequest(
  {
    region: REGION,
    secrets: [PAYSTACK_SECRET_KEY],
    maxInstances: 10,
    timeoutSeconds: 20,
  },
  async (req, res) => {
    applyCors(req, res);
    if (req.method === 'OPTIONS') return res.status(204).send('');
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

    try {
      const ref = cleanStr(req.query.reference, 60);
      if (!ref || !/^MRV-[A-Z0-9-]+$/i.test(ref)) {
        return res.status(400).json({ error: 'Invalid reference.' });
      }

      const secret = PAYSTACK_SECRET_KEY.value();
      const verifyRes = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(ref)}`,
        { headers: { Authorization: `Bearer ${secret}` } }
      );
      const verifyData = await verifyRes.json();

      if (!verifyRes.ok || !verifyData.status || !verifyData.data) {
        return res.status(502).json({ error: 'Verification failed with Paystack.' });
      }

      const tx = verifyData.data;
      if (tx.status !== 'success') {
        return res.status(200).json({ reference: ref, paid: false, status: 'Pending' });
      }

      const result = await markOrderPaidAtomically(
        ref,
        tx.amount,
        tx.currency,
        tx.channel,
        tx.id
      );

      if (!result.found) {
        return res.status(404).json({ error: 'Order not found.' });
      }

      return res.status(200).json({
        reference: ref,
        paid: result.paid,
        status: result.paid ? 'Confirmed' : result.order.status,
        total: result.order.total,
        subtotal: result.order.subtotal,
        deliveryFee: result.order.deliveryFee,
      });
    } catch (err) {
      console.error('verifyPaystackPayment error:', err);
      return res.status(500).json({ error: 'Internal server error verifying payment.' });
    }
  }
);
