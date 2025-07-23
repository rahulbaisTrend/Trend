import { initializeApp, getApps } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { Platform } from 'react-native';

// Firebase configuration with platform-specific API keys
const firebaseConfig = {
  apiKey: Platform.OS === 'ios' 
    ? "AIzaSyBnEjoa-gwXCsvS5Pn2uN2yQwLHu63ahBQ"  // iOS API key
    : "AIzaSyDEv3EqAEmi6gGwYKX_LaAvC4jJ2RtlPyk", // Android API key
  authDomain: "trendcollab-b1321.firebaseapp.com",
  projectId: "trendcollab-b1321",
  storageBucket: "trendcollab-b1321.firebasestorage.app",
  messagingSenderId: "149206824034",
  appId: Platform.OS === 'ios'
    ? "1:149206824034:ios:cf398a1d6da299071c8d3b"      // iOS app ID
    : "1:149206824034:android:a6c9137b2e1413371c8d3b"  // Android app ID
};

// Debug logging
console.log('Firebase Config Debug:', {
  platform: Platform.OS,
  apiKey: firebaseConfig.apiKey,
  projectId: firebaseConfig.projectId,
  appId: firebaseConfig.appId
});

// Initialize Firebase app (prevent multiple initialization)
let app;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
  console.log('Firebase app initialized successfully');
} else {
  app = getApps()[0];
  console.log('Using existing Firebase app');
}

// Initialize Auth - Firebase will handle React Native persistence automatically
const auth: Auth = getAuth(app);
console.log('Firebase Auth initialized');

export { auth };
export default app;