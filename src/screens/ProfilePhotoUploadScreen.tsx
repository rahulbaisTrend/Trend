import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  SafeAreaView,
  Image,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Avatar } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
// @ts-ignore - expo-image-picker module resolution issue
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config/api';

interface ProfilePhotoUploadScreenProps {
  route?: {
    params?: {
      formData?: any;
      fromSignup?: boolean;
      currentPhotoUri?: string;
    };
  };
}

export default function ProfilePhotoUploadScreen({ route }: ProfilePhotoUploadScreenProps) {
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const navigation = useNavigation();
  const { user } = useAuth();

  const formData = route?.params?.formData || {};
  const fromSignup = route?.params?.fromSignup || false;
  const isEditMode = !fromSignup && !formData.displayName; // Edit mode if not from signup and no form data

  useEffect(() => {
    if (route?.params?.currentPhotoUri) {
      setProfileImage(route.params.currentPhotoUri);
    }
  }, [route?.params?.currentPhotoUri]);

  // Request permissions on component mount
  useEffect(() => {
    (async () => {
      if (Platform.OS !== 'web') {
        const { status: mediaLibraryStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
        
        if (mediaLibraryStatus !== 'granted' || cameraStatus !== 'granted') {
          Alert.alert(
            'Permissions required',
            'Camera and photo library access are needed to upload photos.',
            [{ text: 'OK' }]
          );
        }
      }
    })();
  }, []);

  const handleImageUpload = () => {
    Alert.alert(
      'Upload Profile Picture',
      'Choose an option to upload your profile picture',
      [
        {
          text: 'Camera',
          onPress: () => openCamera(),
        },
        {
          text: 'Gallery',
          onPress: () => openGallery(),
        },
        {
          text: 'Enter Image URL',
          onPress: () => showUrlInput(),
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ]
    );
  };

  const openCamera = async () => {
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const base64Image = `data:image/jpeg;base64,${asset.base64}`;
        setProfileImage(base64Image);
      }
    } catch (error) {
      console.error('Error opening camera:', error);
      Alert.alert('Error', 'Failed to open camera. Please try again.');
    }
  };

  const openGallery = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const base64Image = `data:image/jpeg;base64,${asset.base64}`;
        setProfileImage(base64Image);
      }
    } catch (error) {
      console.error('Error opening gallery:', error);
      Alert.alert('Error', 'Failed to open gallery. Please try again.');
    }
  };

  const showUrlInput = () => {
    Alert.prompt(
      'Image URL',
      'Enter the URL of your profile picture:',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Set Photo',
          onPress: (url) => {
            if (url && url.trim()) {
              setProfileImage(url.trim());
            }
          },
        },
      ],
      'plain-text',
      '',
      'url'
    );
  };

  const handleSignupCompletion = async () => {
    if (!user) {
      Alert.alert('Error', 'Please log in to continue');
      return;
    }

    setIsUploading(true);
    try {
      const token = await user.getIdToken();
      
      // Prepare the complete profile data
      const completeProfileData = {
        ...formData,
        profileImage: profileImage || undefined,
      };

      console.log('Submitting creator profile with data:', completeProfileData);

      const response = await fetch(`${API_BASE_URL}/api/creator/profile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(completeProfileData),
      });

      if (!response.ok) {
        const errorData = await response.text();
        console.error('Profile creation failed:', errorData);
        
        try {
          const jsonError = JSON.parse(errorData);
          throw new Error(jsonError.message || 'Failed to create profile');
        } catch (e) {
          if (errorData.includes('<!DOCTYPE html>')) {
            throw new Error('Server error occurred. Please try again.');
          }
          throw new Error(errorData || 'Failed to create profile');
        }
      }

      const result = await response.json();
      console.log('Profile created successfully:', result);

      Alert.alert(
        'Success!',
        'Your creator profile has been created successfully.',
        [
          {
            text: 'Continue',
            onPress: () => {
              navigation.reset({
                index: 0,
                routes: [{ name: 'WebInspiredHome' as never }],
              });
            },
          },
        ]
      );
    } catch (error: any) {
      console.error('Signup completion error:', error);
      Alert.alert('Error', error.message || 'Failed to complete signup. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSavePhoto = async () => {
    if (!user || !profileImage) {
      Alert.alert('Error', 'Please select a photo to save');
      return;
    }

    console.log('[PHOTO-UPLOAD] Starting photo save process...');
    console.log('[PHOTO-UPLOAD] Profile image length:', profileImage.length);
    console.log('[PHOTO-UPLOAD] Image preview:', profileImage.substring(0, 50) + '...');

    setIsUploading(true);
    try {
      const token = await user.getIdToken();
      console.log('[PHOTO-UPLOAD] Token obtained, making API call...');

      const requestBody = {
        profileImage: profileImage,
      };
      console.log('[PHOTO-UPLOAD] Request body prepared with image length:', requestBody.profileImage.length);

      const response = await fetch(`${API_BASE_URL}/api/creator/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(requestBody),
      });

      console.log('[PHOTO-UPLOAD] Response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('[PHOTO-UPLOAD] Server error:', errorText);
        throw new Error('Failed to save profile picture: ' + errorText);
      }

      const result = await response.json();
      console.log('[PHOTO-UPLOAD] Server response:', result);
      console.log('[PHOTO-UPLOAD] Updated profile image field:', result.profileImage ? 'SET' : 'EMPTY');

      console.log('[PHOTO-UPLOAD] Photo saved successfully, navigating back...');
      
      // Navigate back immediately without showing alert to show image immediately
      (navigation as any).navigate('Profile', { 
        refreshPhoto: true,
        imageUpdated: true,
        timestamp: Date.now()
      });
      
      // Show success message after navigation
      setTimeout(() => {
        Alert.alert('Success!', 'Profile picture saved successfully.');
      }, 100);
    } catch (error: any) {
      console.error('[PHOTO-UPLOAD] Save photo error:', error);
      Alert.alert('Error', error.message || 'Failed to save profile picture');
    } finally {
      setIsUploading(false);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoidingView}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollViewContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <Text style={styles.title}>
              {isEditMode ? 'Update Profile Photo' : 'Add Profile Photo'}
            </Text>
            <Text style={styles.subtitle}>
              {isEditMode 
                ? 'Update your profile picture to help others recognize you'
                : 'Add a photo to complete your profile setup'
              }
            </Text>
          </View>

          <View style={styles.content}>
            <View style={styles.avatarContainer}>
              {profileImage ? (
                <Image
                  source={{ uri: profileImage }}
                  style={styles.avatarImage}
                  onError={() => {
                    Alert.alert('Error', 'Failed to load image. Please check the URL and try again.');
                    setProfileImage(null);
                  }}
                />
              ) : (
                <Avatar.Text
                  size={120}
                  label={formData.displayName ? getInitials(formData.displayName) : 'TC'}
                  style={styles.placeholderAvatar}
                />
              )}
            </View>

            <View style={styles.uploadSection}>
              <TouchableOpacity style={styles.uploadButton} onPress={handleImageUpload}>
                <MaterialCommunityIcons name="cloud-upload" size={24} color="#dc2626" />
                <Text style={styles.uploadButtonText}>Upload Photo</Text>
              </TouchableOpacity>
              <Text style={styles.photoHint}>
                Take a photo, choose from gallery, or enter image URL
              </Text>
            </View>
          </View>

          <View style={styles.navigationButtons}>
            {isEditMode ? (
              <TouchableOpacity
                style={[styles.saveButton, isUploading && styles.disabledButton]}
                onPress={handleSavePhoto}
                disabled={isUploading || !profileImage}
              >
                <Text style={styles.saveButtonText}>
                  {isUploading ? 'Saving...' : 'Save Photo'}
                </Text>
              </TouchableOpacity>
            ) : (
              <View style={{ flexDirection: 'row' }}>
                <TouchableOpacity
                  style={styles.skipButton}
                  onPress={handleSignupCompletion}
                  disabled={isUploading}
                >
                  <Text style={styles.skipButtonText}>Skip for Now</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.continueButton, isUploading && styles.disabledButton, { flex: 1 }]}
                  onPress={handleSignupCompletion}
                  disabled={isUploading || !profileImage}
                >
                  <Text style={styles.continueButtonText}>
                    {isUploading ? 'Creating Profile...' : 'Complete Signup'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollViewContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 16,
    paddingBottom: 100, // Extra padding to avoid bottom navigation overlap
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 24,
  },
  content: {
    flex: 1,
    alignItems: 'center',
  },
  avatarContainer: {
    marginBottom: 32,
    alignItems: 'center',
  },
  avatarImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: '#dc2626',
  },
  placeholderAvatar: {
    backgroundColor: '#f3f4f6',
  },
  uploadSection: {
    width: '100%',
    marginBottom: 16,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: '#dc2626',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginVertical: 8,
  },
  uploadButtonText: {
    color: '#dc2626',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  photoHint: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
  },
  navigationButtons: {
    marginTop: 'auto',
    paddingTop: 16,
    marginBottom: 20, // Extra margin to prevent overlap with bottom navigation
  },
  skipButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#d1d5db',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
    flex: 1,
    marginRight: 8,
  },
  skipButtonText: {
    color: '#6b7280',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: '#dc2626',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginVertical: 8,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  continueButton: {
    backgroundColor: '#dc2626',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginVertical: 8,
  },
  disabledButton: {
    backgroundColor: '#9ca3af',
  },
  continueButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});