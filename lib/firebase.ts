import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';

// Firebase configuration from environment variables
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Validate Firebase configuration
const isConfigured = !!(
  firebaseConfig.apiKey &&
  firebaseConfig.projectId &&
  firebaseConfig.apiKey !== 'your-api-key-here'
);

if (!isConfigured) {
  console.error('❌ Firebase is not configured!');
  console.error('Please update .env.local with your Firebase credentials.');
  console.error('See .env.local for instructions.');
}

// Initialize Firebase - only once
let app;
try {
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
} catch (error) {
  console.error('Firebase initialization error:', error);
  // Create a dummy app to prevent crashes
  app = getApps()[0];
}

// Initialize Firebase Authentication with better error handling
let auth;
let db;

try {
  auth = getAuth(app);
  db = getFirestore(app);

  // Optional: Connect to emulators in development (uncomment if needed)
  // if (process.env.NODE_ENV === 'development' && typeof window !== 'undefined') {
  //   connectAuthEmulator(auth, 'http://localhost:9099');
  //   connectFirestoreEmulator(db, 'localhost', 8080);
  // }
} catch (error) {
  console.error('Firebase service initialization error:', error);
}

// Export Firebase instances
export { auth, db };

// Export config status for debugging
export const firebaseConfigured = isConfigured;

export default app;
