import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase.js';

export async function fetchProfile(uid) {
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return { useGoogleName: true, customName: '' };
  const data = snap.data();
  return {
    useGoogleName: data.useGoogleName !== false,
    customName: data.customName || '',
  };
}

export function saveProfile(uid, { useGoogleName, customName }) {
  return setDoc(doc(db, 'users', uid), { useGoogleName, customName });
}

export function resolveDisplayName(user, profile) {
  if (profile && !profile.useGoogleName && profile.customName) return profile.customName;
  return user.displayName || 'Anonymous';
}
