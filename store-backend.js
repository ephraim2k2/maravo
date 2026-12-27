/* ==========================================================================
   MARAVO — Storefront Firebase + Paystack Bridge
   Loaded as an ES module on index.html.
   When firebase-config.js still contains placeholders, this module stays
   dormant so the storefront continues working cleanly in local demo mode.
   ========================================================================== */

import {
  FUNCTIONS_BASE_URL,
  PAYSTACK_PUBLIC_KEY,
  getFirebaseServices,
  isFirebaseConfigured,
  isPaystackConfigured,
} from './firebase-config.js';

export const MaravoBackend = {
  ready: false,
  services: null,

  async init() {
    if (!isFirebaseConfigured()) {
      this.ready = false;
      return false;
    }
    try {
      this.services = await getFirebaseServices();
      this.ready = Boolean(this.services);
      return this.ready;
    } catch (err) {
      console.warn('MaravoBackend init skipped:', err);
      this.ready = false;
      return false;
    }
  },

  async fetchActiveProducts() {
    if (!this.ready) return null;
    const { db, fsMod } = this.services;
    const q = fsMod.query(
      fsMod.collection(db, 'products'),
      fsMod.where('active', '==', true),
      fsMod.orderBy('code', 'asc')
    );
    const snap = await fsMod.getDocs(q);
    if (snap.empty) return null;
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  },

  async saveMeasurement(profile) {
    if (!this.ready) return null;
    const { db, fsMod } = this.services;
    const docRef = await fsMod.addDoc(fsMod.collection(db, 'measurements'), {
      ref: String(profile.ref || '').slice(0, 64),
      unit: profile.unit === 'in' ? 'in' : 'cm',
      fit: String(profile.fit || 'Relaxed').slice(0, 60),
      values: profile.values || {},
      fullName: String(profile.fullName || '').slice(0, 120),
      email: String(profile.email || '').slice(0, 200),
      notes: String(profile.notes || '').slice(0, 1000),
      createdAt: fsMod.serverTimestamp(),
    });
    return docRef.id;
  },

  async saveMessage({ name, email, phone, message }) {
    if (!this.ready) return null;
    const { db, fsMod } = this.services;
    const docRef = await fsMod.addDoc(fsMod.collection(db, 'messages'), {
      name: String(name || '').slice(0, 120),
      email: String(email || '').slice(0, 200),
      phone: String(phone || '').slice(0, 40),
      message: String(message || '').slice(0, 3000),
      read: false,
      createdAt: fsMod.serverTimestamp(),
    });
    return docRef.id;
  },

  canUsePaystack() {
    return (
      isFirebaseConfigured() &&
      isPaystackConfigured() &&
      !FUNCTIONS_BASE_URL.includes('YOUR_PROJECT_ID')
    );
  },

  async startPaystackCheckout({ clientName, email, phone, address, city, items, measurements }) {
    const res = await fetch(`${FUNCTIONS_BASE_URL}/initializePaystackTransaction`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clientName,
        email,
        phone,
        address,
        city,
        items,
        measurements,
        callbackUrl: window.location.href.split('#')[0],
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Could not start Paystack checkout.');
    }

    // Use Paystack Inline Popup if available; otherwise fall back to redirect URL
    if (typeof window.PaystackPop !== 'undefined' && data.accessCode) {
      return new Promise((resolve, reject) => {
        const paystack = new window.PaystackPop();
        paystack.resumeTransaction(data.accessCode, {
          onSuccess: async (transaction) => {
            try {
              const verified = await this.verifyPaystackPayment(transaction.reference || data.reference);
              resolve({ ...data, ...verified });
            } catch (err) {
              reject(err);
            }
          },
          onCancel: () => {
            reject(new Error('Payment cancelled. Your order has been saved as pending.'));
          },
        });
      });
    }

    // Redirect fallback
    if (data.authorizationUrl) {
      window.location.href = data.authorizationUrl;
      return { redirecting: true, ...data };
    }

    throw new Error('Paystack checkout URL was not returned.');
  },

  async verifyPaystackPayment(reference) {
    const res = await fetch(
      `${FUNCTIONS_BASE_URL}/verifyPaystackPayment?reference=${encodeURIComponent(reference)}`
    );
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Unable to verify payment.');
    }
    return data;
  },
};

// Expose cleanly to non-module app.js
window.MaravoBackend = MaravoBackend;
window.dispatchEvent(new CustomEvent('maravo:backend-loaded'));
