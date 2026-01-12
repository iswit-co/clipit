import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

// Initialize Firebase Admin SDK with your project credentials
const initializeFirebase = () => {
  // Use your Firebase project directly
  const projectId = "clipit-be3f3";
  
  // Check if we have service account credentials, otherwise use project ID only
  if (!process.env.FIREBASE_PRIVATE_KEY || !process.env.FIREBASE_CLIENT_EMAIL) {
    console.log('[Firebase] Using project ID only. For full Firestore access, add service account credentials.');
    return false;
  }

  if (getApps().length === 0) {
    try {
      const serviceAccount = {
        type: "service_account",
        project_id: process.env.FIREBASE_PROJECT_ID,
        private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID,
        private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
        client_email: process.env.FIREBASE_CLIENT_EMAIL,
        client_id: process.env.FIREBASE_CLIENT_ID,
        auth_uri: "https://accounts.google.com/o/oauth2/auth",
        token_uri: "https://oauth2.googleapis.com/token",
        auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs",
        client_x509_cert_url: process.env.FIREBASE_CLIENT_CERT_URL,
        universe_domain: "googleapis.com"
      };

      initializeApp({
        credential: cert(serviceAccount as any),
        databaseURL: `https://${process.env.FIREBASE_PROJECT_ID}-default-rtdb.firebaseio.com`
      });
      
      console.log('[Firebase] Successfully initialized with project:', process.env.FIREBASE_PROJECT_ID);
      return true;
    } catch (error) {
      console.error('[Firebase] Initialization failed:', error);
      return false;
    }
  }
  return true;
};

// Initialize Firebase and export status
export const isFirebaseEnabled = initializeFirebase();

// Export Firestore instance (only if Firebase is enabled)
export const db = isFirebaseEnabled ? getFirestore() : null;

// Collection references
export const collections = {
  users: 'Users',
  discounts: 'Deals',
  stores: 'Stores',
  featuredDiscounts: 'featuredDiscounts',
  savedDiscounts: 'savedDiscounts',
  notifications: 'notifications',
  announcements: 'Announcements',
  banners: 'Banners',
  keywordAlerts: 'keywordAlerts',
  comments: 'comments',
  premiumApplications: 'PremiumApplications',
  follows: 'Follows',
  SupportMessages: 'SupportMessages'
};