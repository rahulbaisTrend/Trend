import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TouchableOpacity, Image } from 'react-native';
import { Card, Title, Button, TextInput, Chip, Avatar, Checkbox, Divider, ProgressBar, Menu } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config/api';
import { DatePicker } from '../components/DatePicker';

// Available languages for selection
const AVAILABLE_LANGUAGES = [
  'English', 'Hindi', 'Marathi', 'Gujarati', 'Bengali', 'Tamil', 'Telugu', 
  'Kannada', 'Malayalam', 'Punjabi', 'Urdu', 'Odia', 'Assamese', 'Sanskrit'
];

interface ProfileData {
  displayName?: string;
  bio?: string;
  location?: string;
  niche?: string | string[]; // Support both string (legacy) and string[] (new multiple selection)
  instagramHandle?: string;
  instagramFollowers?: number;
  youtubeChannel?: string;
  youtubeSubscribers?: number;
  connectionFee?: number;
  contactEmail?: string;
  whatsappNumber?: string;
  languages?: string[];
  profileImage?: string;
  isVerified?: boolean;
  dateOfBirth?: string;
  gender?: string;
}

interface RouteParams {
  refreshPhoto?: boolean;
  imageUpdated?: boolean;
  timestamp?: number;
}

interface LocationSuggestion {
  place_id: string;
  description: string;
}

interface Niche {
  id: number;
  name: string;
  description?: string;
}

interface ProfileScreenProps {
  route?: {
    params?: RouteParams;
  };
}

export default function ProfileScreen({ route }: ProfileScreenProps) {
  const { user, logout } = useAuth();
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<ProfileData>({});
  const [isEditing, setIsEditing] = useState(false);
  
  // New state variables for enhanced functionality
  const [niches, setNiches] = useState<Niche[]>([]);
  const [locationSuggestions, setLocationSuggestions] = useState<LocationSuggestion[]>([]);
  const [showLocationSuggestions, setShowLocationSuggestions] = useState(false);
  const [showNicheMenu, setShowNicheMenu] = useState(false);
  const [showGenderMenu, setShowGenderMenu] = useState(false);
  const [profileScore, setProfileScore] = useState(0);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageRefreshKey, setImageRefreshKey] = useState(0); // Cache-busting key for profile image

  useEffect(() => {
    if (user) {
      loadProfile();
      loadNiches();
    }
  }, [user]);

  // Refresh profile when screen comes into focus (e.g., returning from photo upload)
  useFocusEffect(
    React.useCallback(() => {
      console.log('[PROFILE-SCREEN] useFocusEffect triggered');
      console.log('[PROFILE-SCREEN] route params:', route?.params);
      if (user && (route?.params?.refreshPhoto || route?.params?.imageUpdated)) {
        console.log('[PROFILE-SCREEN] Refreshing profile due to photo upload');
        // Force image refresh first
        setImageRefreshKey(prev => prev + 1);
        // Then load fresh profile data
        setTimeout(() => {
          loadProfile();
        }, 100);
        // Clear the refresh parameters
        (navigation as any).setParams({ 
          refreshPhoto: undefined, 
          imageUpdated: undefined, 
          timestamp: undefined 
        });
      }
    }, [user, route?.params?.refreshPhoto, route?.params?.imageUpdated])
  );

  // Force refresh when returning from any navigation (including photo upload)
  useFocusEffect(
    React.useCallback(() => {
      console.log('[PROFILE-SCREEN] Focus effect - auto refreshing profile data');
      if (user) {
        // Increment refresh key for cache busting
        setImageRefreshKey(prev => prev + 1);
        // Load profile data
        loadProfile();
      }
    }, [user])
  );

  // Calculate profile completion score
  useEffect(() => {
    calculateProfileScore();
  }, [profile]);

  const calculateProfileScore = () => {
    const fields = [
      'displayName', 'bio', 'location', 'niche', 'instagramHandle', 
      'instagramFollowers', 'youtubeChannel', 'profileImage', 
      'connectionFee', 'contactEmail', 'languages', 'dateOfBirth', 'gender'
    ];
    
    const completedFields = fields.filter(field => {
      const value = profile[field as keyof ProfileData];
      if (field === 'languages') return Array.isArray(value) && value.length > 0;
      if (field === 'niche') {
        if (Array.isArray(value)) return value.length > 0;
        return value !== undefined && value !== null && value !== '';
      }
      return value !== undefined && value !== null && value !== '' && value !== 0;
    });
    
    const score = Math.round((completedFields.length / fields.length) * 100);
    setProfileScore(score);
  };

  const handleLogout = async () => {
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
          onPress: async () => {
            try {
              await logout();
              navigation.reset({
                index: 0,
                routes: [{ name: 'Login' }],
              });
            } catch (error) {
              console.error('Logout error:', error);
              Alert.alert('Error', 'Failed to sign out. Please try again.');
            }
          },
        },
      ]
    );
  };

  const loadProfile = async () => {
    if (!user) return;

    try {
      setLoading(true);
      console.log('[PROFILE-SCREEN] Loading profile data...');
      const token = await user.getIdToken();
      
      const response = await fetch(`${API_BASE_URL}/api/creator/profile`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const profileData = await response.json();
        console.log('[PROFILE-SCREEN] Profile data received:', profileData);
        console.log('[PROFILE-SCREEN] Profile image in response:', profileData.profileImage ? 'SET' : 'EMPTY');
        if (profileData.profileImage) {
          console.log('[PROFILE-SCREEN] Profile image preview:', profileData.profileImage.substring(0, 50) + '...');
        }
        
        setProfile({
          displayName: profileData.displayName || '',
          bio: profileData.bio || '',
          location: profileData.location || '',
          niche: profileData.niche || '',
          instagramHandle: profileData.instagramHandle || '',
          instagramFollowers: profileData.instagramFollowers || 0,
          youtubeChannel: profileData.youtubeChannel || '',
          youtubeSubscribers: profileData.youtubeSubscribers || 0,
          connectionFee: profileData.connectionFee || 0,
          contactEmail: profileData.contactEmail || '',
          whatsappNumber: profileData.whatsappNumber || '',
          languages: profileData.languages || [],
          profileImage: profileData.profileImage || '',
          isVerified: profileData.isVerified || false,
          dateOfBirth: profileData.dateOfBirth || '',
          gender: profileData.gender || '',
        });
        console.log('[PROFILE-SCREEN] Profile state updated');
        console.log('[PROFILE-SCREEN] Profile image status:', profileData.profileImage ? 'HAS IMAGE' : 'NO IMAGE');
        if (profileData.profileImage) {
          console.log('[PROFILE-SCREEN] Profile image URL length:', profileData.profileImage.length);
          console.log('[PROFILE-SCREEN] Profile image starts with:', profileData.profileImage.substring(0, 30));
        }
      } else {
        console.error('[PROFILE-SCREEN] Failed to load profile - Response not OK:', response.status);
      }
    } catch (error) {
      console.error('[PROFILE-SCREEN] Failed to load profile:', error);
      Alert.alert('Error', 'Failed to load profile data');
    } finally {
      setLoading(false);
    }
  };

  const loadNiches = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/niches`);
      if (response.ok) {
        const nichesData = await response.json();
        setNiches(nichesData);
      }
    } catch (error) {
      console.error('Failed to load niches:', error);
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

  const handleImageUpload = async () => {
    navigation.navigate('ProfilePhotoUpload' as never, {
      currentPhotoUri: profile.profileImage,
      fromSignup: false
    } as never);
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
      
      const response = await fetch(`${API_BASE_URL}/api/creator/profile`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(profile),
      });

      if (response.ok) {
        Alert.alert('Success', 'Profile updated successfully');
        setIsEditing(false);
      } else {
        Alert.alert('Error', 'Failed to update profile');
      }
    } catch (error) {
      console.error('Failed to save profile:', error);
      Alert.alert('Error', 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const updateField = (field: keyof ProfileData, value: any) => {
    setProfile(prev => ({ ...prev, [field]: value }));
  };

  const toggleLanguage = (language: string) => {
    if (!isEditing) return;
    
    const currentLanguages = profile.languages || [];
    const isSelected = currentLanguages.includes(language);
    
    if (isSelected) {
      // Remove language
      const updatedLanguages = currentLanguages.filter(lang => lang !== language);
      updateField('languages', updatedLanguages);
    } else {
      // Add language (max 3 languages)
      if (currentLanguages.length >= 3) {
        Alert.alert('Language Limit', 'You can select maximum 3 languages only.');
        return;
      }
      const updatedLanguages = [...currentLanguages, language];
      updateField('languages', updatedLanguages);
    }
  };

  const toggleNiche = (niche: string) => {
    if (!isEditing) return;
    
    // Convert legacy single niche to array format
    let currentNiches: string[] = [];
    if (Array.isArray(profile.niche)) {
      currentNiches = profile.niche;
    } else if (profile.niche) {
      currentNiches = [profile.niche];
    }
    
    const isSelected = currentNiches.includes(niche);
    
    if (isSelected) {
      // Remove niche
      const updatedNiches = currentNiches.filter(n => n !== niche);
      updateField('niche', updatedNiches);
    } else {
      // Add niche (max 3 niches)
      if (currentNiches.length >= 3) {
        Alert.alert('Niche Limit', 'You can select maximum 3 niches only.');
        return;
      }
      const updatedNiches = [...currentNiches, niche];
      updateField('niche', updatedNiches);
    }
  };

  const validateProfile = () => {
    if (!profile.displayName || profile.displayName.trim().length === 0) {
      Alert.alert('Validation Error', 'Display Name is required.');
      return false;
    }
    if (profile.instagramFollowers && profile.instagramFollowers < 0) {
      Alert.alert('Validation Error', 'Instagram followers cannot be negative.');
      return false;
    }
    if (profile.youtubeSubscribers && profile.youtubeSubscribers < 0) {
      Alert.alert('Validation Error', 'YouTube subscribers cannot be negative.');
      return false;
    }
    if (profile.connectionFee && profile.connectionFee < 0) {
      Alert.alert('Validation Error', 'Connection fee cannot be negative.');
      return false;
    }
    return true;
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
      console.error('[PROFILE] Account deletion error:', error);
      Alert.alert('Error', 'Network error. Please check your connection and try again.');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading profile...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* Header Card */}
      <Card style={styles.headerCard}>
        <Card.Content style={styles.headerContent}>
          <TouchableOpacity onPress={handleImageUpload} style={styles.avatarContainer}>
            {(() => {
              console.log('[PROFILE-RENDER] Rendering avatar section');
              console.log('[PROFILE-RENDER] profile.profileImage exists:', !!profile.profileImage);
              console.log('[PROFILE-RENDER] profile.profileImage value:', profile.profileImage ? profile.profileImage.substring(0, 50) + '...' : 'NULL/EMPTY');
              console.log('[PROFILE-RENDER] profile.profileImage length:', profile.profileImage?.length || 0);
              
              if (profile.profileImage && profile.profileImage.trim()) {
                console.log('[PROFILE-RENDER] Showing Avatar.Image component');
                // For base64 images, don't add cache parameters as they can break the URI
                const imageUri = profile.profileImage.startsWith('data:image/') ? 
                  profile.profileImage : 
                  (profile.profileImage.includes('?') ? 
                    `${profile.profileImage}&cache=${Date.now()}&refresh=${imageRefreshKey}` : 
                    `${profile.profileImage}?cache=${Date.now()}&refresh=${imageRefreshKey}`);
                
                console.log('[PROFILE-RENDER] Image URI format:', imageUri.substring(0, 50) + '...');
                console.log('[PROFILE-RENDER] Is base64:', imageUri.startsWith('data:image/'));
                
                return (
                  <Avatar.Image 
                    source={{ uri: imageUri }} 
                    size={80}
                    key={`profile-image-${imageRefreshKey}`}
                  />
                );
              } else {
                console.log('[PROFILE-RENDER] Showing Avatar.Text fallback');
                return (
                  <Avatar.Text 
                    size={80} 
                    label={profile.displayName?.substring(0, 2)?.toUpperCase() || 'CR'} 
                    style={styles.avatar}
                  />
                );
              }
            })()}
            {isEditing && (
              <View style={styles.imageUploadOverlay}>
                <MaterialCommunityIcons name="camera" size={20} color="white" />
              </View>
            )}
            {profile.isVerified && (
              <View style={styles.verifiedBadge}>
                <MaterialCommunityIcons name="shield-check" size={24} color="#16a34a" />
              </View>
            )}
          </TouchableOpacity>
          
          <Title style={styles.name}>{profile.displayName || 'Creator Profile'}</Title>
          {profile.isVerified && (
            <Text style={styles.trustedText}>Trusted</Text>
          )}
          <Text style={styles.email}>{user?.email}</Text>
          
          {/* Profile Score */}
          <View style={styles.profileScoreContainer}>
            <Text style={styles.profileScoreLabel}>Profile Completion: {profileScore}%</Text>
          </View>

          <Button
            mode={isEditing ? "contained" : "outlined"}
            style={styles.editButton}
            labelStyle={styles.editButtonText}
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
            label="Display Name"
            value={profile.displayName || ''}
            onChangeText={(text) => updateField('displayName', text)}
            style={styles.input}
            disabled={!isEditing}
            mode="outlined"
          />

          <TextInput
            label="Bio"
            value={profile.bio || ''}
            onChangeText={(text) => updateField('bio', text)}
            style={[styles.input, isEditing && styles.bioInput]}
            disabled={!isEditing}
            mode="outlined"
            multiline
            numberOfLines={isEditing ? undefined : 3}
            placeholder="Tell people about yourself and your content niche..."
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

          <View>
            <Text style={styles.sectionSubTitle}>Niches {isEditing && `(${Array.isArray(profile.niche) ? profile.niche.length : (profile.niche ? 1 : 0)}/3 selected)`}</Text>
            
            {isEditing ? (
              <View>
                <Text style={styles.helpText}>Select up to 3 niches that best describe your content:</Text>
                <View style={styles.languageSelectionContainer}>
                  {niches.map((niche) => {
                    // Handle both array and string niche formats
                    let currentNiches: string[] = [];
                    if (Array.isArray(profile.niche)) {
                      currentNiches = profile.niche;
                    } else if (profile.niche) {
                      currentNiches = [profile.niche];
                    }
                    
                    const isSelected = currentNiches.includes(niche.name);
                    return (
                      <View key={niche.id} style={styles.nicheCheckboxRow}>
                        <Checkbox
                          status={isSelected ? 'checked' : 'unchecked'}
                          onPress={() => toggleNiche(niche.name)}
                          color="#dc2626"
                          uncheckedColor="#6b7280"
                          theme={{ colors: { primary: '#dc2626' } }}
                        />
                        <Text 
                          style={[styles.nicheLabel, isSelected && styles.nicheLabelSelected]}
                          onPress={() => toggleNiche(niche.name)}
                        >
                          {niche.name}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            ) : (
              <View style={styles.languagesContainer}>
                {(() => {
                  // Handle both array and string niche formats for display
                  let nichesToDisplay: string[] = [];
                  if (Array.isArray(profile.niche)) {
                    nichesToDisplay = profile.niche;
                  } else if (profile.niche) {
                    nichesToDisplay = [profile.niche];
                  }
                  
                  return nichesToDisplay.length > 0 ? 
                    nichesToDisplay.map((niche, index) => (
                      <Chip key={index} style={styles.languageChip}>
                        {niche}
                      </Chip>
                    )) : (
                      <Text style={styles.noLanguages}>No niches specified</Text>
                    );
                })()}
              </View>
            )}
          </View>
        </Card.Content>
      </Card>

      {/* Social Media Card */}
      <Card style={styles.card}>
        <Card.Content>
          <Text style={styles.sectionTitle}>Social Media</Text>
          
          <TextInput
            label="Instagram Handle"
            value={profile.instagramHandle || ''}
            onChangeText={(text) => updateField('instagramHandle', text)}
            style={styles.input}
            disabled={!isEditing || profile.isVerified}
            mode="outlined"
            left={<TextInput.Icon icon="instagram" />}
            right={profile.isVerified ? <TextInput.Icon icon="lock" /> : undefined}
          />
          {profile.isVerified && (
            <Text style={styles.verifiedFieldNote}>This field cannot be edited for verified creators</Text>
          )}

          <TextInput
            label="Instagram Followers"
            value={profile.instagramFollowers?.toString() || ''}
            onChangeText={(text) => {
              const numValue = text === '' ? undefined : parseInt(text.replace(/[^0-9]/g, '')) || 0;
              updateField('instagramFollowers', numValue);
            }}
            style={styles.input}
            disabled={!isEditing}
            mode="outlined"
            keyboardType="numeric"
          />

          <TextInput
            label="YouTube Channel"
            value={profile.youtubeChannel || ''}
            onChangeText={(text) => updateField('youtubeChannel', text)}
            style={styles.input}
            disabled={!isEditing || profile.isVerified}
            mode="outlined"
            left={<TextInput.Icon icon="youtube" />}
            right={profile.isVerified ? <TextInput.Icon icon="lock" /> : undefined}
          />
          {profile.isVerified && (
            <Text style={styles.verifiedFieldNote}>This field cannot be edited for verified creators</Text>
          )}

          <TextInput
            label="YouTube Subscribers"
            value={profile.youtubeSubscribers?.toString() || ''}
            onChangeText={(text) => {
              const numValue = text === '' ? undefined : parseInt(text.replace(/[^0-9]/g, '')) || 0;
              updateField('youtubeSubscribers', numValue);
            }}
            style={styles.input}
            disabled={!isEditing}
            mode="outlined"
            keyboardType="numeric"
          />
        </Card.Content>
      </Card>

      {/* Contact & Business Card */}
      <Card style={styles.card}>
        <Card.Content>
          <Text style={styles.sectionTitle}>Contact & Business</Text>
          
          <TextInput
            label="Contact Email"
            value={profile.contactEmail || ''}
            onChangeText={(text) => updateField('contactEmail', text)}
            style={styles.input}
            disabled={!isEditing}
            mode="outlined"
            keyboardType="email-address"
            left={<TextInput.Icon icon="email" />}
          />

          <TextInput
            label="WhatsApp Number"
            value={profile.whatsappNumber || ''}
            onChangeText={(text) => updateField('whatsappNumber', text)}
            style={styles.input}
            disabled={!isEditing || profile.isVerified}
            mode="outlined"
            keyboardType="phone-pad"
            left={<TextInput.Icon icon="whatsapp" />}
            right={profile.isVerified ? <TextInput.Icon icon="lock" /> : undefined}
          />
          {profile.isVerified && (
            <Text style={styles.verifiedFieldNote}>This field cannot be edited for verified creators</Text>
          )}

          <TextInput
            label="Connection Fee (₹)"
            value={profile.connectionFee?.toString() || ''}
            onChangeText={(text) => {
              const numValue = text === '' ? undefined : parseInt(text.replace(/[^0-9]/g, '')) || 0;
              updateField('connectionFee', numValue);
            }}
            style={styles.input}
            disabled={!isEditing}
            mode="outlined"
            keyboardType="numeric"
            left={<TextInput.Icon icon="currency-inr" />}
          />
        </Card.Content>
      </Card>

      {/* Additional Info Card */}
      <Card style={styles.card}>
        <Card.Content>
          <Text style={styles.sectionTitle}>Additional Information</Text>
          
          <DatePicker
            selectedDate={profile.dateOfBirth ? new Date(profile.dateOfBirth.split('/').reverse().join('-')) : new Date()}
            onDateChange={(date) => {
              const formattedDate = date.toLocaleDateString('en-GB', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
              });
              updateField('dateOfBirth', formattedDate);
            }}
            placeholder="DD/MM/YYYY"
          />

          <Menu
            visible={showGenderMenu}
            onDismiss={() => setShowGenderMenu(false)}
            anchor={
              <TextInput
                label="Gender"
                value={profile.gender || ''}
                style={styles.input}
                disabled={!isEditing}
                mode="outlined"
                right={isEditing ? <TextInput.Icon icon="chevron-down" onPress={() => setShowGenderMenu(true)} /> : undefined}
                onPressIn={isEditing ? () => setShowGenderMenu(true) : undefined}
                editable={false}
                left={<TextInput.Icon icon="human-male-female" />}
              />
            }
          >
            <Menu.Item onPress={() => { updateField('gender', 'Male'); setShowGenderMenu(false); }} title="Male" />
            <Menu.Item onPress={() => { updateField('gender', 'Female'); setShowGenderMenu(false); }} title="Female" />
            <Menu.Item onPress={() => { updateField('gender', 'Prefer not to say'); setShowGenderMenu(false); }} title="Prefer not to say" />
          </Menu>
        </Card.Content>
      </Card>

      {/* Languages Card */}
      <Card style={[styles.card, styles.lastCard]}>
        <Card.Content>
          <Text style={styles.sectionTitle}>Languages {isEditing && `(${profile.languages?.length || 0}/3 selected)`}</Text>
          
          {isEditing ? (
            <View>
              <Text style={styles.helpText}>Select up to 3 languages you're comfortable creating content in:</Text>
              <View style={styles.languageSelectionContainer}>
                {AVAILABLE_LANGUAGES.map((language) => {
                  const isSelected = profile.languages?.includes(language) || false;
                  return (
                    <View key={language} style={styles.languageCheckboxRow}>
                      <Checkbox
                        status={isSelected ? 'checked' : 'unchecked'}
                        onPress={() => toggleLanguage(language)}
                        color="#dc2626"
                      />
                      <Text 
                        style={[styles.languageLabel, isSelected && styles.languageLabelSelected]}
                        onPress={() => toggleLanguage(language)}
                      >
                        {language}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          ) : (
            <View style={styles.languagesContainer}>
              {profile.languages?.map((language, index) => (
                <Chip key={index} style={styles.languageChip}>
                  {language}
                </Chip>
              ))}
              {(!profile.languages || profile.languages.length === 0) && (
                <Text style={styles.noLanguages}>No languages specified</Text>
              )}
            </View>
          )}
        </Card.Content>
      </Card>

      {/* Save Button - only show when editing */}
      {isEditing && (
        <Button
          mode="contained"
          onPress={saveProfile}
          style={styles.saveButton}
          labelStyle={styles.editButtonText}
          loading={false}
        >
          Save Profile
        </Button>
      )}

      {/* Account Deletion */}
      <Card style={[styles.card, styles.dangerCard]}>
        <Card.Content>
          <Text style={styles.dangerWarningText}>
            Once you delete your account, there is no going back. All your data will be permanently removed including:
          </Text>
          <View style={styles.dangerWarningList}>
            <Text style={styles.dangerWarningItem}>• Creator profile and portfolio information</Text>
            <Text style={styles.dangerWarningItem}>• All business connections and earnings</Text>
            <Text style={styles.dangerWarningItem}>• Submitted proposals and contracts</Text>
            <Text style={styles.dangerWarningItem}>• Wallet balance and transaction history</Text>
            <Text style={styles.dangerWarningItem}>• Content collaborations and reviews</Text>
          </View>
          
          <Button
            mode="contained"
            onPress={() => {
              Alert.alert(
                'Delete Account',
                'This action cannot be undone. All your creator data, connections, earnings, and wallet balance will be permanently deleted.\n\nAre you absolutely sure you want to delete your account?',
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

      {/* Logout Button */}
      <View style={styles.logoutContainer}>
        <Button
          mode="outlined"
          onPress={handleLogout}
          style={styles.logoutButton}
          labelStyle={styles.logoutButtonText}
          icon="logout"
        >
          Sign Out
        </Button>
      </View>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
  },
  headerCard: {
    margin: 16,
    marginBottom: 12,
    borderRadius: 16,
    elevation: 4,
  },
  headerContent: {
    alignItems: 'center',
    padding: 24,
  },
  avatar: {
    backgroundColor: '#dc2626',
    marginBottom: 16,
  },
  name: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 4,
  },
  email: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 16,
  },
  editButton: {
    backgroundColor: '#dc2626',
    paddingHorizontal: 24,
  },
  card: {
    margin: 16,
    marginTop: 8,
    marginBottom: 8,
    borderRadius: 16,
    elevation: 2,
  },
  lastCard: {
    marginBottom: 120, // Increased bottom margin to prevent overlap with bottom navigation
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 16,
  },
  sectionSubTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 12,
  },
  input: {
    marginBottom: 12,
    backgroundColor: '#ffffff',
  },
  languagesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  languageChip: {
    backgroundColor: '#f3f4f6',
    marginRight: 8,
    marginBottom: 8,
  },
  noLanguages: {
    color: '#6b7280',
    fontStyle: 'italic',
  },
  helpText: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 12,
    fontStyle: 'italic',
  },
  languageSelectionContainer: {
    marginTop: 8,
  },
  languageCheckboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    marginBottom: 4,
  },
  languageLabel: {
    fontSize: 16,
    color: '#1f2937',
    marginLeft: 8,
    flex: 1,
  },
  languageLabelSelected: {
    color: '#dc2626',
    fontWeight: '600',
  },
  nicheCheckboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    marginBottom: 4,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  nicheLabel: {
    fontSize: 16,
    color: '#1f2937',
    marginLeft: 12,
    flex: 1,
    fontWeight: '500',
  },
  nicheLabelSelected: {
    color: '#dc2626',
    fontWeight: '600',
  },
  saveButton: {
    margin: 16,
    marginTop: 8,
    marginBottom: 100, // Add extra bottom margin to prevent overlap with bottom navigation
    paddingVertical: 8,
    backgroundColor: '#dc2626',
  },
  // New styles for enhanced functionality
  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  profileImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  imageUploadOverlay: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#dc2626',
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  verifiedBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 2,
  },
  profileScoreContainer: {
    width: '100%',
    marginBottom: 16,
  },
  profileScoreLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
    textAlign: 'center',
  },
  progressBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressBar: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  profileScoreText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#dc2626',
    minWidth: 40,
  },
  bioInput: {
    minHeight: 100,
  },
  suggestionsCard: {
    marginTop: 4,
    borderRadius: 8,
    elevation: 2,
  },
  suggestionsContent: {
    padding: 8,
  },
  suggestionItem: {
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  suggestionText: {
    fontSize: 14,
    color: '#1f2937',
  },
  verifiedFieldNote: {
    fontSize: 12,
    color: '#dc2626',
    fontStyle: 'italic',
    marginTop: 4,
    marginBottom: 8,
  },
  editButtonText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  trustedText: {
    fontSize: 14,
    color: '#16a34a',
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 4,
  },
  logoutContainer: {
    margin: 16,
    marginTop: 8,
    marginBottom: 100, // Increased to prevent overlap with bottom navigation
  },
  logoutButton: {
    borderColor: '#dc2626',
    borderRadius: 8,
  },
  logoutButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#dc2626',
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