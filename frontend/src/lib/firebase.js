import { getApps, initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const missingConfig = Object.entries(config)
  .filter(([, value]) => !value)
  .map(([key]) => key);

export const firebaseConfigError = missingConfig.length
  ? `Missing Firebase configuration: ${missingConfig.join(', ')}`
  : null;

let auth = null;
if (!firebaseConfigError) {
  const firebaseApp = getApps().length ? getApps()[0] : initializeApp(config);
  auth = getAuth(firebaseApp);
}

export { auth };
export const googleProvider = new GoogleAuthProvider();
