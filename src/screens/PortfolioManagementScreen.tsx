import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  ScrollView,
  TextInput,
  Image,
  StatusBar,
  Modal,
  ActivityIndicator,
  FlatList,
  Keyboard,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  Animated,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import * as ImagePicker from 'expo-image-picker';

interface PortfolioItem {
  id: number;
  brandLogoUrl?: string;
  brandName: string;
  collaborationUrl?: string;
  description?: string;
  collaborationDate?: string;
  createdAt: string;
}

// Skeleton Loading Component for Portfolio Management Screen
const SkeletonLoader = () => {
  const [shimmerAnim] = useState(new Animated.Value(0.3));

  useEffect(() => {
    const shimmer = () => {
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 0.8,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0.3,
          duration: 600,
          useNativeDriver: true,
        }),
      ]).start(() => shimmer());
    };
    shimmer();
  }, [shimmerAnim]);

  const SkeletonBox = ({ width, height, style }: { width: number | string; height: number; style?: any }) => (
    <Animated.View
      style={[
        {
          width,
          height,
          backgroundColor: '#e5e7eb',
          borderRadius: 8,
          opacity: shimmerAnim,
        },
        style,
      ]}
    />
  );

  return (
    <SafeAreaView style={skeletonStyles.container}>
      <StatusBar backgroundColor="#dc2626" barStyle="light-content" />
      
      {/* Header Skeleton */}
      <View style={skeletonStyles.header}>
        <SkeletonBox width={30} height={30} style={{ borderRadius: 15 }} />
        <SkeletonBox width={180} height={24} />
        <SkeletonBox width={30} height={30} style={{ borderRadius: 15 }} />
      </View>

      {/* Portfolio Overview Skeleton */}
      <View style={skeletonStyles.overviewCard}>
        <View style={skeletonStyles.overviewContent}>
          <SkeletonBox width={40} height={40} style={{ borderRadius: 20, marginRight: 16 }} />
          <View style={{ flex: 1 }}>
            <SkeletonBox width="60%" height={16} style={{ marginBottom: 8 }} />
            <SkeletonBox width="40%" height={12} />
          </View>
        </View>
        <SkeletonBox width={100} height={36} style={{ borderRadius: 18 }} />
      </View>

      {/* Portfolio Items Skeleton */}
      <ScrollView style={skeletonStyles.scrollView}>
        {[1, 2, 3, 4, 5].map((index) => (
          <View key={index} style={skeletonStyles.portfolioCard}>
            <View style={skeletonStyles.portfolioHeader}>
              <SkeletonBox width={50} height={50} style={{ borderRadius: 8, marginRight: 12 }} />
              <View style={{ flex: 1 }}>
                <SkeletonBox width="70%" height={16} style={{ marginBottom: 8 }} />
                <SkeletonBox width="50%" height={12} style={{ marginBottom: 4 }} />
                <SkeletonBox width="40%" height={12} />
              </View>
            </View>
            
            <View style={skeletonStyles.portfolioContent}>
              <SkeletonBox width="90%" height={12} style={{ marginBottom: 4 }} />
              <SkeletonBox width="75%" height={12} style={{ marginBottom: 8 }} />
            </View>
            
            {/* Action Buttons Skeleton */}
            <View style={skeletonStyles.actionsRow}>
              <SkeletonBox width={60} height={32} style={{ borderRadius: 16, marginRight: 8 }} />
              <SkeletonBox width={70} height={32} style={{ borderRadius: 16 }} />
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
};

const PortfolioManagementScreen = () => {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState<PortfolioItem | null>(null);
  const [formData, setFormData] = useState({
    brandName: '',
    brandLogoUrl: '',
    collaborationUrl: '',
    description: '',
    collaborationDate: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [activeField, setActiveField] = useState<string | null>(null);
  const scrollViewRef = useRef<ScrollView>(null);
  const descriptionInputRef = useRef<TextInput>(null);
  const dateInputRef = useRef<TextInput>(null);

  // Format date input as dd/mm/yyyy
  const formatDateInput = (input: string): string => {
    // Remove all non-numeric characters
    const numbers = input.replace(/\D/g, '');
    
    // Format as dd/mm/yyyy
    if (numbers.length <= 2) {
      return numbers;
    } else if (numbers.length <= 4) {
      return `${numbers.slice(0, 2)}/${numbers.slice(2)}`;
    } else if (numbers.length <= 8) {
      return `${numbers.slice(0, 2)}/${numbers.slice(2, 4)}/${numbers.slice(4, 8)}`;
    } else {
      return `${numbers.slice(0, 2)}/${numbers.slice(2, 4)}/${numbers.slice(4, 8)}`;
    }
  };

  // Scroll to specific field
  const scrollToField = (fieldName: string) => {
    if (fieldName === 'description' && descriptionInputRef.current) {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    } else if (fieldName === 'date' && dateInputRef.current) {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }
  };

  useEffect(() => {
    fetchPortfolio();
    
    // Keyboard listeners
    const keyboardDidShowListener = Keyboard.addListener('keyboardDidShow', (e) => {
      setKeyboardHeight(e.endCoordinates.height);
      // Auto-scroll to active field when keyboard appears
      if (activeField) {
        setTimeout(() => {
          scrollToField(activeField);
        }, 100);
      }
    });
    
    const keyboardDidHideListener = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardHeight(0);
      setActiveField(null);
    });
    
    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, [activeField]);

  const fetchPortfolio = async () => {
    try {
      const token = await user?.getIdToken();
      const response = await fetch('https://trendcollab.com/api/portfolio', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setPortfolio(data);
      } else {
        console.error('Failed to fetch portfolio:', response.status);
      }
    } catch (error) {
      console.error('Error fetching portfolio:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddPortfolio = () => {
    setEditingItem(null);
    setFormData({
      brandName: '',
      brandLogoUrl: '',
      collaborationUrl: '',
      description: '',
      collaborationDate: ''
    });
    setShowAddModal(true);
  };

  const handleEditPortfolio = (item: PortfolioItem) => {
    setEditingItem(item);
    setFormData({
      brandName: item.brandName,
      brandLogoUrl: item.brandLogoUrl || '',
      collaborationUrl: item.collaborationUrl || '',
      description: item.description || '',
      collaborationDate: item.collaborationDate || ''
    });
    setShowAddModal(true);
  };

  const handleImagePicker = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (permissionResult.granted === false) {
        Alert.alert('Permission Required', 'Please allow access to your photo library to upload brand logos.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        setUploadingImage(true);
        
        const asset = result.assets[0];
        const formData = new FormData();
        
        // Create form data for upload
        formData.append('logo', {
          uri: asset.uri,
          type: 'image/jpeg',
          name: 'logo.jpg',
        } as any);

        const token = await user?.getIdToken();
        const response = await fetch('https://trendcollab.com/api/portfolio/upload-logo', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
          body: formData,
        });

        if (response.ok) {
          const uploadResult = await response.json();
          setFormData(prev => ({
            ...prev,
            brandLogoUrl: `https://trendcollab.com${uploadResult.fileUrl}`
          }));
          Alert.alert('Success', 'Brand logo uploaded successfully!');
        } else {
          Alert.alert('Error', 'Failed to upload brand logo');
        }
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async () => {
    if (!formData.brandName.trim()) {
      Alert.alert('Error', 'Brand name is required');
      return;
    }

    setSubmitting(true);
    
    try {
      const token = await user?.getIdToken();
      const url = editingItem 
        ? `https://trendcollab.com/api/portfolio/${editingItem.id}`
        : 'https://trendcollab.com/api/portfolio';
      
      const method = editingItem ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        Alert.alert('Success', editingItem ? 'Portfolio updated successfully!' : 'Portfolio added successfully!');
        setShowAddModal(false);
        fetchPortfolio();
      } else {
        const errorData = await response.json();
        Alert.alert('Error', errorData.message || 'Failed to save portfolio');
      }
    } catch (error) {
      console.error('Error saving portfolio:', error);
      Alert.alert('Error', 'Failed to save portfolio');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: PortfolioItem) => {
    Alert.alert(
      'Delete Portfolio Item',
      `Are you sure you want to delete "${item.brandName}" from your portfolio?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await user?.getIdToken();
              const response = await fetch(`https://trendcollab.com/api/portfolio/${item.id}`, {
                method: 'DELETE',
                headers: {
                  'Authorization': `Bearer ${token}`,
                },
              });

              if (response.ok) {
                Alert.alert('Success', 'Portfolio item deleted successfully!');
                fetchPortfolio();
              } else {
                Alert.alert('Error', 'Failed to delete portfolio item');
              }
            } catch (error) {
              console.error('Error deleting portfolio:', error);
              Alert.alert('Error', 'Failed to delete portfolio item');
            }
          },
        },
      ]
    );
  };

  const renderPortfolioItem = ({ item }: { item: PortfolioItem }) => (
    <View style={styles.portfolioItem}>
      <View style={styles.portfolioItemHeader}>
        {item.brandLogoUrl ? (
          <Image source={{ uri: item.brandLogoUrl }} style={styles.brandLogo} />
        ) : (
          <View style={styles.brandLogoPlaceholder}>
            <MaterialCommunityIcons name="image" size={24} color="#9ca3af" />
          </View>
        )}
        <View style={styles.portfolioItemContent}>
          <Text style={styles.brandName}>{item.brandName}</Text>
          {item.description && (
            <Text style={styles.description} numberOfLines={2}>{item.description}</Text>
          )}
          {item.collaborationUrl && (
            <Text style={styles.collaborationUrl} numberOfLines={1}>
              {item.collaborationUrl}
            </Text>
          )}
        </View>
        <View style={styles.portfolioItemActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleEditPortfolio(item)}
          >
            <MaterialCommunityIcons name="pencil" size={16} color="#2563eb" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleDelete(item)}
          >
            <MaterialCommunityIcons name="trash-can" size={16} color="#dc2626" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  if (loading) {
    return <SkeletonLoader />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Portfolio Management</Text>
        <TouchableOpacity onPress={handleAddPortfolio}>
          <MaterialCommunityIcons name="plus" size={24} color="#dc2626" />
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        
        {/* Portfolio Info */}
        <View style={styles.infoCard}>
          <View style={styles.infoHeader}>
            <MaterialCommunityIcons name="briefcase" size={24} color="#7c3aed" />
            <Text style={styles.infoTitle}>Your Brand Collaborations</Text>
          </View>
          <Text style={styles.infoDescription}>
            Showcase your brand collaborations to attract more partnership opportunities. 
            You can add up to 10 brand logos to your portfolio.
          </Text>
          <View style={styles.portfolioStats}>
            <Text style={styles.portfolioCount}>
              {portfolio.length}/10 brands added
            </Text>
          </View>
        </View>

        {/* Add Portfolio Button */}
        <TouchableOpacity 
          style={styles.addButton} 
          onPress={handleAddPortfolio}
          disabled={portfolio.length >= 10}
        >
          <MaterialCommunityIcons name="plus" size={20} color="#ffffff" />
          <Text style={styles.addButtonText}>Add Brand Collaboration</Text>
        </TouchableOpacity>

        {/* Portfolio List */}
        {portfolio.length > 0 ? (
          <FlatList
            data={portfolio}
            renderItem={renderPortfolioItem}
            keyExtractor={(item) => item.id.toString()}
            scrollEnabled={false}
            style={styles.portfolioList}
          />
        ) : (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="briefcase-outline" size={64} color="#9ca3af" />
            <Text style={styles.emptyStateTitle}>No collaborations yet</Text>
            <Text style={styles.emptyStateDescription}>
              Add your first brand collaboration to showcase your work
            </Text>
          </View>
        )}

        {/* Bottom spacing */}
        <View style={styles.bottomSpacing} />
      </ScrollView>

      {/* Add/Edit Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowAddModal(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowAddModal(false)}>
              <MaterialCommunityIcons name="close" size={24} color="#000" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>
              {editingItem ? 'Edit Portfolio' : 'Add Portfolio'}
            </Text>
            <TouchableOpacity onPress={handleSubmit} disabled={submitting}>
              <Text style={[styles.saveButton, submitting && styles.saveButtonDisabled]}>
                {submitting ? 'Saving...' : 'Save'}
              </Text>
            </TouchableOpacity>
          </View>

          <KeyboardAvoidingView
            style={styles.keyboardAvoidingView}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={100}
          >
            <ScrollView 
              ref={scrollViewRef}
              style={styles.modalContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: keyboardHeight + 100 }}
            >
            
            {/* Brand Logo */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Brand Logo</Text>
              <TouchableOpacity 
                style={styles.imageUpload} 
                onPress={handleImagePicker}
                disabled={uploadingImage}
              >
                {uploadingImage ? (
                  <ActivityIndicator size="small" color="#dc2626" />
                ) : formData.brandLogoUrl ? (
                  <Image source={{ uri: formData.brandLogoUrl }} style={styles.uploadedImage} />
                ) : (
                  <>
                    <MaterialCommunityIcons name="camera-plus" size={32} color="#9ca3af" />
                    <Text style={styles.imageUploadText}>Tap to upload brand logo</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {/* Brand Name */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Brand Name *</Text>
              <TextInput
                style={styles.input}
                value={formData.brandName}
                onChangeText={(text) => setFormData(prev => ({ ...prev, brandName: text }))}
                placeholder="Enter brand name"
                placeholderTextColor="#9ca3af"
              />
            </View>

            {/* Collaboration URL */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Collaboration URL</Text>
              <TextInput
                style={styles.input}
                value={formData.collaborationUrl}
                onChangeText={(text) => setFormData(prev => ({ ...prev, collaborationUrl: text }))}
                placeholder="https://instagram.com/p/..."
                placeholderTextColor="#9ca3af"
                keyboardType="url"
              />
            </View>

            {/* Description */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Description</Text>
              <TextInput
                ref={descriptionInputRef}
                style={[styles.input, styles.textArea]}
                value={formData.description}
                onChangeText={(text) => setFormData(prev => ({ ...prev, description: text }))}
                placeholder="Describe your collaboration..."
                placeholderTextColor="#9ca3af"
                multiline
                numberOfLines={4}
                onFocus={() => {
                  setActiveField('description');
                  setTimeout(() => {
                    scrollToField('description');
                  }, 200);
                }}
                onBlur={() => setActiveField(null)}
                blurOnSubmit={false}
                textAlignVertical="top"
              />
            </View>

            {/* Collaboration Date */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Collaboration Date</Text>
              <TextInput
                ref={dateInputRef}
                style={styles.input}
                value={formData.collaborationDate}
                onChangeText={(text) => {
                  // Format input as dd/mm/yyyy
                  const formatted = formatDateInput(text);
                  setFormData(prev => ({ ...prev, collaborationDate: formatted }));
                }}
                placeholder="dd/mm/yyyy"
                placeholderTextColor="#9ca3af"
                keyboardType="numeric"
                maxLength={10}
                onFocus={() => {
                  setActiveField('date');
                  setTimeout(() => {
                    scrollToField('date');
                  }, 200);
                }}
                onBlur={() => setActiveField(null)}
              />
            </View>

            <View style={styles.modalBottomSpacing} />
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  loadingText: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: 12,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  infoCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  infoDescription: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
    marginBottom: 12,
  },
  portfolioStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  portfolioCount: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#dc2626',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    marginTop: 16,
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  portfolioList: {
    marginTop: 16,
  },
  portfolioItem: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  portfolioItemHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  brandLogo: {
    width: 48,
    height: 48,
    borderRadius: 8,
    marginRight: 12,
  },
  brandLogoPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  portfolioItemContent: {
    flex: 1,
  },
  brandName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  description: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 18,
    marginBottom: 4,
  },
  collaborationUrl: {
    fontSize: 12,
    color: '#2563eb',
    textDecorationLine: 'underline',
  },
  portfolioItemActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    padding: 8,
    marginLeft: 4,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateDescription: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 20,
  },
  bottomSpacing: {
    height: 100,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  saveButton: {
    fontSize: 16,
    fontWeight: '600',
    color: '#dc2626',
  },
  saveButtonDisabled: {
    color: '#9ca3af',
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 16,
  },
  formGroup: {
    marginTop: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111827',
    backgroundColor: '#ffffff',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  imageUpload: {
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderStyle: 'dashed',
    borderRadius: 8,
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f9fafb',
  },
  imageUploadText: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 8,
  },
  uploadedImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  modalBottomSpacing: {
    height: 40,
  },
});

// Skeleton Styles for Portfolio Management Screen
const skeletonStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  overviewCard: {
    backgroundColor: 'white',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  overviewContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 16,
  },
  portfolioCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  portfolioHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  portfolioContent: {
    marginBottom: 16,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
});

export default PortfolioManagementScreen;