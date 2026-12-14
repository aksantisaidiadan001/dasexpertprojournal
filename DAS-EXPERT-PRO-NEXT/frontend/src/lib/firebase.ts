// Firebase configuration for DAS EXPERT PRO NEXT
// Public client configuration for the existing trading-das Firebase project.
// Environment variables may override these defaults in other deployments.

import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

declare global {
  interface ImportMeta {
    env: {
      VITE_FIREBASE_API_KEY?: string;
      VITE_FIREBASE_AUTH_DOMAIN?: string;
      VITE_FIREBASE_PROJECT_ID?: string;
      VITE_FIREBASE_STORAGE_BUCKET?: string;
      VITE_FIREBASE_MESSAGING_SENDER_ID?: string;
      VITE_FIREBASE_APP_ID?: string;
      [key: string]: string | undefined;
    };
  }
}

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDFfsaI85dsAfAqigH0HyKgcGzNuTDQGG8',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'trading-das.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'trading-das',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'trading-das.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '1034073455746',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:1034073455746:web:43363d623668164984089b',
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
