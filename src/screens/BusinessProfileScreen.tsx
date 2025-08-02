import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TouchableOpacity, Image, StatusBar } from 'react-native';
import { Card, Title, Button, TextInput, Chip, Avatar, Checkbox, Divider, ProgressBar, Menu } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config/api';
import { launchImageLibraryAsync, requestMediaLibraryPermissionsAsync, MediaTypeOptions } from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';

const INDUSTRIES = [
  'Technology',
  'Healthcare', 
  'Finance',
  'Education',
  'Retail',
  'Manufacturing',
  'Real Estate',
  'Food & Beverage',
  'Fashion',
  'Entertainment',
  'Consulting',
  'Marketing',
  'Other',
];

// Removed COMPANY_SIZES as requested by user

const COUNTRY_CODES = [
  { code: '+91', country: 'India' },
  { code: '+1', country: 'USA' },
  { code: '+44', country: 'UK' },
  { code: '+86', country: 'China' },
  { code: '+81', country: 'Japan' },
];

interface ProfileData {
  businessName?: string;
  description?: string;
  industry?: string;
  location?: string;
  contactEmail?: string;
  contactPhone?: string;
  countryCode?: string;
  whatsappNumber?: string;
  instagramHandle?: string;
  logoUrl?: string;
}

interface LocationSuggestion {
  place_id: string;
  description: string;
}

export default function BusinessProfileScreen() {
  const { user, logout } = useAuth();
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<ProfileData>({});
  const [isEditing, setIsEditing] = useState(false);
  
  // State variables for enhanced functionality
  const [locationSuggestions, setLocationSuggestions] = useState<LocationSuggestion[]>([]);
  const [showLocationSuggestions, setShowLocationSuggestions] = useState(false);
  const [showIndustryMenu, setShowIndustryMenu] = useState(false);
  // Removed showCompanySizeMenu as requested by user
  const [showCountryCodeMenu, setShowCountryCodeMenu] = useState(false);
  const [profileScore, setProfileScore] = useState(0);

  useEffect(() => {
    if (user) {
      loadProfile();
    }
  }, [user]);

  const loadProfile = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      console.log('[BUSINESS-PROFILE] Loading profile for user:', user.uid);
      console.log('[BUSINESS-PROFILE] API_BASE_URL:', API_BASE_URL);
      const token = await user.getIdToken();
      
      // First, let's test the simple test endpoint to verify connectivity
      const testUrl = `${API_BASE_URL}/api/business-profile/test`;
      console.log('[BUSINESS-PROFILE] Testing connectivity with:', testUrl);
      
      const testResponse = await fetch(testUrl, {
        headers: {
          'Accept': 'application/json',
        },
      });
      
      console.log('[BUSINESS-PROFILE] Test response status:', testResponse.status);
      const testText = await testResponse.text();
      console.log('[BUSINESS-PROFILE] Test response:', testText);
      
      if (!testResponse.ok) {
        throw new Error(`Test endpoint failed: ${testResponse.status} - ${testText}`);
      }
      
      // Now try the actual business profile endpoint
      const requestUrl = `${API_BASE_URL}/api/business-profile`;
      console.log('[BUSINESS-PROFILE] Making request to:', requestUrl);
      
      const response = await fetch(requestUrl, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });
      
      console.log('[BUSINESS-PROFILE] Response status:', response.status);
      console.log('[BUSINESS-PROFILE] Response headers:', Object.fromEntries(response.headers.entries()));

      if (response.ok) {
        const responseText = await response.text();
        console.log('[BUSINESS-PROFILE] Raw response:', responseText);
        
        let profileData;
        try {
          profileData = JSON.parse(responseText);
          console.log('[BUSINESS-PROFILE] Profile loaded successfully:', profileData);
        } catch (parseError) {
          console.error('[BUSINESS-PROFILE] JSON parse error:', parseError);
          console.error('[BUSINESS-PROFILE] Response was:', responseText);
          throw new Error('Server returned invalid JSON response');
        }
        setProfile({
          businessName: profileData.businessName || '',
          description: profileData.description || '',
          industry: profileData.industry || '',
          location: profileData.location || '',
          contactEmail: profileData.contactEmail || user?.email || '',
          contactPhone: profileData.contactPhone || '',
          countryCode: profileData.countryCode || '+91',
          whatsappNumber: profileData.whatsappNumber || '',
          instagramHandle: profileData.instagramHandle || '',
          logoUrl: profileData.logoUrl || '',
        });
        calculateProfileScore(profileData);
      } else {
        const errorText = await response.text();
        console.error('[BUSINESS-PROFILE] Failed to load profile - Response not OK:', response.status);
        console.error('[BUSINESS-PROFILE] Error response:', errorText);
        
        if (response.status === 404) {
          // Business profile doesn't exist yet - this is normal for new users
          console.log('[BUSINESS-PROFILE] Business profile not found - user needs to create one');
          setProfile({
            businessName: '',
            description: '',
            industry: '',
            location: '',
            contactEmail: user?.email || '',
            contactPhone: '',
            countryCode: '+91',
            whatsappNumber: '',
            instagramHandle: '',
            logoUrl: '',
          });
          calculateProfileScore({});
        } else {
          throw new Error(`HTTP ${response.status}: ${errorText}`);
        }
      }
    } catch (error) {
      console.error('[BUSINESS-PROFILE] Failed to load profile:', error);
      Alert.alert('Error', 'Failed to load profile data');
    } finally {
      setLoading(false);
    }
  };

  const calculateProfileScore = (profileData: any) => {
    const fields = [
      'businessName', 'description', 'industry', 
      'location', 'contactEmail', 'contactPhone', 'whatsappNumber',
      'instagramHandle', 'websiteUrl', 'logoUrl'
    ];
    
    const filledFields = fields.filter(field => profileData[field] && profileData[field] !== '');
    const score = Math.round((filledFields.length / fields.length) * 100);
    setProfileScore(score);
  };

  const pickImage = async () => {
    try {
      // Request permission
      const permissionResult = await requestMediaLibraryPermissionsAsync();
      
      if (permissionResult.granted === false) {
        Alert.alert('Permission Required', 'Permission to access camera roll is required!');
        return;
      }

      // Pick image
      const result = await launchImageLibraryAsync({
        mediaTypes: MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const imageUri = result.assets[0].uri;
        console.log('[BUSINESS-PROFILE] Image selected:', imageUri);
        
        try {
          // Convert image to base64 for storage using React Native FileSystem
          const base64 = await FileSystem.readAsStringAsync(imageUri, {
            encoding: FileSystem.EncodingType.Base64,
          });
          
          // Create a proper data URI
          const base64data = `data:image/jpeg;base64,${base64}`;
          console.log('[BUSINESS-PROFILE] Converting to base64 for storage');
          
          // Update with base64 data that will persist across app sessions
          updateField('logoUrl', base64data);
          Alert.alert('Success', 'Logo updated successfully! Please save your profile to persist changes.');
        } catch (error) {
          console.error('[BUSINESS-PROFILE] Error converting image:', error);
          // Fallback to local URI (will work during current session only)
          updateField('logoUrl', imageUri);
          Alert.alert('Success', 'Logo updated successfully! Please save your profile to persist changes.');
        }
      }
    } catch (error) {
      console.error('[BUSINESS-PROFILE] Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    }
  };

  const searchLocations = async (input: string) => {
    if (!input || input.length < 2) {
      setLocationSuggestions([]);
      setShowLocationSuggestions(false);
      return;
    }

    try {
      const token = await user?.getIdToken();
      const response = await fetch(`${API_BASE_URL}/api/places/autocomplete`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ input }),
      });

      if (response.ok) {
        const data = await response.json();
        setLocationSuggestions(data.predictions || []);
        setShowLocationSuggestions(true);
      }
    } catch (error) {
      console.error('Failed to search locations:', error);
    }
  };

  const selectLocation = (suggestion: LocationSuggestion) => {
    updateField('location', suggestion.description);
    setShowLocationSuggestions(false);
    setLocationSuggestions([]);
  };

  const saveProfile = async () => {
    if (!user) return;

    // Validate profile before saving
    if (!validateProfile()) {
      return;
    }

    try {
      setSaving(true);
      const token = await user.getIdToken();
      
      // Remove database-managed fields before sending
      const profileToSave = {
        businessName: profile.businessName,
        description: profile.description,
        industry: profile.industry,
        location: profile.location,
        contactEmail: profile.contactEmail,
        contactPhone: profile.contactPhone,
        whatsappNumber: profile.whatsappNumber,
        countryCode: profile.countryCode,
        instagramHandle: profile.instagramHandle,
        websiteUrl: profile.websiteUrl,
        logoUrl: profile.logoUrl,
      };
      
      console.log('[BUSINESS-PROFILE] Saving profile with data:', profileToSave);
      
      const response = await fetch(`${API_BASE_URL}/api/business-profile`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(profileToSave),
      });

      if (response.ok) {
        const updatedProfile = await response.json();
        console.log('[BUSINESS-PROFILE] Profile saved successfully:', updatedProfile);
        
        // Update local state with saved data
        setProfile(updatedProfile);
        calculateProfileScore(updatedProfile);
        setIsEditing(false);
        
        Alert.alert('Success', 'Profile updated successfully!');
      } else {
        const errorData = await response.text();
        console.error('[BUSINESS-PROFILE] Failed to save profile:', response.status, errorData);
        Alert.alert('Error', 'Failed to update profile. Please try again.');
      }
    } catch (error) {
      console.error('[BUSINESS-PROFILE] Save error:', error);
      Alert.alert('Error', 'Network error. Please check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  const updateField = (field: string, value: any) => {
    setProfile(prev => ({ ...prev, [field]: value }));
  };

  const validateProfile = () => {
    if (!profile.businessName?.trim()) {
      Alert.alert('Validation Error', 'Business name is required');
      return false;
    }
    
    if (profile.contactEmail && !isValidEmail(profile.contactEmail)) {
      Alert.alert('Validation Error', 'Please enter a valid email address');
      return false;
    }
    
    // Remove logo URL validation since field is hidden and managed through image picker
    // if (profile.logoUrl && !isValidUrl(profile.logoUrl)) {
    //   Alert.alert('Validation Error', 'Please enter a valid logo URL (starting with http:// or https://)');
    //   return false;
    // }
    
    if (profile.whatsappNumber && profile.whatsappNumber.length < 10) {
      Alert.alert('Validation Error', 'WhatsApp number should be at least 10 digits');
      return false;
    }
    
    return true;
  };

  const isValidEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const isValidUrl = (url: string) => {
    const urlRegex = /^https?:\/\/.+/i;
    return urlRegex.test(url);
  };

  const handleDeleteAccount = async () => {
    try {
      const token = await user?.getIdToken();
      if (!token) {
        Alert.alert('Error', 'Authentication required. Please sign in again.');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/api/auth/delete-account`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        Alert.alert(
          'Account Deleted',
          'Your account has been permanently deleted. You will be signed out.',
          [
            {
              text: 'OK',
              onPress: () => {
                logout();
              },
            },
          ]
        );
      } else {
        const errorData = await response.json();
        Alert.alert('Error', errorData.message || 'Failed to delete account. Please try again.');
      }
    } catch (error) {
      console.error('[BUSINESS-PROFILE] Account deletion error:', error);
      Alert.alert('Error', 'Network error. Please check your connection and try again.');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <MaterialCommunityIcons name="loading" size={40} color="#dc2626" />
        <Text style={styles.loadingText}>Loading profile...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor="#dc2626" barStyle="light-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => navigation.goBack()}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Business Profile</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView 
        style={styles.scrollView} 
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Header Card */}
        <Card style={styles.profileCard}>
          <Card.Content style={styles.profileContent}>
            <TouchableOpacity 
              style={styles.avatarContainer}
              onPress={() => {
                if (isEditing) {
                  pickImage();
                }
              }}
            >
              {profile.logoUrl ? (
                <Image 
                  source={{ uri: profile.logoUrl }} 
                  style={styles.avatarImage}
                  onError={() => {
                    console.log('[BUSINESS-PROFILE] Image failed to load, showing fallback');
                    updateField('logoUrl', ''); // Clear invalid URL
                  }}
                />
              ) : (
                <Avatar.Text 
                  size={80} 
                  label={profile.businessName?.substring(0, 2)?.toUpperCase() || 'BU'} 
                  style={styles.avatar}
                />
              )}
              {isEditing && (
                <View style={styles.imageUploadOverlay}>
                  <MaterialCommunityIcons name="camera" size={20} color="white" />
                </View>
              )}
            </TouchableOpacity>
            
            <Title style={styles.name}>{profile.businessName || 'Business Profile'}</Title>
            <Text style={styles.email}>{user?.email}</Text>
            
            {/* Profile Score */}
            <View style={styles.profileScoreContainer}>
              <Text style={styles.profileScoreLabel}>Profile Completion: {profileScore}%</Text>
              <ProgressBar 
                progress={profileScore / 100} 
                color={profileScore >= 80 ? '#16a34a' : profileScore >= 60 ? '#f59e0b' : '#dc2626'}
                style={styles.progressBar}
              />
            </View>

            <Button
              mode={isEditing ? "contained" : "outlined"}
              style={[styles.editButton, isEditing && styles.saveButton]}
              labelStyle={[styles.editButtonText, isEditing && styles.saveButtonText]}
              onPress={isEditing ? saveProfile : () => setIsEditing(!isEditing)}
              disabled={saving}
              loading={saving}
            >
              {isEditing ? 'Save Profile' : 'Edit Profile'}
            </Button>
          </Card.Content>
        </Card>

      {/* Basic Info Card */}
      <Card style={styles.card}>
        <Card.Content>
          <Text style={styles.sectionTitle}>Basic Information</Text>
          
          <TextInput
            label="Business Name"
            value={profile.businessName || ''}
            onChangeText={(text) => updateField('businessName', text)}
            style={styles.input}
            disabled={!isEditing}
            mode="outlined"
          />

          <TextInput
            label="Description"
            value={profile.description || ''}
            onChangeText={(text) => updateField('description', text)}
            style={[styles.input, isEditing && styles.bioInput]}
            disabled={!isEditing}
            mode="outlined"
            multiline
            numberOfLines={isEditing ? undefined : 3}
            placeholder="Tell people about your business..."
            contentStyle={isEditing ? { minHeight: 100 } : undefined}
          />

          <View>
            <TextInput
              label="Location"
              value={profile.location || ''}
              onChangeText={(text) => {
                updateField('location', text);
                if (isEditing) searchLocations(text);
              }}
              style={styles.input}
              disabled={!isEditing}
              mode="outlined"
              right={isEditing ? <TextInput.Icon icon="map-marker" /> : undefined}
            />
            {showLocationSuggestions && isEditing && (
              <Card style={styles.suggestionsCard}>
                <Card.Content style={styles.suggestionsContent}>
                  {locationSuggestions.map((suggestion, index) => (
                    <TouchableOpacity
                      key={index}
                      style={styles.suggestionItem}
                      onPress={() => selectLocation(suggestion)}
                    >
                      <Text style={styles.suggestionText}>{suggestion.description}</Text>
                    </TouchableOpacity>
                  ))}
                </Card.Content>
              </Card>
            )}
          </View>

          <Menu
            visible={showIndustryMenu}
            onDismiss={() => setShowIndustryMenu(false)}
            anchor={
              <TouchableOpacity 
                onPress={() => {
                  console.log('[BUSINESS-PROFILE] Industry field touched, editing:', isEditing);
                  if (isEditing) {
                    setShowIndustryMenu(true);
                  }
                }}
                disabled={!isEditing}
                activeOpacity={isEditing ? 0.7 : 1}
              >
                <TextInput
                  label="Industry"
                  value={profile.industry || ''}
                  style={styles.input}
                  disabled={true}
                  mode="outlined"
                  right={isEditing ? <TextInput.Icon icon="chevron-down" /> : undefined}
                  pointerEvents="none"
                />
              </TouchableOpacity>
            }
          >
            {INDUSTRIES.map((industry) => (
              <Menu.Item
                key={industry}
                onPress={() => {
                  updateField('industry', industry);
                  setShowIndustryMenu(false);
                }}
                title={industry}
              />
            ))}
          </Menu>

          {/* Company Size field removed as requested by user */}
        </Card.Content>
      </Card>

      {/* Contact Information Card */}
      <Card style={styles.card}>
        <Card.Content>
          <Text style={styles.sectionTitle}>Contact Information</Text>
          
          <TextInput
            label="Contact Email"
            value={profile.contactEmail || ''}
            onChangeText={(text) => updateField('contactEmail', text)}
            style={styles.input}
            disabled={!isEditing}
            mode="outlined"
            keyboardType="email-address"
          />

          <TextInput
            label="Contact Phone"
            value={profile.contactPhone || ''}
            onChangeText={(text) => {
              // Only allow numbers, spaces, dashes, and plus signs
              const cleanedText = text.replace(/[^0-9\s\-\+]/g, '');
              updateField('contactPhone', cleanedText);
            }}
            style={styles.input}
            disabled={!isEditing}
            mode="outlined"
            keyboardType="phone-pad"
            placeholder="e.g., +91 98765 43210"
          />

          <View style={styles.phoneContainer}>
            <View style={styles.countryCodeContainer}>
              <Menu
                visible={showCountryCodeMenu}
                onDismiss={() => setShowCountryCodeMenu(false)}
                anchor={
                  <TouchableOpacity 
                    onPress={() => isEditing && setShowCountryCodeMenu(true)}
                    disabled={!isEditing}
                  >
                    <TextInput
                      label="Code"
                      value={profile.countryCode || '+91'}
                      style={styles.countryCodeInput}
                      disabled={true}
                      mode="outlined"
                      right={isEditing ? <TextInput.Icon icon="chevron-down" /> : undefined}
                    />
                  </TouchableOpacity>
                }
              >
                {COUNTRY_CODES.map((item) => (
                  <Menu.Item
                    key={item.code}
                    onPress={() => {
                      updateField('countryCode', item.code);
                      setShowCountryCodeMenu(false);
                    }}
                    title={`${item.code} (${item.country})`}
                  />
                ))}
              </Menu>
            </View>
            
            <TextInput
              label="WhatsApp Number"
              value={profile.whatsappNumber || ''}
              onChangeText={(text) => {
                // Only allow numbers
                const cleanedText = text.replace(/[^0-9]/g, '');
                updateField('whatsappNumber', cleanedText);
              }}
              style={styles.whatsappInput}
              disabled={!isEditing}
              mode="outlined"
              keyboardType="phone-pad"
              placeholder="e.g., 9876543210"
            />
          </View>
        </Card.Content>
      </Card>

      {/* Social Media Card */}
      <Card style={styles.card}>
        <Card.Content>
          <Text style={styles.sectionTitle}>Social Media & Branding</Text>
          
          <TextInput
            label="Instagram Handle"
            value={profile.instagramHandle || ''}
            onChangeText={(text) => {
              // Remove @ if user types it and clean the text
              let cleanedText = text.replace(/^@+/, '').trim();
              // Only allow alphanumeric, underscores, and dots
              cleanedText = cleanedText.replace(/[^a-zA-Z0-9_.]/g, '');
              updateField('instagramHandle', cleanedText);
            }}
            style={styles.input}
            disabled={!isEditing}
            mode="outlined"
            placeholder="yourbusiness (without @)"
            left={<TextInput.Affix text="@" />}
          />

          <TextInput
            label="Website URL"
            value={profile.websiteUrl || ''}
            onChangeText={(text) => updateField('websiteUrl', text)}
            style={styles.input}
            disabled={!isEditing}
            mode="outlined"
            placeholder="https://your-business-website.com"
            keyboardType="url"
            autoCapitalize="none"
            autoCorrect={false}
          />

          {/* Business Logo URL field hidden as requested by user */}
        </Card.Content>
      </Card>

      {/* Account Deletion */}
      <Card style={[styles.card, styles.dangerCard]}>
        <Card.Content>
          <Text style={styles.dangerWarningText}>
            Once you delete your account, there is no going back. All your data will be permanently removed including:
          </Text>
          <View style={styles.dangerWarningList}>
            <Text style={styles.dangerWarningItem}>• Business profile and contact information</Text>
            <Text style={styles.dangerWarningItem}>• All creator connections and transaction history</Text>
            <Text style={styles.dangerWarningItem}>• Posted RFPs and received proposals</Text>
            <Text style={styles.dangerWarningItem}>• Wallet balance and coin purchases</Text>
            <Text style={styles.dangerWarningItem}>• Campaign lists and contracts</Text>
          </View>
          
          <Button
            mode="contained"
            onPress={() => {
              Alert.alert(
                'Delete Account',
                'This action cannot be undone. All your business data, connections, transactions, and wallet balance will be permanently deleted.\n\nAre you absolutely sure you want to delete your account?',
                [
                  {
                    text: 'Cancel',
                    style: 'cancel',
                  },
                  {
                    text: 'Delete Forever',
                    style: 'destructive',
                    onPress: () => handleDeleteAccount(),
                  },
                ]
              );
            }}
            style={styles.deleteAccountButton}
            labelStyle={styles.deleteAccountButtonText}
            icon="delete-forever"
            buttonColor="#ef4444"
            textColor="#ffffff"
          >
            Delete Account Forever
          </Button>
        </Card.Content>
      </Card>

      {/* Sign Out Button */}
      <View style={styles.logoutContainer}>
        <Button
          mode="contained"
          onPress={() => {
            Alert.alert(
              'Sign Out',
              'Are you sure you want to sign out?',
              [
                {
                  text: 'Cancel',
                  style: 'cancel',
                },
                {
                  text: 'Sign Out',
                  style: 'destructive',
                  onPress: logout,
                },
              ]
            );
          }}
          style={styles.logoutButton}
          labelStyle={styles.logoutButtonText}
          icon="logout"
          buttonColor="#dc2626"
          textColor="#ffffff"
        >
          Sign Out
        </Button>
      </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#dc2626',
    paddingHorizontal: 16,
    paddingVertical: 12,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginLeft: -40, // Offset back button width for center alignment
  },
  headerRight: {
    width: 40, // Match back button width for balance
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 100, // Extra space for bottom navigation
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  profileCard: {
    marginBottom: 16,
    backgroundColor: '#fff',
  },
  profileContent: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  avatarImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  avatar: {
    backgroundColor: '#dc2626',
  },
  imageUploadOverlay: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#dc2626',
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  name: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
    textAlign: 'center',
  },
  email: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  profileScoreContainer: {
    width: '100%',
    marginBottom: 20,
  },
  profileScoreLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
    textAlign: 'center',
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
  },
  editButton: {
    marginTop: 8,
    borderColor: '#dc2626',
  },
  editButtonText: {
    color: '#dc2626',
  },
  saveButton: {
    backgroundColor: '#dc2626',
  },
  saveButtonText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  card: {
    marginBottom: 16,
    backgroundColor: '#fff',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  input: {
    marginBottom: 16,
    backgroundColor: '#fff',
  },
  bioInput: {
    minHeight: 120,
  },
  phoneContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  countryCodeContainer: {
    flex: 0.3,
    marginRight: 10,
  },
  countryCodeInput: {
    marginBottom: 16,
    backgroundColor: '#fff',
  },
  whatsappInput: {
    flex: 0.65,
    marginBottom: 16,
    backgroundColor: '#fff',
  },
  suggestionsCard: {
    marginTop: -8,
    marginBottom: 16,
    elevation: 4,
  },
  suggestionsContent: {
    paddingVertical: 8,
  },
  suggestionItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  suggestionText: {
    fontSize: 14,
    color: '#333',
  },
  logoutContainer: {
    marginTop: 24,
    marginHorizontal: 16,
    marginBottom: 100, // Increased bottom margin to prevent overlap with bottom navigation
  },
  logoutButton: {
    borderRadius: 8,
    paddingVertical: 8,
  },
  logoutButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  dangerCard: {
    borderColor: '#ef4444',
    borderWidth: 2,
    backgroundColor: '#fef2f2',
  },
  dangerSectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ef4444',
    marginBottom: 12,
  },
  dangerWarningText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
    lineHeight: 20,
  },
  dangerWarningList: {
    marginBottom: 20,
    paddingLeft: 8,
  },
  dangerWarningItem: {
    fontSize: 14,
    color: '#666',
    marginBottom: 6,
    lineHeight: 18,
  },
  deleteAccountButton: {
    borderRadius: 8,
    paddingVertical: 8,
  },
  deleteAccountButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});