import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  connectAuthEmulator
} from 'firebase/auth';
import {
  getDatabase,
  ref,
  set,
  get,
  push,
  update,
  onValue,
  query,
  orderByChild,
  equalTo,
  serverTimestamp,
  onDisconnect,
  connectDatabaseEmulator
} from 'firebase/database';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyLostOMeterDemoKey1234567890",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "lost-o-meter-capstone.firebaseapp.com",
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || "https://lost-o-meter-capstone-default-rtdb.firebaseio.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "lost-o-meter-capstone",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "lost-o-meter-capstone.appspot.com",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "1234567890",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:1234567890:web:abcdef123456"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const auth = getAuth(app);
export const rtdb = getDatabase(app);

if (import.meta.env.VITE_USE_FIREBASE_EMULATOR === 'true') {
  const host = window.location.hostname;
  connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
  connectDatabaseEmulator(rtdb, host, 9000);
}

let serverOffset = 0;
onValue(ref(rtdb, '.info/serverTimeOffset'), (snap) => {
  serverOffset = snap.val() || 0;
});

export function serverNow() {
  return Date.now() + serverOffset;
}

export async function loginStudentAnonymous(fresh) {
  if (fresh && auth.currentUser && auth.currentUser.isAnonymous) {
    await signOut(auth);
  }
  const cred = await signInAnonymously(auth);
  return cred.user;
}

export async function loginTeacherGoogle() {
  const provider = new GoogleAuthProvider();
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function logoutUser() {
  await signOut(auth);
}

export const dbPaths = {
  teacher: (uid) => `teachers/${uid}`,
  lecture: (lectureId) => `lectures/${lectureId}`,
  session: (sessionId) => `sessions/${sessionId}`,
  joinCode: (joinCode) => `codes/${joinCode}`,
  participants: (sessionId) => `participants/${sessionId}`,
  participant: (sessionId, uid) => `participants/${sessionId}/${uid}`,
  signals: (sessionId) => `signals/${sessionId}`,
  notes: (sessionId) => `notes/${sessionId}`,
  views: (sessionId) => `views/${sessionId}`,
};

export {
  ref,
  set,
  get,
  push,
  update,
  onValue,
  query,
  orderByChild,
  equalTo,
  serverTimestamp,
  onDisconnect
};
