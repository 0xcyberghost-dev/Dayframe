import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';

const idleMs = 15 * 60_000;
const heartbeatMs = 5_000;

export async function startFounderSession(db, user, token, onExpire) {
  const ref = doc(db, 'founderAdminSessions', user.uid);
  const session = {
    authTime: Date.parse(token.authTime) / 1000,
    lastActiveAt: serverTimestamp(),
    closed: false
  };
  let deadline = Date.now() + idleMs;
  await setDoc(ref, session);
  let timer;
  let lastWrite = Date.now();
  let writing = false;
  const listeners = new AbortController();
  const options = { signal: listeners.signal, passive: true, capture: true };

  function stop() {
    listeners.abort();
    clearTimeout(timer);
  }

  function expire() {
    if (listeners.signal.aborted) return;
    stop();
    void onExpire();
  }

  function check() {
    clearTimeout(timer);
    const remaining = deadline - Date.now();
    if (remaining <= 0) expire();
    else timer = setTimeout(check, remaining);
  }

  async function activity(event) {
    if (!event.isTrusted || document.hidden || listeners.signal.aborted) return;
    if (Date.now() >= deadline) return expire();
    if (writing || Date.now() - lastWrite < heartbeatMs) return;
    writing = true;
    const started = Date.now();
    try {
      await setDoc(ref, session);
      if (listeners.signal.aborted) return;
      lastWrite = started;
      deadline = started + idleMs;
      check();
    } catch (error) {
      if (error.code === 'permission-denied') expire();
    } finally {
      writing = false;
    }
  }

  for (const event of ['pointerdown', 'keydown', 'scroll']) document.addEventListener(event, activity, options);
  document.addEventListener('visibilitychange', check, options);
  window.addEventListener('focus', check, options);
  check();

  return {
    stop,
    async close() {
      stop();
      await updateDoc(ref, { closed: true });
    }
  };
}
