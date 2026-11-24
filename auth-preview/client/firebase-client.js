import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, browserSessionPersistence, setPersistence } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';

export let auth;
export let db;
export let usingEmulators;
let initialization;

async function openAuth() {
  const response = await fetch('/api/firebase-config', { cache: 'no-store' });
  if (!response.ok) throw new Error('Firebase configuration unavailable');
  const config = await response.json();
  usingEmulators = config.emulator;
  const app = initializeApp(config.firebase);
  auth = getAuth(app);
  db = getFirestore(app);
  if (usingEmulators) {
    connectAuthEmulator(auth, location.origin, { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8084);
  }
  await setPersistence(auth, browserSessionPersistence);
  await auth.authStateReady();
  return auth.currentUser;
}

export function startAuth() {
  return initialization ??= openAuth();
}

export async function accountRequest(user, path, options = {}) {
  const token = await user.getIdToken();
  return fetch(path, { ...options, headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
}
