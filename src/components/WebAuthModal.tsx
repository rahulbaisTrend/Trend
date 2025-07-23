import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { auth } from '../services/firebase';

interface WebAuthModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: (user: any) => void;
}

const WebAuthModal: React.FC<WebAuthModalProps> = ({ visible, onClose, onSuccess }) => {
  const [loading, setLoading] = useState(false);

  const handleNavigationStateChange = async (navState: any) => {
    const { url } = navState;
    
    // Check if we're on the success page after Google OAuth
    if (url.includes('/__/auth/handler') || url.includes('postMessage')) {
      try {
        setLoading(true);
        
        // Inject JavaScript to get Firebase auth token
        const jsCode = `
          (function() {
            // Try to get Firebase auth token
            if (window.firebase && window.firebase.auth) {
              const user = window.firebase.auth().currentUser;
              if (user) {
                user.getIdToken().then(function(token) {
                  window.ReactNativeWebView.postMessage(JSON.stringify({
                    type: 'AUTH_SUCCESS',
                    token: token,
                    user: {
                      uid: user.uid,
                      email: user.email,
                      displayName: user.displayName,
                      photoURL: user.photoURL
                    }
                  }));
                }).catch(function(error) {
                  window.ReactNativeWebView.postMessage(JSON.stringify({
                    type: 'AUTH_ERROR',
                    error: error.message
                  }));
                });
              }
            }
            
            // Also try to get from localStorage
            const authData = localStorage.getItem('firebase:authUser:AIzaSyDkZ9zH9_qQ5xQr8mQq8nJrQFfGlJnVFqw:[DEFAULT]');
            if (authData) {
              const userData = JSON.parse(authData);
              if (userData && userData.stsTokenManager && userData.stsTokenManager.accessToken) {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'AUTH_SUCCESS',
                  token: userData.stsTokenManager.accessToken,
                  user: {
                    uid: userData.uid,
                    email: userData.email,
                    displayName: userData.displayName,
                    photoURL: userData.photoURL
                  }
                }));
              }
            }
          })();
        `;
        
        // We'll inject this code when the WebView loads
        return jsCode;
      } catch (error) {
        console.error('Error handling navigation:', error);
        setLoading(false);
      }
    }
  };

  const handleMessage = async (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      
      if (data.type === 'AUTH_SUCCESS') {
        // Create Firebase credential and sign in
        const credential = GoogleAuthProvider.credential(data.token);
        const userCredential = await signInWithCredential(auth, credential);
        
        onSuccess(userCredential.user);
        onClose();
      } else if (data.type === 'AUTH_ERROR') {
        Alert.alert('Authentication Error', data.error);
        setLoading(false);
      }
    } catch (error) {
      console.error('Error parsing message:', error);
      Alert.alert('Authentication Error', 'Failed to process authentication');
      setLoading(false);
    }
  };

  const webAuthUrl = 'https://trendcollab.com/login?mobile=true';

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Sign in with Google</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeText}>✕</Text>
          </TouchableOpacity>
        </View>
        
        {loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#dc2626" />
            <Text style={styles.loadingText}>Signing you in...</Text>
          </View>
        )}
        
        <WebView
          source={{ uri: webAuthUrl }}
          style={styles.webview}
          onNavigationStateChange={handleNavigationStateChange}
          onMessage={handleMessage}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          startInLoadingState={true}
          mixedContentMode="compatibility"
          allowsInlineMediaPlayback={true}
          injectedJavaScript={`
            // Auto-trigger Google login when page loads
            setTimeout(() => {
              const googleButton = document.querySelector('button[type="button"]');
              if (googleButton && googleButton.textContent.includes('Google')) {
                googleButton.click();
              }
            }, 1000);
            
            // Listen for Firebase auth changes
            if (window.firebase && window.firebase.auth) {
              window.firebase.auth().onAuthStateChanged(function(user) {
                if (user) {
                  user.getIdToken().then(function(token) {
                    window.ReactNativeWebView.postMessage(JSON.stringify({
                      type: 'AUTH_SUCCESS',
                      token: token,
                      user: {
                        uid: user.uid,
                        email: user.email,
                        displayName: user.displayName,
                        photoURL: user.photoURL
                      }
                    }));
                  });
                }
              });
            }
            
            true; // Required for injected JavaScript
          `}
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    paddingTop: 60, // Account for status bar
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
  },
  closeButton: {
    padding: 8,
  },
  closeText: {
    fontSize: 18,
    color: '#6b7280',
  },
  webview: {
    flex: 1,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6b7280',
  },
});

export default WebAuthModal;