import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  serverTimestamp,
  setDoc,
} from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js';
import { isValidConfigId, serializeConfigForFirestore } from './config-utils.js';

export const FIREBASE_WEB_CONFIG = {
  projectId: 'happy-birthday-from-hm',
  appId: '1:554360401184:web:a215f32954773f869abb45',
  storageBucket: 'happy-birthday-from-hm.firebasestorage.app',
  apiKey: 'AIzaSyChYpLmIUyUEX0NPKbDx_IWvCG7IBAtgJA',
  authDomain: 'happy-birthday-from-hm.firebaseapp.com',
  messagingSenderId: '554360401184',
  measurementId: 'G-XJW56JYYRG',
};

export const FIRESTORE_DATABASE_ID = '(default)';
export const CONFIGS_COLLECTION = 'configs';
export const UPLOADS_SUBCOLLECTION = 'uploads';

const app = initializeApp(FIREBASE_WEB_CONFIG);
const db = getFirestore(app);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export function observeAuth(callback) {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle() {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser() {
  await signOut(auth);
}

export function getCurrentUser() {
  return auth.currentUser;
}

export async function fetchConfigDoc(id) {
  const ref = doc(db, CONFIGS_COLLECTION, id);
  const snap = await getDoc(ref);
  return snap.exists() ? snap.data() : null;
}

function timestampToMs(ts) {
  if (!ts) return 0;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  return 0;
}

export async function listAllConfigDocs() {
  const snap = await getDocs(collection(db, CONFIGS_COLLECTION));
  const items = snap.docs.map((d) => ({
    id: d.id,
    ...d.data(),
  }));
  items.sort((a, b) => timestampToMs(b.updatedAt) - timestampToMs(a.updatedAt));
  return items;
}

export async function saveConfigDoc(id, configObj, user) {
  if (!user || !user.uid) {
    throw new Error('Please sign in with Google before saving.');
  }
  if (!isValidConfigId(id)) {
    throw new Error(`Invalid config ID "${id}".`);
  }
  const payload = serializeConfigForFirestore(configObj, id, user);
  payload.updatedAt = serverTimestamp();

  const ref = doc(db, CONFIGS_COLLECTION, id);
  await setDoc(ref, payload);
  return payload;
}

export async function saveUploadedPhoto(configId, uploadId, dataUrl, mimeType, user) {
  if (!user || !user.uid) {
    throw new Error('Please sign in with Google before uploading photos.');
  }
  const ref = doc(db, CONFIGS_COLLECTION, configId, UPLOADS_SUBCOLLECTION, uploadId);
  await setDoc(ref, {
    id: uploadId,
    dataUrl,
    mimeType: mimeType || 'image/jpeg',
    updatedAt: serverTimestamp(),
    updatedByUid: user.uid,
  });
  return uploadId;
}

export async function fetchUploadedPhoto(configId, uploadId) {
  const ref = doc(db, CONFIGS_COLLECTION, configId, UPLOADS_SUBCOLLECTION, uploadId);
  const snap = await getDoc(ref);
  return snap.exists() ? snap.data().dataUrl : null;
}

export async function deleteUploadedPhoto(configId, uploadId) {
  if (!configId || !uploadId) return;
  await deleteDoc(doc(db, CONFIGS_COLLECTION, configId, UPLOADS_SUBCOLLECTION, uploadId));
}

export async function deleteConfigWithUploads(id) {
  const uploadsSnap = await getDocs(collection(db, CONFIGS_COLLECTION, id, UPLOADS_SUBCOLLECTION));
  await Promise.all(uploadsSnap.docs.map((d) => deleteDoc(d.ref)));
  await deleteDoc(doc(db, CONFIGS_COLLECTION, id));
}

export async function renameConfigDoc(oldId, newId, configObj, user) {
  if (!user || !user.uid) {
    throw new Error('Please sign in with Google before renaming.');
  }
  if (!isValidConfigId(newId)) {
    throw new Error(`Invalid new ID "${newId}". Use 1–64 letters, numbers, hyphens, or underscores.`);
  }
  if (oldId === newId) {
    return saveConfigDoc(newId, configObj, user);
  }

  const existingTarget = await fetchConfigDoc(newId);
  if (existingTarget) {
    throw new Error(`ID "${newId}" already exists. Delete it first or pick another ID.`);
  }

  const referencedUploadIds = new Set(
    (Array.isArray(configObj && configObj.photos) ? configObj.photos : [])
      .map((p) => p && p.uploadId)
      .filter(Boolean)
  );

  // Copy only active Firestore-stored photo uploads from oldId -> newId before deleting oldId
  const migratedUploadIds = [];
  if (referencedUploadIds.size > 0) {
    const oldUploadsSnap = await getDocs(
      collection(db, CONFIGS_COLLECTION, oldId, UPLOADS_SUBCOLLECTION)
    );
    for (const uploadDoc of oldUploadsSnap.docs) {
      if (!referencedUploadIds.has(uploadDoc.id)) continue;
      const data = uploadDoc.data();
      await saveUploadedPhoto(newId, uploadDoc.id, data.dataUrl, data.mimeType, user);
      migratedUploadIds.push(uploadDoc.id);
    }
  }

  let saved;
  try {
    saved = await saveConfigDoc(newId, configObj, user);
  } catch (err) {
    await Promise.allSettled(
      migratedUploadIds.map((uploadId) => deleteUploadedPhoto(newId, uploadId))
    );
    throw err;
  }

  await deleteConfigWithUploads(oldId);
  return saved;
}
