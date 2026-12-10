import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyCmPx6nVvpTCeSKXhh2JDQYIh7xbO_ZrM8",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "alltek-tpv-bilbao.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "alltek-tpv-bilbao",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "alltek-tpv-bilbao.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "701115909629",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:701115909629:web:1a23b417be976f9fdd4594",
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, 's333322');
