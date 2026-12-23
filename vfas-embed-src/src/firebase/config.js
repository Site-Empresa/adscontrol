import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  projectId: 'sige-hospitalar-vfas',
  appId: '1:261630411369:web:68ffe59a97e1936029d8f8',
  storageBucket: 'sige-hospitalar-vfas.firebasestorage.app',
  apiKey: 'AIzaSyBEq0AZAUoRoKhsz95VZmXRJy1OkH6aWVs',
  authDomain: 'sige-hospitalar-vfas.firebaseapp.com',
  messagingSenderId: '261630411369',
  projectNumber: '261630411369',
  version: '2'
};

export const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

