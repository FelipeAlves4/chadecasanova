import { onAuthStateChanged } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { auth } from '../lib/auth';
import { errorMessage } from '../lib/errors';
import { firebase } from '../lib/firebase';
import { isAdmin } from '../services/admin';

export type AdminSession =
  | { status: 'loading' | 'signed-out' }
  | { status: 'denied' | 'admin'; email: string }
  | { status: 'error'; message: string };

export function useAdminSession(): AdminSession {
  const [session, setSession] = useState<AdminSession>({ status: 'loading' });

  useEffect(() => {
    let latest = 0;
    const unsubscribe = onAuthStateChanged(auth(), async (user) => {
      const current = ++latest;
      const update = (next: AdminSession) => {
        if (current === latest) setSession(next);
      };
      if (!user) return update({ status: 'signed-out' });
      update({ status: 'loading' });
      try {
        const allowed = await isAdmin(firebase().db, user.uid);
        update({ status: allowed ? 'admin' : 'denied', email: user.email ?? '' });
      } catch (error) {
        update({ status: 'error', message: errorMessage(error) });
      }
    });
    return () => {
      latest = -1;
      unsubscribe();
    };
  }, []);

  return session;
}
