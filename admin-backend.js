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

  async isVerifiedAdmin(user) {
    if (!user) return false;
    try {
      const tokenResult = await user.getIdTokenResult(true);
      if (tokenResult?.claims?.admin === true) return true;
      const { db, fsMod } = this.services;
      const snap = await fsMod.getDoc(fsMod.doc(db, 'admins', user.uid));
      return snap.exists();
    } catch {
      return false;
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

      const ok = await this.isVerifiedAdmin(user);
      if (!ok) {
        await authMod.signOut(auth);
        this.user = null;
        onAuthChange?.({
          configured: true,
          user: null,
          error: 'Access denied: this account does not have admin privileges.',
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
    const ok = await this.isVerifiedAdmin(cred.user);
    if (!ok) {
      await authMod.signOut(auth);
      throw new Error('Access denied: this account does not have admin privileges.');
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
};

window.MaravoAdminBackend = AdminBackend;
window.dispatchEvent(new CustomEvent('maravo:admin-backend-loaded'));
