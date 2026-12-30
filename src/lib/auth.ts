import {
  browserLocalPersistence,
  connectAuthEmulator,
  indexedDBLocalPersistence,
  initializeAuth,
  type Auth,
} from 'firebase/auth';
import { firebase, usesEmulators } from './firebase';

let instance: Auth | undefined;

/**
 * Só a área administrativa importa este módulo; convidados não baixam o Auth.
 * initializeAuth sem popup resolver evita carregar scripts externos do Google.
 */
export function auth(): Auth {
  if (!instance) {
    instance = initializeAuth(firebase().app, {
      persistence: [indexedDBLocalPersistence, browserLocalPersistence],
    });
    if (usesEmulators) connectAuthEmulator(instance, 'http://127.0.0.1:9099', { disableWarnings: true });
  }
  return instance;
}
