/* ==========================================================================
   MARAVO — Admin Firebase Auth + Firestore + Storage Bridge (Hardened)
   Verifies that the signed-in user actually holds admin privileges
   (custom claim `admin: true` OR membership document `admins/{uid}`)
   before allowing access to the admin interface.
   ========================================================================== */

import { getFirebaseServices, isFirebaseConfigured } from './firebase-config.js';

const AdminBackend = {
  configured: false,
  services: null,
  user: null,

  async checkAdmin(user) {
    if (!user) return { ok: false, reason: 'Not signed in.' };
    try {
      const tokenResult = await user.getIdTokenResult(true);
      if (tokenResult?.claims?.admin === true) return { ok: true };
      const { db, fsMod } = this.services;
      const snap = await fsMod.getDoc(fsMod.doc(db, 'admins', user.uid));
      if (snap.exists()) return { ok: true };
      return { ok: false, reason: `No admin record found for UID ${user.uid}` };
    } catch (err) {
      console.error('Admin verification error:', err);
      return {
        ok: false,
        reason: err?.code === 'permission-denied'
          ? `Access denied: UID ${user.uid} is not listed in Firestore /admins.`
          : `Verification error (${err?.code || 'unknown'}): ${err?.message || 'Check connection.'}`,
      };
    }
  },

  async init({ onAuthChange }) {
    if (!isFirebaseConfigured()) {
      this.configured = false;
      onAuthChange?.({ configured: false, user: null });
      return;
    }

    this.configured = true;
    this.services = await getFirebaseServices();
    const { auth, authMod } = this.services;

    authMod.onAuthStateChanged(auth, async (user) => {
      if (!user) {
        this.user = null;
        onAuthChange?.({ configured: true, user: null });
        return;
      }

      const check = await this.checkAdmin(user);
      if (!check.ok) {
        await authMod.signOut(auth);
        this.user = null;
        onAuthChange?.({
          configured: true,
          user: null,
          error: check.reason,
        });
        return;
      }

      this.user = user;
      onAuthChange?.({ configured: true, user });
    });
  },

  async signIn(email, password) {
    const { auth, authMod } = this.services;
    const cred = await authMod.signInWithEmailAndPassword(auth, email, password);
    const check = await this.checkAdmin(cred.user);
    if (!check.ok) {
      await authMod.signOut(auth);
      throw new Error(check.reason);
    }
    return cred.user;
  },

  async signOut() {
    const { auth, authMod } = this.services;
    await authMod.signOut(auth);
  },

  async loadCollection(name, orderField = null) {
    const { db, fsMod } = this.services;
    const ref = fsMod.collection(db, name);
    const q = orderField ? fsMod.query(ref, fsMod.orderBy(orderField, 'desc')) : ref;
    const snap = await fsMod.getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      if (data.createdAt?.toDate) {
        data.createdAt = data.createdAt.toDate().toISOString();
      }
      return { id: d.id, ...data };
    });
  },

  async updateOrderStatus(ref, status) {
    const { db, fsMod } = this.services;
    await fsMod.updateDoc(fsMod.doc(db, 'orders', ref), {
      status,
      updatedAt: fsMod.serverTimestamp(),
    });
  },

  async deleteDocById(col, id) {
    const { db, fsMod } = this.services;
    await fsMod.deleteDoc(fsMod.doc(db, col, id));
  },

  async saveProduct(product) {
    const { db, fsMod } = this.services;
    const id = product.id;
    const payload = { ...product, updatedAt: fsMod.serverTimestamp() };
    delete payload.id;
    await fsMod.setDoc(fsMod.doc(db, 'products', id), payload, { merge: true });
    return id;
  },

  async uploadProductImage(file, productCode) {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
    if (!allowed.includes(file.type)) {
      throw new Error('Only JPG, PNG, WebP, or AVIF images are allowed.');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Image must be smaller than 5 MB.');
    }
    const { storage, storageMod } = this.services;
    const safeName = `${String(productCode || 'product').toLowerCase().replace(/[^a-z0-9-]/g, '')}-${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '')}`;
    const storageRef = storageMod.ref(storage, `products/${safeName}`);
    await storageMod.uploadBytes(storageRef, file, { contentType: file.type });
    return storageMod.getDownloadURL(storageRef);
  },

  async toggleMessageRead(id, read) {
    const { db, fsMod } = this.services;
    await fsMod.updateDoc(fsMod.doc(db, 'messages', id), { read });
  },

  async saveSettings(settings) {
    const { db, fsMod } = this.services;
    await fsMod.setDoc(
      fsMod.doc(db, 'settings', 'store'),
      { ...settings, updatedAt: fsMod.serverTimestamp() },
      { merge: true }
    );
  },

  async loadSettings() {
    const { db, fsMod } = this.services;
    const snap = await fsMod.getDoc(fsMod.doc(db, 'settings', 'store'));
    return snap.exists() ? snap.data() : null;
  },

  async listAdmins() {
    const { db, fsMod } = this.services;
    const snap = await fsMod.getDocs(fsMod.collection(db, 'admins'));
    return snap.docs.map((d) => {
      const data = d.data();
      if (data.createdAt?.toDate) data.createdAt = data.createdAt.toDate().toISOString();
      return { uid: d.id, ...data };
    });
  },

  /**
   * Creates a new Firebase Auth account using an isolated secondary app
   * instance so the currently signed-in superadmin stays logged in, then
   * writes /admins/{uid} using the primary admin session.
   */
  async createAdminAccount({ name, email, password, role = 'admin' }) {
    const { db, fsMod, authMod } = this.services;
    const CDN = 'https://www.gstatic.com/firebasejs/11.0.2';
    const [{ initializeApp, getApps }, { FIREBASE_CONFIG }] = await Promise.all([
      import(`${CDN}/firebase-app.js`),
      import('./firebase-config.js'),
    ]);

    const existing = getApps().find((a) => a.name === 'adminCreator');
    const secondaryApp = existing || initializeApp(FIREBASE_CONFIG, 'adminCreator');
    const secondaryAuth = authMod.getAuth(secondaryApp);

    const cred = await authMod.createUserWithEmailAndPassword(secondaryAuth, email, password);
    const newUid = cred.user.uid;
    await authMod.signOut(secondaryAuth);

    const safeRole = role === 'superadmin' ? 'superadmin' : 'admin';
    await fsMod.setDoc(fsMod.doc(db, 'admins', newUid), {
      name: String(name || '').trim().slice(0, 120),
      email: String(email).trim().slice(0, 200),
      role: safeRole,
      createdAt: fsMod.serverTimestamp(),
    });

    return { uid: newUid, name, email, role: safeRole };
  },

  async removeAdminAccess(uid) {
    const { db, fsMod } = this.services;
    await fsMod.deleteDoc(fsMod.doc(db, 'admins', uid));
  },
};

window.MaravoAdminBackend = AdminBackend;
window.dispatchEvent(new CustomEvent('maravo:admin-backend-loaded'));
