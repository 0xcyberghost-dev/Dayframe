import { initializeApp } from 'firebase/app';
import { initializeAuth, connectAuthEmulator, browserLocalPersistence, browserSessionPersistence, browserPopupRedirectResolver, setPersistence, signOut } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';

const hostedConfig = __DAYFRAME_HOSTED_CONFIG__;
export const hosted = hostedConfig !== null;
const firebaseHostingDomains = hosted
  ? [`${hostedConfig.projectId}.web.app`, hostedConfig.authDomain]
  : [];
export const googleSignInAvailable = location.protocol === 'https:' &&
  firebaseHostingDomains.includes(location.hostname);
const config = googleSignInAvailable
  ? { ...hostedConfig, authDomain: location.hostname }
  : hostedConfig ?? { projectId: 'demo-dayframe-dev', apiKey: 'demo-dayframe-key' };

function createClient(app, persistence) {
  const auth = initializeAuth(app, { persistence, popupRedirectResolver: browserPopupRedirectResolver });
  const db = getFirestore(app);
  if (!hosted) {
    connectAuthEmulator(auth, location.origin, { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8084);
  }
  return { auth, db };
}

export const { auth, db } = createClient(initializeApp(config), [browserSessionPersistence, browserLocalPersistence]);

export function createFounderClient() {
  return createClient(initializeApp(config, 'dayframe-founder'), browserSessionPersistence);
}

export async function startAuth(clientAuth = auth) {
  await clientAuth.authStateReady();
  return clientAuth.currentUser;
}

const rememberedAccountKey = 'dayframe.rememberedPlannerAccount';

export async function setPlannerPersistence(remember) {
  if (remember) {
    try {
      await setPersistence(auth, browserLocalPersistence);
      return true;
    } catch { /* Fall back to tab-only sign-in if the browser blocks persistent storage. */ }
  }
  await setPersistence(auth, browserSessionPersistence);
  return false;
}

export function recordPlannerSession(user, remember) {
  try {
    if (remember) localStorage.setItem(rememberedAccountKey, user.uid);
    else if (isRememberedPlannerSession(user)) localStorage.removeItem(rememberedAccountKey);
  } catch { /* If storage is unavailable, keep the idle guard active. */ }
}

export function isRememberedPlannerSession(user) {
  try { return localStorage.getItem(rememberedAccountKey) === user.uid; }
  catch { return false; }
}

export async function signOutPlanner() {
  const user = auth.currentUser;
  await signOut(auth);
  if (user) recordPlannerSession(user, false);
}

export async function accountRequest(user, path, options = {}) {
  const token = await user.getIdToken();
  return fetch(path, { ...options, headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
}
