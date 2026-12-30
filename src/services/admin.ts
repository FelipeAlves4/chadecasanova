import { doc, getDoc, type Firestore } from 'firebase/firestore';

export async function isAdmin(db: Firestore, uid: string): Promise<boolean> {
  return (await getDoc(doc(db, 'admins', uid))).exists();
}
