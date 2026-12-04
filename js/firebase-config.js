// ==========================================================================
// CONFIGURAÇÃO CENTRALIZADA DO FIREBASE (Plano Spark - 100% Gratuito)
// Firebase JavaScript SDK Modular (empacotado via Vite)
// ==========================================================================

import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence
} from "firebase/auth";
import {
  getFirestore,
  collection,
  doc,
  addDoc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  increment
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

const requiredEnvVars = [
  "VITE_FIREBASE_API_KEY",
  "VITE_FIREBASE_AUTH_DOMAIN",
  "VITE_FIREBASE_PROJECT_ID",
  "VITE_FIREBASE_APP_ID"
];

const missingEnvVars = requiredEnvVars.filter((key) => !import.meta.env[key]);
const isFirebaseConfigured = missingEnvVars.length === 0;

let app = null;
let auth = null;
let db = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);

  // Persistência local da sessão de login
  setPersistence(auth, browserLocalPersistence).catch((err) => {
    console.warn("Aviso de persistência de sessão:", err);
  });
} else {
  console.warn(
    `[EduTrack] Credenciais do Firebase não configuradas (${missingEnvVars.join(", ")}). ` +
    "Copie .env.example para .env e preencha os dados do seu projeto Firebase."
  );
}

export {
  app,
  auth,
  db,
  firebaseConfig,
  isFirebaseConfigured,
  missingEnvVars,
  // Auth exports
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  // Firestore exports
  collection,
  doc,
  addDoc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  increment
};
