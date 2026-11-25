import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, browserSessionPersistence, setPersistence } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';

const hostedConfig = __DAYFRAME_HOSTED_CONFIG__;
export const hosted = hostedConfig !== null;
const firebaseHostingDomains = hosted
  ? [`${hostedConfig.projectId}.web.app`, hostedConfig.authDomain]
  : [];
export const googleSignInAvailable = location.protocol === 'https:' &&
  firebaseHostingDomains.includes(location.hostname);
const app = initializeApp(googleSignInAvailable
  ? { ...hostedConfig, authDomain: location.hostname }
  : hostedConfig ?? { projectId: 'demo-dayframe-dev', apiKey: 'demo-dayframe-key' });
export const auth = getAuth(app);
export const db = getFirestore(app);
if (!hosted) {
  connectAuthEmulator(auth, location.origin, { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8084);
}

export async function startAuth() {
  await setPersistence(auth, browserSessionPersistence);
  await auth.authStateReady();
  return auth.currentUser;
}

export async function accountRequest(user, path, options = {}) {
  const token = await user.getIdToken();
  return fetch(path, { ...options, headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
}
