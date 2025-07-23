import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { createApiUrl, createPostApiUrl, API_ENDPOINTS } from '../config/api';
import LocationAutocomplete from '../components/LocationAutocomplete';

interface FormData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
  businessName: string;
  instagramHandle: string;
  location: string;
  whatsappNumber: string;
  countryCode: string;
}

export default function BusinessSignupScreen() {
  const navigation = useNavigation();
  const { signUp } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    businessName: '',
    instagramHandle: '',
    location: '',
    whatsappNumber: '',
    countryCode: '+91',
  });

  const updateFormData = (field: keyof FormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const validateForm = () => {
    if (!formData.firstName.trim()) {
      Alert.alert('Error', 'First name is required');
      return false;
    }
    if (!formData.lastName.trim()) {
      Alert.alert('Error', 'Last name is required');
      return false;
    }
    if (!formData.email.trim()) {
      Alert.alert('Error', 'Email is required');
      return false;
    }
    if (!/\S+@\S+\.\S+/.test(formData.email)) {
      Alert.alert('Error', 'Please enter a valid email address');
      return false;
    }
    if (formData.password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return false;
    }
    if (formData.password !== formData.confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return false;
    }
    if (!formData.businessName.trim()) {
      Alert.alert('Error', 'Business name is required');
      return false;
    }
    if (!formData.location.trim()) {
      Alert.alert('Error', 'Location is required');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      // Create Firebase user
      const userCredential = await signUp(formData.email, formData.password, 'business');
      console.log('✅ Firebase user created:', userCredential.user.uid);

      // CRITICAL DEBUG: Test exact URL construction before proceeding
      console.log('📊 DEBUGGING URL CONSTRUCTION:');
      console.log('📊 createApiUrl function result:', createApiUrl('/api/business-profile/test'));
      console.log('📊 API_ENDPOINTS.BUSINESS_PROFILE_CREATE_GET:', API_ENDPOINTS.BUSINESS_PROFILE_CREATE_GET);
      console.log('📊 Expected full URL:', createApiUrl(API_ENDPOINTS.BUSINESS_PROFILE_CREATE_GET));

      // First test if routing works at all with a simple test endpoint
      const testUrl = `${createApiUrl('/api/business-profile/test')}?test=routing`;
      console.log('📊 Testing basic routing first...');
      console.log('📊 Test URL:', testUrl);
      
      const testResponse = await fetch(testUrl, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      });
      
      console.log('📊 Test response status:', testResponse.status);
      console.log('📊 Test response ok:', testResponse.ok);
      
      const testText = await testResponse.text();
      console.log('📊 Test response text:', testText);
      
      if (!testResponse.ok) {
        console.error('📊 BASIC ROUTING FAILED - Business profile endpoints not accessible');
        throw new Error('Server routing issue detected');
      }
      
      // Now try the actual business profile creation
      const token = await userCredential.user.getIdToken();
      
      // Build query parameters for GET request
      const queryParams = new URLSearchParams({
        businessName: formData.businessName,
        instagramHandle: formData.instagramHandle || '',
        location: formData.location,
        whatsappNumber: formData.whatsappNumber || '',
        countryCode: formData.countryCode,
      });
      
      const profileUrl = `${createApiUrl(API_ENDPOINTS.BUSINESS_PROFILE_CREATE_GET)}?${queryParams}`;
      console.log('📊 Using GET workaround for business profile creation');
      console.log('📊 Making GET request to:', profileUrl);
      console.log('📊 Query parameters:', Object.fromEntries(queryParams));
      console.log('📊 Token length:', token.length);
      
      const profileResponse = await fetch(profileUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      console.log('📊 GET Request completed');
      console.log('📊 Response status:', profileResponse.status);
      console.log('📊 Response ok:', profileResponse.ok);
      
      console.log('📊 Fetch completed, response received');

      console.log('📊 Profile response status:', profileResponse.status);
      console.log('📊 Profile response status text:', profileResponse.statusText);
      console.log('📊 Profile response ok:', profileResponse.ok);
      
      // Get the raw response text to see what we're actually receiving
      const responseText = await profileResponse.text();
      console.log('📊 Raw response text:', responseText);
      console.log('📊 Response text length:', responseText.length);
      console.log('📊 First 400 chars:', responseText.substring(0, 400));
      console.log('📊 Response starts with HTML?', responseText.startsWith('<'));
      console.log('📊 Response contains DOCTYPE?', responseText.includes('DOCTYPE'));
      console.log('📊 Response contains "404"?', responseText.includes('404'));
      console.log('📊 Response contains "500"?', responseText.includes('500'));
      
      if (profileResponse.ok) {
        console.log('✅ Business profile created successfully');
        console.log('📊 Attempting to parse successful response as JSON...');
        try {
          const successData = JSON.parse(responseText);
          console.log('📊 Success response data:', successData);
        } catch (parseError) {
          console.log('📊 Success response is not JSON:', parseError);
        }
        
        Alert.alert(
          'Success!', 
          'Your business account has been created successfully. You can now start finding creators for your campaigns.',
          [{ text: 'Continue', onPress: () => (navigation as any).navigate('Home') }]
        );
      } else {
        // Better error handling for non-JSON responses
        let errorMessage = 'Failed to create business profile';
        console.log('📊 Error response text (already fetched):', responseText);
        
        try {
          const errorData = JSON.parse(responseText);
          errorMessage = errorData.error || errorData.message || errorMessage;
          console.log('📊 Parsed error data:', errorData);
        } catch (jsonError) {
          console.log('📊 Response is not JSON, error details:', jsonError);
          console.log('📊 Using raw response text as error message');
          errorMessage = `Server returned HTML/non-JSON: ${responseText.substring(0, 100)}...`;
        }
        
        throw new Error(errorMessage);
      }
    } catch (error: any) {
      console.error('❌ Business signup error:', error);
      Alert.alert('Error', error?.message || 'Failed to create account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView 
        style={styles.scrollView} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <MaterialCommunityIcons name="arrow-left" size={24} color="#374151" />
          </TouchableOpacity>
          <View style={styles.headerContent}>
            <MaterialCommunityIcons name="office-building" size={48} color="#dc2626" />
            <Text style={styles.title}>Create Business Account</Text>
            <Text style={styles.subtitle}>
              Join TrendCollab to find and collaborate with talented creators
            </Text>
          </View>
        </View>

        <View style={styles.form}>
          {/* Personal Information */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Personal Information</Text>
            
            <View style={styles.row}>
              <View style={[styles.inputContainer, { flex: 1, marginRight: 8 }]}>
                <Text style={styles.label}>First Name *</Text>
                <TextInput
                  style={styles.input}
                  value={formData.firstName}
                  onChangeText={(text) => updateFormData('firstName', text)}
                  placeholder="Enter first name"
                  autoCapitalize="words"
                />
              </View>
              <View style={[styles.inputContainer, { flex: 1, marginLeft: 8 }]}>
                <Text style={styles.label}>Last Name *</Text>
                <TextInput
                  style={styles.input}
                  value={formData.lastName}
                  onChangeText={(text) => updateFormData('lastName', text)}
                  placeholder="Enter last name"
                  autoCapitalize="words"
                />
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Email Address *</Text>
              <TextInput
                style={styles.input}
                value={formData.email}
                onChangeText={(text) => updateFormData('email', text)}
                placeholder="Enter email address"
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Password *</Text>
              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.passwordInput}
                  value={formData.password}
                  onChangeText={(text) => updateFormData('password', text)}
                  placeholder="Enter password"
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity
                  style={styles.passwordToggle}
                  onPress={() => setShowPassword(!showPassword)}
                >
                  <MaterialCommunityIcons 
                    name={showPassword ? "eye-off" : "eye"} 
                    size={20} 
                    color="#6b7280" 
                  />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Confirm Password *</Text>
              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.passwordInput}
                  value={formData.confirmPassword}
                  onChangeText={(text) => updateFormData('confirmPassword', text)}
                  placeholder="Confirm password"
                  secureTextEntry={!showConfirmPassword}
                />
                <TouchableOpacity
                  style={styles.passwordToggle}
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  <MaterialCommunityIcons 
                    name={showConfirmPassword ? "eye-off" : "eye"} 
                    size={20} 
                    color="#6b7280" 
                  />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Business Information */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Business Information</Text>
            
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Business Name *</Text>
              <TextInput
                style={styles.input}
                value={formData.businessName}
                onChangeText={(text) => updateFormData('businessName', text)}
                placeholder="Enter business name"
                autoCapitalize="words"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Instagram Handle</Text>
              <View style={styles.prefixContainer}>
                <Text style={styles.prefix}>@</Text>
                <TextInput
                  style={styles.prefixInput}
                  value={formData.instagramHandle}
                  onChangeText={(text) => updateFormData('instagramHandle', text)}
                  placeholder="businessname"
                  autoCapitalize="none"
                />
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Location *</Text>
              <LocationAutocomplete
                value={formData.location}
                onChange={(location) => updateFormData('location', location)}
                placeholder="Enter city/location"
                style={styles.input}
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>WhatsApp Number</Text>
              <View style={styles.phoneContainer}>
                <View style={styles.countryCodeContainer}>
                  <Text style={styles.countryCode}>{formData.countryCode}</Text>
                </View>
                <TextInput
                  style={styles.phoneInput}
                  value={formData.whatsappNumber}
                  onChangeText={(text) => updateFormData('whatsappNumber', text)}
                  placeholder="9096764755"
                  keyboardType="phone-pad"
                />
              </View>
            </View>
          </View>

          <TouchableOpacity 
            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <Text style={styles.submitButtonText}>Creating Account...</Text>
            ) : (
              <>
                <Text style={styles.submitButtonText}>Create Business Account</Text>
                <MaterialCommunityIcons name="arrow-right" size={20} color="white" />
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.loginLink}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.loginText}>
              Already have an account? <Text style={styles.loginLinkText}>Sign In</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 32,
  },
  backButton: {
    alignSelf: 'flex-start',
    marginBottom: 24,
  },
  headerContent: {
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 22,
  },
  form: {
    paddingHorizontal: 24,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  inputContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#ffffff',
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    backgroundColor: '#ffffff',
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
  },
  passwordToggle: {
    paddingHorizontal: 12,
  },
  prefixContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    backgroundColor: '#ffffff',
  },
  prefix: {
    paddingHorizontal: 12,
    fontSize: 16,
    color: '#6b7280',
  },
  prefixInput: {
    flex: 1,
    paddingVertical: 12,
    paddingRight: 12,
    fontSize: 16,
  },
  phoneContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  countryCodeContainer: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginRight: 8,
    backgroundColor: '#f9fafb',
  },
  countryCode: {
    fontSize: 16,
    color: '#374151',
  },
  phoneInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#ffffff',
  },
  submitButton: {
    backgroundColor: '#dc2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 24,
    gap: 8,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  loginLink: {
    alignItems: 'center',
    marginTop: 24,
  },
  loginText: {
    fontSize: 16,
    color: '#6b7280',
  },
  loginLinkText: {
    color: '#dc2626',
    fontWeight: '600',
  },
});