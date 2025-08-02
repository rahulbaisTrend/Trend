import React, { useState, useEffect, useRef } from 'react';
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
  Modal,
  FlatList,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL, API_ENDPOINTS } from '../config/api';
import LocationAutocomplete from '../components/LocationAutocomplete';
import SimpleDatePicker from '../components/SimpleDatePicker';
import SuccessModal from '../components/SuccessModal';
import { auth } from '../services/firebase';

interface FormData {
  // Step 1: Account Creation
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
  // Step 2: Basic Info
  instagramHandle: string;
  displayName: string;
  niche: string;
  instagramFollowers: string;
  bio: string;
  // Step 3: Location & Fees
  location: string;
  languages: string[];
  connectionFee: string;
  // Step 4: Contact Info
  contactEmail: string;
  countryCode: string;
  whatsappNumber: string;
  youtubeChannel: string;
  facebookPage: string;
  // Step 5: Additional Info
  dateOfBirth: string;
  gender: string;
}

const STEPS = [
  { title: 'Account', description: 'Create your account' },
  { title: 'Basic Info', description: 'Instagram & Profile Details' },
  { title: 'Location & Fees', description: 'Location, Languages & Pricing' },
  { title: 'Contact Info', description: 'Email, Phone & Social Links' },
  { title: 'Additional Info', description: 'Date of Birth & Gender' },
  { title: 'Profile Photo', description: 'Upload your profile picture' },
];

const NICHES = [
  'Art & Design', 'Automotive', 'Beauty & Fashion', 'Comedy', 'Education', 
  'Entertainment', 'Finance & Investments', 'Fitness & Health', 'Food & Kitchen', 
  'Gaming', 'Lifestyle', 'Lifestyle & Living', 'News & Publishers', 'Parenting & Kids', 
  'Pets & Animals', 'Photography & Videography', 'Politics & Social', 'Social & politics', 
  'Sports', 'Tech Reviewer', 'Technology', 'Travel & Places', 'UGC Creator', 
  '⁠Business & Startups', '⁠Celebs & Actors', '⁠Home & Decor'
];

const INDIAN_LANGUAGES = [
  'Hindi', 'English', 'Bengali', 'Telugu', 'Marathi', 'Tamil', 'Gujarati',
  'Urdu', 'Kannada', 'Odia', 'Malayalam', 'Punjabi', 'Assamese', 'Sanskrit'
];

const GENDER_OPTIONS = ['Male', 'Female', 'Prefer not to say'];

export default function CreatorSignupScreen() {
  const navigation = useNavigation();
  const { signUp } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showNicheModal, setShowNicheModal] = useState(false);
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [showGenderModal, setShowGenderModal] = useState(false);
  const [generatingBio, setGeneratingBio] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const modalTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const forceModalRef = useRef(false);
  const signupCompletedRef = useRef(false);

  const [formData, setFormData] = useState<FormData>({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    instagramHandle: '',
    displayName: '',
    niche: '',
    instagramFollowers: '',
    bio: '',
    location: '',
    languages: [],
    connectionFee: '',
    contactEmail: '',
    countryCode: '+91',
    whatsappNumber: '',
    youtubeChannel: '',
    facebookPage: '',
    dateOfBirth: '',
    gender: '',
  });

  useEffect(() => {
    // Auto-fill contact email with signup email
    if (formData.email && !formData.contactEmail) {
      setFormData(prev => ({ ...prev, contactEmail: formData.email }));
    }
  }, [formData.email]);

  // Debug state changes
  useEffect(() => {
    console.log('🔄 showSuccessModal state changed to:', showSuccessModal);
  }, [showSuccessModal]);

  // Handle modal display independently of component re-renders
  useEffect(() => {
    if (forceModalRef.current) {
      console.log('🎯 forceModalRef triggered, showing modal');
      setShowSuccessModal(true);
      forceModalRef.current = false;
    }
  }, []);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (modalTimeoutRef.current) {
        clearTimeout(modalTimeoutRef.current);
      }
    };
  }, []);

  const updateFormData = (field: keyof FormData, value: string | string[]) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };





  const generateBio = async () => {
    if (!formData.niche) {
      Alert.alert('Error', 'Please select a niche first to generate a bio.');
      return;
    }

    setGeneratingBio(true);
    try {
      console.log('Bio generation - Using public endpoint (no auth required)');
      
      const response = await fetch(`${API_BASE_URL}/api/generate-bio-public`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          niche: formData.niche,
          instagramHandle: formData.instagramHandle,
          youtubeChannel: formData.youtubeChannel,
        }),
      });

      let data;
      const responseText = await response.text();
      try {
        data = JSON.parse(responseText);
      } catch (jsonError) {
        console.log('Bio API response is not JSON, likely HTML error page');
        console.log('Bio API response:', responseText.substring(0, 200));
        throw new Error(`Server error (${response.status}). Bio generation service unavailable.`);
      }
      
      if (data.success) {
        updateFormData('bio', data.bio);
        Alert.alert('Success', 'Bio generated successfully!');
      } else {
        Alert.alert('Error', data.message || 'Failed to generate bio');
      }
    } catch (error) {
      console.error('Bio generation error:', error);
      Alert.alert('Error', 'Failed to generate bio. Please try again.');
    } finally {
      setGeneratingBio(false);
    }
  };

  const handleSuccessModalClose = () => {
    setShowSuccessModal(false);
    // Navigate to login screen
    (navigation as any).navigate('Login');
  };



  const validateStep = (step: number) => {
    switch (step) {
      case 1:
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
        break;
      case 2:
        if (!formData.instagramHandle.trim()) {
          Alert.alert('Error', 'Instagram handle is required');
          return false;
        }
        if (!formData.displayName.trim()) {
          Alert.alert('Error', 'Display name is required');
          return false;
        }
        if (!formData.niche) {
          Alert.alert('Error', 'Please select a niche');
          return false;
        }
        break;
      case 3:
        if (!formData.location.trim()) {
          Alert.alert('Error', 'Location is required');
          return false;
        }
        if (formData.languages.length === 0) {
          Alert.alert('Error', 'Please select at least one language');
          return false;
        }
        if (!formData.connectionFee || parseInt(formData.connectionFee) < 100) {
          Alert.alert('Error', 'Minimum connection fee is ₹100');
          return false;
        }
        break;
      case 4:
        if (!formData.contactEmail.trim()) {
          Alert.alert('Error', 'Contact email is required');
          return false;
        }
        if (!/\S+@\S+\.\S+/.test(formData.contactEmail)) {
          Alert.alert('Error', 'Please enter a valid contact email');
          return false;
        }
        if (!formData.whatsappNumber.trim()) {
          Alert.alert('Error', 'WhatsApp number is required');
          return false;
        }
        break;
      case 5:
        if (!formData.dateOfBirth) {
          Alert.alert('Error', 'Date of birth is required');
          return false;
        }
        if (!formData.gender) {
          Alert.alert('Error', 'Please select your gender');
          return false;
        }
        break;
    }
    return true;
  };

  const handleSignupCompletion = async () => {
    setLoading(true);
    try {
      console.log('🚀 Starting signup completion...');
      
      // Create Firebase user
      const userCredential = await signUp(formData.email, formData.password, 'creator');
      console.log('✅ Firebase user created:', userCredential.user.uid);

      // Call API to create creator profile
      const token = await userCredential.user.getIdToken();
      console.log('🔑 Token obtained, calling API...');
      
      const profileData = {
        displayName: formData.displayName,
        bio: formData.bio,
        instagramHandle: formData.instagramHandle,
        instagramFollowers: parseInt(formData.instagramFollowers) || 0,
        youtubeChannel: formData.youtubeChannel,
        facebookPage: formData.facebookPage,
        location: formData.location,
        niche: formData.niche,
        languages: formData.languages,
        contactEmail: formData.contactEmail,
        whatsappNumber: formData.countryCode + formData.whatsappNumber,
        connectionFee: parseInt(formData.connectionFee) || 0,
        dateOfBirth: formData.dateOfBirth,
        gender: formData.gender,
      };
      
      console.log('📝 Profile data:', profileData);
      
      const response = await fetch(`${API_BASE_URL}/api/creator/profile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(profileData),
      });

      console.log('📡 API Response status:', response.status);
      
      // Get the raw response text to see what we're actually receiving (same fix as BusinessSignupScreen)
      const responseText = await response.text();
      console.log('📝 Raw response text:', responseText);
      console.log('📝 Response text length:', responseText.length);
      console.log('📝 First 200 chars:', responseText.substring(0, 200));
      console.log('📝 Response starts with HTML?', responseText.startsWith('<'));
      
      if (response.ok) {
        console.log('✅ Creator profile API call successful');
        console.log('📝 Attempting to parse successful response as JSON...');
        try {
          const successData = JSON.parse(responseText);
          console.log('📝 Success response data:', successData);
        } catch (parseError) {
          console.log('📝 Success response is not JSON (but that\'s OK):', parseError);
        }
        
        console.log('🎉 SHOWING SUCCESS MODAL NOW!');
        console.log('🎯 Current showSuccessModal state before:', showSuccessModal);
        
        // Mark signup as completed in ref (persists through re-renders)
        signupCompletedRef.current = true;
        console.log('🎯 Signup completed ref set to true - completion screen should show');
        
        // Also set step to 5 as backup
        setCurrentStep(5);
      } else {
        // Better error handling for non-JSON responses (same as BusinessSignupScreen)
        let errorMessage = 'Failed to create creator profile';
        console.log('📝 Error response text:', responseText);
        
        try {
          const errorData = JSON.parse(responseText);
          errorMessage = errorData.error || errorData.message || errorMessage;
          console.log('📝 Parsed error data:', errorData);
        } catch (jsonError) {
          console.log('📝 Response is not JSON, using default error message');
          errorMessage = `Server error (${response.status}). Please try again.`;
        }
        
        throw new Error(errorMessage);
      }
    } catch (error) {
      console.error('❌ Signup failed:', error);
      Alert.alert('Error', `Failed to create profile: ${error}`);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      if (currentStep === 4) {
        // Complete signup after step 4 (date/gender)
        handleSignupCompletion();
      } else {
        setCurrentStep(prev => Math.min(prev + 1, 4));
      }
    }
  };

  const handlePrevious = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleLanguageToggle = (language: string) => {
    const currentLanguages = formData.languages;
    if (currentLanguages.includes(language)) {
      updateFormData('languages', currentLanguages.filter(l => l !== language));
    } else {
      if (currentLanguages.length >= 3) {
        Alert.alert('Limit Reached', 'You can select maximum 3 languages');
        return;
      }
      updateFormData('languages', [...currentLanguages, language]);
    }
  };

  const handleSubmit = async () => {
    if (!validateStep(4)) return;

    setLoading(true);
    try {
      // Create Firebase user
      const userCredential = await signUp(formData.email, formData.password, 'creator');
      console.log('✅ Firebase user created:', userCredential.user.uid);

      // Get Firebase token
      const token = await userCredential.user.getIdToken();
      
      // First, create/ensure base user exists in database
      console.log('🔄 Creating base user in database...');
      const userResponse = await fetch(`${API_BASE_URL}/api/auth/user`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (!userResponse.ok) {
        throw new Error('Failed to create base user in database');
      }
      
      const userData = await userResponse.json();
      console.log('✅ Base user created/verified:', userData);

      // Now create creator profile
      const profileResponse = await fetch(`${API_BASE_URL}/api/creator-profile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          instagramHandle: formData.instagramHandle,
          displayName: formData.displayName,
          niche: formData.niche,
          instagramFollowers: parseInt(formData.instagramFollowers) || 0,
          bio: formData.bio,
          location: formData.location,
          languages: formData.languages,
          connectionFee: parseInt(formData.connectionFee),
          contactEmail: formData.contactEmail,
          countryCode: formData.countryCode,
          whatsappNumber: formData.whatsappNumber,
          youtubeChannel: formData.youtubeChannel,
          facebookPage: formData.facebookPage,
          dateOfBirth: formData.dateOfBirth,
          gender: formData.gender,
        }),
      });

      if (profileResponse.ok) {
        console.log('✅ Creator profile created successfully');
        console.log('🎉 SHOWING SUCCESS MODAL NOW!');
        console.log('🎯 Current showSuccessModal state before:', showSuccessModal);
        console.log('🎯 setShowSuccessModal(true) called!');
        setShowSuccessModal(true);
        
        // Force immediate state check
        setTimeout(() => {
          console.log('🔍 State check after 100ms:', showSuccessModal);
        }, 100);
        
        // Emergency manual state update
        setTimeout(() => {
          console.log('🚨 EMERGENCY STATE UPDATE - showSuccessModal should be:', true);
          setShowSuccessModal(prevState => {
            console.log('🚨 EMERGENCY SETTER - prevState:', prevState, '-> setting to: true');
            return true;
          });
        }, 200);
      } else {
        // Handle JSON parsing error gracefully
        let errorMessage = 'Failed to create creator profile';
        try {
          const errorData = await profileResponse.json();
          errorMessage = errorData.error || errorMessage;
        } catch (jsonError) {
          console.log('Response is not JSON, likely HTML error page');
          const textResponse = await profileResponse.text();
          console.log('Server response:', textResponse.substring(0, 200));
          errorMessage = `Server error (${profileResponse.status}). Please try again.`;
        }
        throw new Error(errorMessage);
      }
    } catch (error) {
      console.error('❌ Creator signup error:', error);
      Alert.alert('Error', (error as Error).message || 'Failed to create account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderStepContent = () => {
    // Always show completion screen if signup was completed (persists through re-renders)
    if (signupCompletedRef.current) {
      console.log('🎯 Rendering completion screen from signupCompletedRef');
      return (
        <View style={[styles.stepContent, styles.completionContent]}>
          <MaterialCommunityIcons name="check-circle" size={80} color="#10b981" />
          <Text style={styles.completionTitle}>Account Created!</Text>
          <Text style={styles.completionDescription}>
            TrendCollab! Your creator profile has been set up successfully.
          </Text>
          <View style={styles.completionFeatures}>
            <View style={styles.completionFeature}>
              <MaterialCommunityIcons name="magnify" size={20} color="#dc2626" />
              <Text style={styles.completionFeatureText}>Browse campaign briefs</Text>
            </View>
            <View style={styles.completionFeature}>
              <MaterialCommunityIcons name="file-document-outline" size={20} color="#dc2626" />
              <Text style={styles.completionFeatureText}>Submit proposals</Text>
            </View>
            <View style={styles.completionFeature}>
              <MaterialCommunityIcons name="currency-inr" size={20} color="#dc2626" />
              <Text style={styles.completionFeatureText}>Earn from collaborations</Text>
            </View>
          </View>
          
          <TouchableOpacity
            style={styles.getStartedButton}
            onPress={() => {
              console.log('🎯 Get Started button pressed, navigating to Main');
              navigation.navigate('Main' as never);
            }}
          >
            <Text style={styles.getStartedButtonText}>Get Started</Text>
          </TouchableOpacity>
        </View>
      );
    }
    
    switch (currentStep) {
      case 1:
        return (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Create Your Account</Text>
            <Text style={styles.stepDescription}>
              Let's start by creating your TrendCollab account
            </Text>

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
        );

      case 2:
        return (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Basic Information</Text>
            <Text style={styles.stepDescription}>
              Tell us about your Instagram profile and content niche
            </Text>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Instagram Handle *</Text>
              <View style={styles.prefixContainer}>
                <Text style={styles.prefix}>@</Text>
                <TextInput
                  style={styles.prefixInput}
                  value={formData.instagramHandle}
                  onChangeText={(text) => updateFormData('instagramHandle', text)}
                  placeholder="username"
                  autoCapitalize="none"
                />
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Display Name *</Text>
              <TextInput
                style={styles.input}
                value={formData.displayName}
                onChangeText={(text) => updateFormData('displayName', text)}
                placeholder="Enter display name"
                autoCapitalize="words"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Content Niche *</Text>
              <TouchableOpacity
                style={styles.selectButton}
                onPress={() => setShowNicheModal(true)}
              >
                <Text style={[styles.selectButtonText, formData.niche ? styles.selectButtonTextSelected : null]}>
                  {formData.niche || 'Select your niche'}
                </Text>
                <MaterialCommunityIcons name="chevron-down" size={20} color="#6b7280" />
              </TouchableOpacity>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Instagram Followers</Text>
              <TextInput
                style={styles.input}
                value={formData.instagramFollowers}
                onChangeText={(text) => {
                  // Only allow numeric input
                  const numericText = text.replace(/[^0-9]/g, '');
                  updateFormData('instagramFollowers', numericText);
                }}
                placeholder="Enter follower count"
                keyboardType="numeric"
              />
            </View>

            <View style={styles.inputContainer}>
              <View style={styles.bioHeaderContainer}>
                <Text style={styles.label}>Bio</Text>
                <TouchableOpacity
                  style={[styles.generateBioButton, generatingBio && styles.generateBioButtonDisabled]}
                  onPress={generateBio}
                  disabled={generatingBio}
                >
                  <MaterialCommunityIcons 
                    name="brain" 
                    size={16} 
                    color={generatingBio ? "#6b7280" : "#dc2626"} 
                  />
                  <Text style={[styles.generateBioButtonText, generatingBio && styles.generateBioButtonTextDisabled]}>
                    {generatingBio ? 'Generating...' : 'AI Generate'}
                  </Text>
                </TouchableOpacity>
              </View>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.bio}
                onChangeText={(text) => updateFormData('bio', text)}
                placeholder="Tell us about yourself and your content..."
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>
          </View>
        );

      case 3:
        return (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Location & Pricing</Text>
            <Text style={styles.stepDescription}>
              Where are you located and what are your rates?
            </Text>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Location *</Text>
              <LocationAutocomplete
                value={formData.location}
                onChange={(location) => updateFormData('location', location)}
                placeholder="Enter city/location"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Languages * (Max 3)</Text>
              <TouchableOpacity
                style={styles.selectButton}
                onPress={() => setShowLanguageModal(true)}
              >
                <Text style={[styles.selectButtonText, formData.languages.length > 0 && styles.selectButtonTextSelected]}>
                  {formData.languages.length > 0 ? `${formData.languages.length} languages selected` : 'Select languages'}
                </Text>
                <MaterialCommunityIcons name="chevron-down" size={20} color="#6b7280" />
              </TouchableOpacity>
              {formData.languages.length > 0 && (
                <View style={styles.selectedItems}>
                  {formData.languages.map((lang, index) => (
                    <View key={index} style={styles.selectedItem}>
                      <Text style={styles.selectedItemText}>{lang}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Connection Fee (₹) *</Text>
              <TextInput
                style={styles.input}
                value={formData.connectionFee}
                onChangeText={(text) => {
                  // Only allow numeric input
                  const numericText = text.replace(/[^0-9]/g, '');
                  updateFormData('connectionFee', numericText);
                }}
                placeholder="Minimum ₹100"
                keyboardType="numeric"
              />
              <Text style={styles.helperText}>
                Fee businesses pay to get your contact details. TrendCollab keeps 50% platform fee.
              </Text>
            </View>
          </View>
        );

      case 4:
        return (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Contact & Social</Text>
            <Text style={styles.stepDescription}>
              How can businesses reach out to you?
            </Text>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Contact Email *</Text>
              <TextInput
                style={styles.input}
                value={formData.contactEmail}
                onChangeText={(text) => updateFormData('contactEmail', text)}
                placeholder="Enter contact email"
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>WhatsApp Number *</Text>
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

            <View style={styles.inputContainer}>
              <Text style={styles.label}>YouTube Channel</Text>
              <TextInput
                style={styles.input}
                value={formData.youtubeChannel}
                onChangeText={(text) => updateFormData('youtubeChannel', text)}
                placeholder="YouTube channel URL"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Facebook Page</Text>
              <TextInput
                style={styles.input}
                value={formData.facebookPage}
                onChangeText={(text) => updateFormData('facebookPage', text)}
                placeholder="Facebook page URL"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Date of Birth</Text>
              <SimpleDatePicker
                value={formData.dateOfBirth}
                onChange={(date) => updateFormData('dateOfBirth', date)}
                placeholder="Select your date of birth"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Gender</Text>
              <TouchableOpacity
                style={styles.selectButton}
                onPress={() => setShowGenderModal(true)}
              >
                <Text style={[styles.selectButtonText, formData.gender && formData.gender.trim() ? styles.selectButtonTextSelected : null]}>
                  {formData.gender || 'Select gender'}
                </Text>
                <MaterialCommunityIcons name="chevron-down" size={20} color="#6b7280" />
              </TouchableOpacity>
            </View>
          </View>
        );

      case 5:
        return (
          <View style={[styles.stepContent, styles.completionContent]}>
            <MaterialCommunityIcons name="check-circle" size={80} color="#10b981" />
            <Text style={styles.completionTitle}>Account Created!</Text>
            <Text style={styles.completionDescription}>
              TrendCollab! Your creator profile has been set up successfully.
            </Text>
            <View style={styles.completionFeatures}>
              <View style={styles.completionFeature}>
                <MaterialCommunityIcons name="magnify" size={20} color="#dc2626" />
                <Text style={styles.completionFeatureText}>Browse campaign briefs</Text>
              </View>
              <View style={styles.completionFeature}>
                <MaterialCommunityIcons name="file-document-outline" size={20} color="#dc2626" />
                <Text style={styles.completionFeatureText}>Submit proposals</Text>
              </View>
              <View style={styles.completionFeature}>
                <MaterialCommunityIcons name="currency-inr" size={20} color="#dc2626" />
                <Text style={styles.completionFeatureText}>Earn from collaborations</Text>
              </View>
            </View>
            
            <TouchableOpacity
              style={styles.getStartedButton}
              onPress={() => {
                // Navigation will be handled by auth state change
                // User will automatically be redirected to main app after successful signup
              }}
            >
              <Text style={styles.getStartedButtonText}>Get Started</Text>
            </TouchableOpacity>
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
    >
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => currentStep > 1 ? handlePrevious() : navigation.goBack()}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color="#374151" />
        </TouchableOpacity>
        <View style={styles.progressContainer}>
          <Text style={styles.progressText}>Step {currentStep} of 5</Text>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${(currentStep / 5) * 100}%` }]} />
          </View>
        </View>
      </View>

      <ScrollView 
        style={styles.scrollView} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {renderStepContent()}
      </ScrollView>

      {currentStep < 5 && (
        <View style={styles.footer}>
          {currentStep > 1 && (
            <TouchableOpacity style={styles.secondaryButton} onPress={handlePrevious}>
              <Text style={styles.secondaryButtonText}>Previous</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity 
            style={[styles.primaryButton, loading && styles.primaryButtonDisabled]}
            onPress={handleNext}
            disabled={loading}
          >
            <Text style={styles.primaryButtonText}>
              {loading ? 'Creating...' : (currentStep === 4 ? 'Complete Signup' : 'Next')}
            </Text>
            {!loading && <MaterialCommunityIcons name="arrow-right" size={20} color="white" />}
          </TouchableOpacity>
        </View>
      )}

      {/* Niche Selection Modal */}
      <Modal visible={showNicheModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Your Niche</Text>
              <TouchableOpacity onPress={() => setShowNicheModal(false)}>
                <MaterialCommunityIcons name="close" size={24} color="#374151" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={NICHES}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.modalOption, formData.niche === item && styles.modalOptionSelected]}
                  onPress={() => {
                    updateFormData('niche', item);
                    setShowNicheModal(false);
                  }}
                >
                  <Text style={[styles.modalOptionText, formData.niche === item && styles.modalOptionTextSelected]}>
                    {item}
                  </Text>
                  {formData.niche === item && (
                    <MaterialCommunityIcons name="check" size={20} color="#dc2626" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* Language Selection Modal */}
      <Modal visible={showLanguageModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Languages (Max 3)</Text>
              <TouchableOpacity onPress={() => setShowLanguageModal(false)}>
                <MaterialCommunityIcons name="close" size={24} color="#374151" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={INDIAN_LANGUAGES}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.modalOption, formData.languages.includes(item) && styles.modalOptionSelected]}
                  onPress={() => handleLanguageToggle(item)}
                >
                  <Text style={[styles.modalOptionText, formData.languages.includes(item) && styles.modalOptionTextSelected]}>
                    {item}
                  </Text>
                  {formData.languages.includes(item) && (
                    <MaterialCommunityIcons name="check" size={20} color="#dc2626" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* Gender Selection Modal */}
      <Modal visible={showGenderModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Gender</Text>
              <TouchableOpacity onPress={() => setShowGenderModal(false)}>
                <MaterialCommunityIcons name="close" size={24} color="#374151" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={GENDER_OPTIONS}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.modalOption, formData.gender === item && styles.modalOptionSelected]}
                  onPress={() => {
                    updateFormData('gender', item);
                    setShowGenderModal(false);
                  }}
                >
                  <Text style={[styles.modalOptionText, formData.gender === item && styles.modalOptionTextSelected]}>
                    {item}
                  </Text>
                  {formData.gender === item && (
                    <MaterialCommunityIcons name="check" size={20} color="#dc2626" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>



      {/* Success Modal */}
      <SuccessModal
        visible={showSuccessModal}
        onClose={handleSuccessModalClose}
      />

    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  backButton: {
    marginRight: 16,
  },
  progressContainer: {
    flex: 1,
  },
  progressText: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#f3f4f6',
    borderRadius: 2,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#dc2626',
    borderRadius: 2,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8,
  },
  stepDescription: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 32,
    lineHeight: 22,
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
  helperText: {
    fontSize: 12,
    color: '#f97316',
    marginTop: 4,
    lineHeight: 16,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  bioHeaderContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  generateBioButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  generateBioButtonDisabled: {
    backgroundColor: '#f9fafb',
    borderColor: '#e5e7eb',
  },
  generateBioButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#dc2626',
    marginLeft: 4,
  },
  generateBioButtonTextDisabled: {
    color: '#6b7280',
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
  selectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
  },
  selectButtonText: {
    fontSize: 16,
    color: '#9ca3af',
  },
  selectButtonTextSelected: {
    color: '#374151',
  },
  selectedItems: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
    gap: 8,
  },
  selectedItem: {
    backgroundColor: '#dc2626',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  selectedItemText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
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
  footer: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
    gap: 12,
  },
  secondaryButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#d1d5db',
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  primaryButton: {
    flex: 2,
    backgroundColor: '#dc2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  primaryButtonDisabled: {
    opacity: 0.6,
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  completionContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  completionTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#111827',
    marginTop: 24,
    marginBottom: 12,
  },
  completionDescription: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  completionFeatures: {
    gap: 16,
  },
  completionFeature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  completionFeatureText: {
    fontSize: 16,
    color: '#374151',
  },
  getStartedButton: {
    backgroundColor: '#dc2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    marginTop: 32,
    alignSelf: 'stretch',
  },
  getStartedButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  photoUploadContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  photoUploadButton: {
    backgroundColor: '#dc2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    gap: 8,
    marginTop: 32,
    marginBottom: 16,
  },
  photoUploadButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  skipPhotoButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  skipPhotoButtonText: {
    fontSize: 14,
    color: '#6b7280',
    textDecorationLine: 'underline',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  modalOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f9fafb',
  },
  modalOptionSelected: {
    backgroundColor: '#fef2f2',
  },
  modalOptionText: {
    fontSize: 16,
    color: '#374151',
  },
  modalOptionTextSelected: {
    color: '#dc2626',
    fontWeight: '500',
  },
  inputText: {
    fontSize: 16,
    color: '#374151',
    flex: 1,
  },
  placeholder: {
    color: '#9CA3AF',
  },

  modalButton: {
    backgroundColor: '#dc2626',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  modalButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});