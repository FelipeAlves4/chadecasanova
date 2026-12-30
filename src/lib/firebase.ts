import { initializeApp, type FirebaseApp } from 'firebase/app';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';

const env = import.meta.env;

export const usesEmulators = env.VITE_USE_EMULATORS === 'true';
export const isConfigured = Boolean(env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID);

/** Só nos testes: cada worker do Playwright usa um banco isolado no emulador. */
const testProject = usesEmulators ? (window as { __demoProject?: string }).__demoProject : undefined;

let instance: { app: FirebaseApp; db: Firestore } | undefined;

/** Inicia sob demanda, para a página avisar com clareza quando falta configuração. */
export function firebase() {
  if (!instance) {
    const app = initializeApp({
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: testProject ?? env.VITE_FIREBASE_PROJECT_ID,
      appId: env.VITE_FIREBASE_APP_ID,
    });
    const db = getFirestore(app);
    if (usesEmulators) connectFirestoreEmulator(db, '127.0.0.1', 8080);
    instance = { app, db };
  }
  return instance;
}
