import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBovmulZA7M6tvYa_VuYKNhqC_gkBNMMxg",
  authDomain: "clipit-be3f3.firebaseapp.com",
  projectId: "clipit-be3f3",
  storageBucket: "clipit-be3f3.firebasestorage.app",
  messagingSenderId: "57675115241",
  appId: "1:57675115241:web:88b9d1e3acbf1509a49e78",
  measurementId: "G-FHEMFRRXNW"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore only (authentication handled by server)
export const db = getFirestore(app);

// Production Firebase connection - no emulator needed
console.log('[Firebase] Connected to project:', firebaseConfig.projectId);

export default app;