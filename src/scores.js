import {
  collection, query, where, orderBy, limit,
  addDoc, deleteDoc, doc, getDoc, getDocs, onSnapshot, serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase.js';

const scoresRef = collection(db, 'scores');

function toRow(docSnap) {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    uid: data.uid,
    displayName: data.displayName,
    photoURL: data.photoURL || null,
    reps: data.reps,
    date: data.date ? data.date.toMillis() : Date.now(),
    splits: data.splits || [],
  };
}

export function submitScore(user, displayName, { reps, splits }) {
  return addDoc(scoresRef, {
    uid: user.uid,
    displayName,
    photoURL: user.photoURL || null,
    reps,
    splits,
    date: serverTimestamp(),
  });
}

export function subscribeGlobalBoard(cb) {
  const q = query(scoresRef, orderBy('reps', 'desc'), orderBy('date', 'asc'), limit(10));
  return onSnapshot(q, (snap) => {
    cb(snap.docs.map(toRow));
  });
}

export async function fetchMyBest(uid) {
  const q = query(
    scoresRef,
    where('uid', '==', uid),
    orderBy('reps', 'desc'),
    orderBy('date', 'asc'),
    limit(1)
  );
  const snap = await getDocs(q);
  return snap.empty ? null : toRow(snap.docs[0]);
}

export async function fetchMyRuns(uid) {
  const q = query(scoresRef, where('uid', '==', uid), orderBy('date', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map(toRow);
}

export function deleteScore(scoreId) {
  return deleteDoc(doc(db, 'scores', scoreId));
}

export async function checkIsAdmin(uid) {
  const snap = await getDoc(doc(db, 'admins', uid));
  return snap.exists();
}
