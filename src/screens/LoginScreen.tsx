import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  TouchableOpacity,
  SafeAreaView,
  Modal as RNModal,
} from 'react-native';
import {
  TextInput,
  Button,
  Card,
  Title,
  Paragraph,
  ActivityIndicator,
  Modal,
  Portal,
} from 'react-native-paper';
import { useAuth } from '../contexts/AuthContext';
import { NavigationProp } from '@react-navigation/native';

interface LoginScreenProps {
  navigation: NavigationProp<any>;
}

export default function LoginScreen({ navigation }: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const { signIn, signInWithGoogle, resetPassword } = useAuth();

  console.log('🔄 LoginScreen render - showForgotPassword:', showForgotPassword);

  const handleEmailLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      const result = await signIn(email, password);
      if (result.success) {
        // Show success message matching web app
        Alert.alert(
          'Welcome back!',
          'You have successfully signed in.',
          [{ text: 'OK' }]
        );
        // Navigation is handled automatically by auth state change
      } else {
        Alert.alert('Login Failed', result.error || 'Invalid credentials');
      }
    } catch (error: any) {
      Alert.alert('Login Failed', error.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      console.log('🔄 Starting Google login...');
      console.log('🔄 Current domain check (mobile)');
      console.log('🔄 Firebase config check:', true); // Always true for mobile
      
      const result = await signInWithGoogle();
      
      if (result.success) {
        console.log('✅ Google login successful');
        // Show success message matching web app
        Alert.alert(
          'Welcome!',
          'You have successfully signed in with Google.',
          [{ text: 'OK' }]
        );
        // Navigation is handled automatically by auth state change
      } else {
        console.error('❌ Google login failed:', result.error);
        // Show error message with detailed information
        Alert.alert('Google Login Failed', result.error || 'Authentication failed');
      }
    } catch (error: any) {
      console.error('❌ Google login exception:', error);
      Alert.alert('Google Login Failed', error.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!resetEmail.trim()) {
      Alert.alert('Error', 'Please enter your email address');
      return;
    }

    setResetLoading(true);
    try {
      const result = await resetPassword(resetEmail.trim());
      if (result.success) {
        Alert.alert(
          'Reset Email Sent',
          'Please check your email for password reset instructions',
          [
            {
              text: 'OK',
              onPress: () => {
                setShowForgotPassword(false);
                setResetEmail('');
              }
            }
          ]
        );
      } else {
        Alert.alert('Error', result.error || 'Failed to send reset email');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to send reset email');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Title style={styles.title}>TrendCollab</Title>
          </View>

        <Card style={styles.card}>
          <Card.Content style={styles.cardContent}>
            <Text style={styles.cardTitle}>Sign In</Text>
            
            <TextInput
              label="Email Address"
              value={email}
              onChangeText={setEmail}
              mode="outlined"
              style={styles.input}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              left={<TextInput.Icon icon="email" />}
            />

            <TextInput
              label="Password"
              value={password}
              onChangeText={setPassword}
              mode="outlined"
              style={styles.input}
              secureTextEntry={!showPassword}
              right={
                <TextInput.Icon
                  icon={showPassword ? 'eye-off' : 'eye'}
                  onPress={() => setShowPassword(!showPassword)}
                />
              }
              left={<TextInput.Icon icon="lock" />}
            />

            <Button
              mode="contained"
              onPress={handleEmailLogin}
              style={styles.loginButton}
              labelStyle={styles.buttonLabel}
              disabled={loading}
            >
              {loading ? <ActivityIndicator color="#ffffff" /> : 'Sign In'}
            </Button>

            <TouchableOpacity 
              onPress={() => {
                console.log('🔄 Forgot Password button pressed');
                setShowForgotPassword(true);
                console.log('🔄 showForgotPassword set to true');
              }}
              style={styles.forgotPasswordContainer}
            >
              <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
            </TouchableOpacity>

            <Button
              mode="outlined"
              onPress={handleGoogleLogin}
              style={styles.googleButton}
              labelStyle={styles.googleButtonLabel}
              icon="google"
              disabled={loading}
            >
              Continue with Google
            </Button>

            <View style={styles.signupContainer}>
              <Text style={styles.signupText}>Don't have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('UserTypeSelection')}>
                <Text style={styles.signupLink}>Create Account</Text>
              </TouchableOpacity>
            </View>
          </Card.Content>
        </Card>

        <View style={styles.subtitleContainer}>
          <Paragraph style={styles.subtitle}>
            Find Trusted Creators{'\n'}Discover Live Campaigns
          </Paragraph>
          <Paragraph style={styles.recognitionText}>
            Recognised by Startup India
          </Paragraph>
        </View>
      </ScrollView>

      {/* Forgot Password Modal - React Native Modal */}
      <RNModal
        visible={showForgotPassword}
        transparent={true}
        animationType="fade"
        onRequestClose={() => {
          console.log('🔄 Modal dismissed');
          setShowForgotPassword(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalKeyboardContainer}
          >
            <View style={styles.modalContent}>
              <Card style={styles.modalCard}>
                <ScrollView 
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={styles.modalScrollContent}
                  keyboardShouldPersistTaps="handled"
                >
                  <Card.Content>
                    <Title style={styles.modalTitle}>Reset Password</Title>
                    <Paragraph style={styles.modalDescription}>
                      Enter your email address and we'll send you a link to reset your password.
                    </Paragraph>
                    
                    <TextInput
                      label="Email Address"
                      value={resetEmail}
                      onChangeText={setResetEmail}
                      mode="outlined"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      style={styles.modalInput}
                      left={<TextInput.Icon icon="email" />}
                    />

                    <View style={styles.modalButtons}>
                      <Button
                        mode="outlined"
                        onPress={() => {
                          console.log('🔄 Cancel button pressed');
                          setShowForgotPassword(false);
                        }}
                        style={[styles.modalButton, styles.cancelButton]}
                        disabled={resetLoading}
                      >
                        Cancel
                      </Button>
                      
                      <Button
                        mode="contained"
                        onPress={handleForgotPassword}
                        style={[styles.modalButton, styles.sendButton]}
                        disabled={resetLoading}
                      >
                        {resetLoading ? <ActivityIndicator color="#ffffff" /> : 'Send Reset Email'}
                      </Button>
                    </View>
                  </Card.Content>
                </ScrollView>
              </Card>
            </View>
          </KeyboardAvoidingView>
        </View>
      </RNModal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'flex-start',
    padding: 20,
    paddingTop: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#dc2626',
    textAlign: 'center',
    marginBottom: 4,
  },
  subtitleContainer: {
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 24,
  },
  recognitionText: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    marginTop: 8,
    fontStyle: 'italic',
  },
  card: {
    marginBottom: 16,
    elevation: 2,
    borderRadius: 12,
  },
  cardContent: {
    padding: 20,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 24,
    textAlign: 'center',
  },
  input: {
    marginBottom: 16,
    backgroundColor: '#ffffff',
  },
  loginButton: {
    marginTop: 8,
    marginBottom: 20,
    borderRadius: 8,
    paddingVertical: 4,
    backgroundColor: '#dc2626',
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: '600',
  },

  googleButton: {
    borderRadius: 8,
    paddingVertical: 4,
    borderColor: '#d1d5db',
    marginBottom: 20,
    marginTop: 16,
  },
  googleButtonLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  signupContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  signupText: {
    fontSize: 14,
    color: '#6b7280',
  },
  signupLink: {
    fontSize: 14,
    color: '#dc2626',
    fontWeight: '600',
  },

  forgotPasswordContainer: {
    alignItems: 'center',
    marginTop: 8,
  },
  forgotPasswordText: {
    fontSize: 14,
    color: '#dc2626',
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: 20,
    paddingVertical: 50,
  },
  modalKeyboardContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalScrollContent: {
    flexGrow: 1,
  },
  modalScrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    elevation: 5,
    maxHeight: '70%',
    minHeight: 280,
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 8,
  },
  modalDescription: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 18,
    lineHeight: 20,
  },
  modalInput: {
    marginBottom: 16,
    backgroundColor: '#ffffff',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 16,
    paddingBottom: 4,
  },
  modalButton: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 2,
  },
  cancelButton: {
    borderColor: '#d1d5db',
  },
  sendButton: {
    backgroundColor: '#dc2626',
  },
});