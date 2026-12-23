import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyBEq0AZAUoRoKhsz95VZmXRJy1OkH6aWVs",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "sige-hospitalar-vfas.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "sige-hospitalar-vfas",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "sige-hospitalar-vfas.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "261630411369",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:261630411369:web:ba6c0ce31cf75ccd29d8f8",
};

export const firebaseApp = getApps().find((a) => a.name === "[DEFAULT]")
  ? getApp()
  : initializeApp(firebaseConfig);
export const firestoreDb = getFirestore(firebaseApp);
export const firebaseStorage = getStorage(firebaseApp);
export const firebaseFunctions = getFunctions(firebaseApp, "southamerica-east1");
export const firebaseAuth = getAuth(firebaseApp);
firebaseAuth.languageCode = "pt-BR";

/**
 * Instância secundária do Firebase Auth usada exclusivamente pelo ADM Master
 * para criar novos logins de funcionários SEM encerrar a sessão do ADM.
 */
let _secondaryAuth: Auth | null = null;
export function getSecondaryAuth(): Auth {
  if (_secondaryAuth) return _secondaryAuth;
  const existing = getApps().find((a) => a.name === "adscontrol-user-creator");
  const secondaryApp = existing ?? initializeApp(firebaseConfig, "adscontrol-user-creator");
  _secondaryAuth = getAuth(secondaryApp);
  _secondaryAuth.languageCode = "pt-BR";
  return _secondaryAuth;
}

/**
 * Prefixo exclusivo das coleções do ADS CONTROL no Firestore,
 * garantindo 100% de isolamento em relação a outros apps no mesmo projeto Firebase.
 */
export const COLLECTION_PREFIX = "adscontrol_";

export function adscontrolCollectionName(table: string): string {
  return `${COLLECTION_PREFIX}${table}`;
}
