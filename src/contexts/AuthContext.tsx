import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { 
  User, 
  onAuthStateChanged, 
  signOut, 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail
} from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from '../services/firebase';
import { API_BASE_URL } from '../config/api';
import Constants from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';

interface AuthContextType {
  user: User | null;
  userProfile: any | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<any>;
  signUp: (email: string, password: string, userType: string) => Promise<any>;
  signInWithGoogle: () => Promise<any>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<any>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      
      if (firebaseUser) {
        // Try to fetch existing web profile data
        try {
          const token = await firebaseUser.getIdToken();
          console.log('🔑 Firebase token obtained, length:', token.length);
          
          // Mobile app always connects to production server
          const urlsToTry = [
            'https://trendcollab.com'
          ];
          
          let profileRes = null;
          let workingUrl = null;
          
          // Try each URL until one works
          for (const url of urlsToTry) {
            try {
              console.log(`🔗 Trying ${url}...`);
              profileRes = await fetch(`${url}/api/auth/user`, {
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
              });
              
              if (profileRes.ok) {
                workingUrl = url;
                break;
              } else {
                console.log(`⚠️ ${url} returned status ${profileRes.status}`);
              }
            } catch (error: any) {
              console.log(`❌ ${url} failed: ${error.message}`);
              continue;
            }
          }
          
          if (profileRes && profileRes.ok && workingUrl) {
            const userData = await profileRes.json();
            console.log('✅ Profile loaded successfully from:', workingUrl);
            console.log('✅ User data:', userData);
            
            // Add user type detection to the profile data
            if (userData && !userData.userType) {
              // Try to determine user type from the profile data structure
              if (userData.businessName || userData.industry || userData.companySize) {
                userData.userType = 'business';
                console.log('🏢 Detected business user from profile data');
              } else if (userData.displayName || userData.instagramHandle || userData.niche) {
                userData.userType = 'creator';
                console.log('👤 Detected creator user from profile data');
              } else {
                userData.userType = 'creator'; // Default fallback
                console.log('👤 Defaulted to creator user type');
              }
            }
            
            setUserProfile(userData);
          } else {
            console.log('⚠️ All URLs failed or profile not found');
            setUserProfile(null);
          }
        } catch (error: any) {
          console.error('❌ Error loading user profile:', error.message || error);
          setUserProfile(null);
        }
      } else {
        console.log('🔓 User signed out');
        setUserProfile(null);
        await AsyncStorage.removeItem('userProfile');
      }
      
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      console.log('✅ Sign in successful:', userCredential.user.uid);
      return { success: true, user: userCredential.user };
    } catch (error: any) {
      console.error('❌ Sign in failed:', error.code, error.message);
      
      // Convert Firebase error codes to user-friendly messages
      let userFriendlyMessage = 'An error occurred during sign in. Please try again.';
      
      switch (error.code) {
        case 'auth/invalid-credential':
        case 'auth/wrong-password':
        case 'auth/user-not-found':
          userFriendlyMessage = 'Username or password is wrong. Please check your credentials and try again.';
          break;
        case 'auth/invalid-email':
          userFriendlyMessage = 'Please enter a valid email address.';
          break;
        case 'auth/user-disabled':
          userFriendlyMessage = 'This account has been disabled. Please contact support for assistance.';
          break;
        case 'auth/too-many-requests':
          userFriendlyMessage = 'Too many unsuccessful login attempts. Please try again later.';
          break;
        case 'auth/network-request-failed':
          userFriendlyMessage = 'Network error. Please check your internet connection and try again.';
          break;
        default:
          userFriendlyMessage = 'Sign in failed. Please check your credentials and try again.';
      }
      
      return { success: false, error: userFriendlyMessage };
    }
  };

  const signUp = async (email: string, password: string, userType: string) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      // Send email verification
      await sendEmailVerification(user);
      
      console.log('✅ Sign up successful:', user.uid);
      return { success: true, user };
    } catch (error: any) {
      console.error('❌ Sign up failed:', error.code, error.message);
      
      // Convert Firebase error codes to user-friendly messages
      let userFriendlyMessage = 'An error occurred during sign up. Please try again.';
      
      switch (error.code) {
        case 'auth/email-already-in-use':
          userFriendlyMessage = 'An account with this email already exists. Please sign in instead.';
          break;
        case 'auth/invalid-email':
          userFriendlyMessage = 'Please enter a valid email address.';
          break;
        case 'auth/weak-password':
          userFriendlyMessage = 'Password should be at least 6 characters long.';
          break;
        case 'auth/network-request-failed':
          userFriendlyMessage = 'Network error. Please check your internet connection and try again.';
          break;
        case 'auth/operation-not-allowed':
          userFriendlyMessage = 'Account creation is currently disabled. Please contact support.';
          break;
        default:
          userFriendlyMessage = 'Sign up failed. Please check your information and try again.';
      }
      
      return { success: false, error: userFriendlyMessage };
    }
  };

  const signInWithGoogle = async () => {
    try {
      console.log('🔄 Starting Google sign in...');
      
      // Use a more reliable redirect URI that works with expo-web-browser
      const redirectUri = 'exp://127.0.0.1:19000/--/auth/google';
      const clientId = '149206824034-bdmllekvn2qdiqf8ji03iepmosv7iced.apps.googleusercontent.com';
      
      // Build Google OAuth URL using authorization code flow
      const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
        `client_id=${encodeURIComponent(clientId)}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `scope=${encodeURIComponent('openid email profile')}&` +
        `access_type=offline&` +
        `prompt=select_account`;
      
      console.log('🔄 Opening Google OAuth in WebBrowser...');
      console.log('🔄 Auth URL:', authUrl);
      console.log('🔄 Redirect URI:', redirectUri);
      
      // Open auth session in WebBrowser
      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
      
      console.log('🔄 WebBrowser result:', result);
      
      if (result.type === 'success' && result.url) {
        // Extract authorization code from callback URL
        const url = new URL(result.url);
        const code = url.searchParams.get('code');
        
        if (code) {
          console.log('🔄 Authorization code received, exchanging for tokens...');
          
          // Exchange code for tokens via our backend (to avoid CORS issues)
          const tokenResponse = await fetch(`${API_BASE_URL}/api/auth/google/token`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              code: code,
              redirectUri: redirectUri,
            }),
          });
          
          const tokenData = await tokenResponse.json();
          
          if (tokenData.success && tokenData.idToken) {
            console.log('🔄 ID token received, signing in with Firebase...');
            
            // Create Firebase credential with ID token
            const credential = GoogleAuthProvider.credential(tokenData.idToken);
            
            // Sign in with Firebase
            const userCredential = await signInWithCredential(auth, credential);
            console.log('✅ Google sign in successful:', userCredential.user.email);
            
            return { success: true, user: userCredential.user };
          } else {
            console.error('❌ Token exchange failed:', tokenData);
            return { success: false, error: tokenData.error || 'Failed to exchange authorization code' };
          }
        } else {
          console.error('❌ No authorization code in callback URL');
          return { success: false, error: 'No authorization code received from Google' };
        }
      } else if (result.type === 'cancel') {
        console.log('🔄 Google sign in cancelled by user');
        return { success: false, error: 'Google sign in was cancelled' };
      } else {
        console.log('❌ Google sign in failed:', result);
        return { success: false, error: 'Google sign in failed' };
      }
    } catch (error: any) {
      console.error('❌ Google sign in error:', error);
      return { success: false, error: error.message || 'Google sign in failed' };
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      await AsyncStorage.removeItem('userProfile');
      console.log('✅ Logout successful');
    } catch (error: any) {
      console.error('❌ Logout failed:', error.message);
    }
  };

  const resetPassword = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email);
      console.log('✅ Password reset email sent');
      return { success: true, message: 'Password reset email sent successfully' };
    } catch (error: any) {
      console.error('❌ Password reset failed:', error.code, error.message);
      
      // Convert Firebase error codes to user-friendly messages
      let userFriendlyMessage = 'Failed to send password reset email. Please try again.';
      
      switch (error.code) {
        case 'auth/user-not-found':
          userFriendlyMessage = 'No account found with this email address. Please check the email and try again.';
          break;
        case 'auth/invalid-email':
          userFriendlyMessage = 'Please enter a valid email address.';
          break;
        case 'auth/too-many-requests':
          userFriendlyMessage = 'Too many password reset requests. Please try again later.';
          break;
        case 'auth/network-request-failed':
          userFriendlyMessage = 'Network error. Please check your internet connection and try again.';
          break;
        default:
          userFriendlyMessage = 'Failed to send password reset email. Please try again.';
      }
      
      return { success: false, error: userFriendlyMessage };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        loading,
        signIn,
        signUp,
        signInWithGoogle,
        logout,
        resetPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}