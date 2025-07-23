import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Platform,
  StatusBar,
  Alert,
  KeyboardAvoidingView,
  TextInput,
  Modal,
  FlatList,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config/api';
import { Card, Button, ActivityIndicator } from 'react-native-paper';
import { DatePicker } from '../components/DatePicker';
import { LocationAutocomplete } from '../components/LocationAutocomplete';

interface RFPFormData {
  title: string;
  description: string;
  niche: string;
  budget: string;
  language: string;
  deadline: string;
  campaignTypes: string[];
  location: string;
  additionalRequirements: string;
}

const BUDGET_OPTIONS = [
  '₹1,000 - ₹3,000',
  '₹3,000 - ₹5,000',
  '₹5,000 - ₹8,000',
  '₹8,000 - ₹10,000',
  '₹10,000 - ₹25,000',
  '₹25,000 - ₹50,000',
  '₹50,000+'
];

const DEADLINE_OPTIONS = [
  'Within 1 week',
  'Within 2 weeks',
  'Within 1 month',
  'Within 2 months',
  'Flexible timeline'
];

const CAMPAIGN_TYPES = [
  { id: "instagram_posts", label: "Instagram Posts" },
  { id: "instagram_reels", label: "Instagram Reels" },
  { id: "instagram_stories", label: "Instagram Stories" },
  { id: "youtube_videos", label: "YouTube Videos" },
  { id: "youtube_shorts", label: "YouTube Shorts" },
  { id: "affiliate", label: "Affiliate Marketing" },
  { id: "barter", label: "Barter Collaboration" },
  { id: "giveaway", label: "Giveaway" },
];

const NICHE_OPTIONS = [
  'Beauty & Fashion',
  'Food & Cooking',
  'Travel & Adventure',
  'Technology',
  'Fitness & Health',
  'Entertainment',
  'Lifestyle',
  'Education',
  'Comedy',
  'Gaming',
  'Finance',
  'Home & Decor',
  'Photography',
  'Art & Design',
  'Music',
  'Business'
];

const LANGUAGE_OPTIONS = [
  'English',
  'Hindi', 
  'Bengali',
  'Tamil',
  'Telugu',
  'Marathi',
  'Gujarati',
  'Kannada',
  'Malayalam',
  'Punjabi',
  'Urdu',
  'Odia',
  'Assamese',
  'Nepali',
  'Konkani',
  'Sindhi'
];

export default function PostRFPScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [enhancingDescription, setEnhancingDescription] = useState(false);
  const [formData, setFormData] = useState<RFPFormData>({
    title: '',
    description: '',
    niche: '',
    budget: '',
    language: '',
    deadline: '',
    campaignTypes: [],
    location: '',
    additionalRequirements: '',
  });

  // Dynamic data states
  const [availableNiches, setAvailableNiches] = useState<string[]>([]);
  const [availableLanguages, setAvailableLanguages] = useState<string[]>([]);
  const [loadingNiches, setLoadingNiches] = useState(true);
  const [loadingLanguages, setLoadingLanguages] = useState(true);

  // Modal states
  const [showNicheModal, setShowNicheModal] = useState(false);
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [showLanguageModal, setShowLanguageModal] = useState(false);

  const [showCampaignTypesModal, setShowCampaignTypesModal] = useState(false);

  // Fetch niches and languages on component mount
  useEffect(() => {
    fetchNiches();
    fetchLanguages();
  }, []);

  const fetchNiches = async () => {
    try {
      setLoadingNiches(true);
      const response = await fetch(`${API_BASE_URL}/api/niches`, {
        headers: {
          'Authorization': `Bearer ${await user?.getIdToken()}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        setAvailableNiches(data.map((niche: any) => niche.name));
      } else {
        // Fallback to static niches if API fails
        setAvailableNiches(NICHE_OPTIONS);
      }
    } catch (error) {
      console.error('Error fetching niches:', error);
      setAvailableNiches(NICHE_OPTIONS);
    } finally {
      setLoadingNiches(false);
    }
  };

  const fetchLanguages = async () => {
    try {
      setLoadingLanguages(true);
      const response = await fetch(`${API_BASE_URL}/api/rfps/languages`, {
        headers: {
          'Authorization': `Bearer ${await user?.getIdToken()}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        setAvailableLanguages(data);
      } else {
        // Fallback to static languages if API fails
        setAvailableLanguages(LANGUAGE_OPTIONS);
      }
    } catch (error) {
      console.error('Error fetching languages:', error);
      setAvailableLanguages(LANGUAGE_OPTIONS);
    } finally {
      setLoadingLanguages(false);
    }
  };

  const handleEnhanceDescription = async () => {
    if (!formData.description.trim() || formData.description.length < 10) {
      Alert.alert('Error', 'Please write a basic description first (at least 10 characters)');
      return;
    }

    try {
      setEnhancingDescription(true);
      const response = await fetch(`${API_BASE_URL}/api/enhance-description`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await user?.getIdToken()}`,
        },
        body: JSON.stringify({
          description: formData.description,
          niche: formData.niche || '',
          budget: formData.budget || '',
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.enhancedDescription) {
          setFormData(prev => ({
            ...prev,
            description: data.enhancedDescription
          }));
          Alert.alert(
            'Success!', 
            'Your campaign description has been enhanced with AI to be more professional and compelling.',
            [{ text: 'OK' }]
          );
        }
      } else {
        throw new Error('Failed to enhance description');
      }
    } catch (error) {
      console.error('Error enhancing description:', error);
      Alert.alert('Error', 'Failed to enhance description. Please try again.');
    } finally {
      setEnhancingDescription(false);
    }
  };

  const handleInputChange = (field: keyof RFPFormData, value: string | string[]) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleCampaignTypeToggle = (typeId: string) => {
    setFormData(prev => ({
      ...prev,
      campaignTypes: prev.campaignTypes.includes(typeId)
        ? prev.campaignTypes.filter(t => t !== typeId)
        : [...prev.campaignTypes, typeId]
    }));
  };

  const validateForm = () => {
    if (!formData.title.trim()) {
      Alert.alert('Error', 'Please enter a campaign title');
      return false;
    }
    if (formData.title.length < 5) {
      Alert.alert('Error', 'Title must be at least 5 characters long');
      return false;
    }
    if (!formData.description.trim()) {
      Alert.alert('Error', 'Please enter a campaign description');
      return false;
    }
    if (formData.description.length < 20) {
      Alert.alert('Error', 'Description must be at least 20 characters long');
      return false;
    }
    if (!formData.niche) {
      Alert.alert('Error', 'Please select a niche');
      return false;
    }
    if (!formData.budget) {
      Alert.alert('Error', 'Please select a budget range');
      return false;
    }
    if (!formData.language) {
      Alert.alert('Error', 'Please select a language');
      return false;
    }
    if (!formData.deadline) {
      Alert.alert('Error', 'Please select a deadline');
      return false;
    }
    if (formData.campaignTypes.length === 0) {
      Alert.alert('Error', 'Please select at least one campaign type');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const token = await user?.getIdToken();
      if (!token) {
        Alert.alert('Error', 'Authentication required');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/api/rfps`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        Alert.alert(
          'Success',
          'Your RFP has been posted successfully!',
          [
            {
              text: 'OK',
              onPress: () => navigation.goBack(),
            },
          ]
        );
      } else {
        const errorData = await response.json();
        Alert.alert('Error', errorData.message || 'Failed to post RFP');
      }
    } catch (error) {
      console.error('Error posting RFP:', error);
      Alert.alert('Error', 'Failed to post RFP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const SelectionModal = ({ 
    visible, 
    onClose, 
    title, 
    options, 
    selectedValue, 
    onSelect 
  }: {
    visible: boolean;
    onClose: () => void;
    title: string;
    options: string[];
    selectedValue: string;
    onSelect: (value: string) => void;
  }) => (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{title}</Text>
            <TouchableOpacity onPress={onClose}>
              <MaterialCommunityIcons name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>
          <FlatList
            data={options}
            keyExtractor={(item) => item}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.optionItem,
                  selectedValue === item && styles.selectedOption
                ]}
                onPress={() => {
                  onSelect(item);
                  onClose();
                }}
              >
                <Text style={[
                  styles.optionText,
                  selectedValue === item && styles.selectedOptionText
                ]}>
                  {item}
                </Text>
                {selectedValue === item && (
                  <MaterialCommunityIcons name="check" size={20} color="#dc2626" />
                )}
              </TouchableOpacity>
            )}
          />
        </View>
      </View>
    </Modal>
  );

  const CampaignTypesModal = () => (
    <Modal visible={showCampaignTypesModal} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Campaign Types</Text>
            <TouchableOpacity onPress={() => setShowCampaignTypesModal(false)}>
              <MaterialCommunityIcons name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>
          <FlatList
            data={CAMPAIGN_TYPES}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.optionItem,
                  formData.campaignTypes.includes(item.id) && styles.selectedOption
                ]}
                onPress={() => handleCampaignTypeToggle(item.id)}
              >
                <Text style={[
                  styles.optionText,
                  formData.campaignTypes.includes(item.id) && styles.selectedOptionText
                ]}>
                  {item.label}
                </Text>
                {formData.campaignTypes.includes(item.id) && (
                  <MaterialCommunityIcons name="check" size={20} color="#dc2626" />
                )}
              </TouchableOpacity>
            )}
          />
          <Button
            mode="contained"
            style={styles.doneButton}
            onPress={() => setShowCampaignTypesModal(false)}
          >
            Done ({formData.campaignTypes.length} selected)
          </Button>
        </View>
      </View>
    </Modal>
  );

  return (
    <SafeAreaView style={styles.container}>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoidingView}
      >
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          
          {/* Campaign Title */}
          <Card style={styles.card}>
            <Card.Content>
              <Text style={styles.fieldLabel}>Campaign Title *</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Enter your campaign title"
                value={formData.title}
                onChangeText={(text) => handleInputChange('title', text)}
                multiline={false}
              />
            </Card.Content>
          </Card>

          {/* Campaign Description */}
          <Card style={styles.card}>
            <Card.Content>
              <View style={styles.labelWithTooltip}>
                <Text style={styles.fieldLabel}>Campaign Description *</Text>
                <TouchableOpacity style={styles.tooltipIcon}>
                  <MaterialCommunityIcons name="information-outline" size={16} color="#666" />
                </TouchableOpacity>
              </View>
              <Text style={styles.tooltipText}>
                Write at least 10 characters to unlock AI enhancement feature. AI will improve your description professionally.
              </Text>
              <TextInput
                style={[styles.textInput, styles.textAreaLarge]}
                placeholder="Describe your campaign requirements, deliverables, and expectations"
                value={formData.description}
                onChangeText={(text) => handleInputChange('description', text)}
                multiline
                numberOfLines={6}
                textAlignVertical="top"
              />
              {formData.description.length > 10 && (
                <TouchableOpacity
                  style={[styles.enhanceButtonFixed, enhancingDescription && styles.enhanceButtonLoading]}
                  onPress={handleEnhanceDescription}
                  disabled={enhancingDescription}
                >
                  {enhancingDescription ? (
                    <>
                      <MaterialCommunityIcons name="loading" size={16} color="#dc2626" />
                      <Text style={styles.enhanceButtonText}>AI writing campaign draft...</Text>
                    </>
                  ) : (
                    <>
                      <MaterialCommunityIcons name="magic-staff" size={16} color="#dc2626" />
                      <Text style={styles.enhanceButtonText}>Enhance with AI</Text>
                    </>
                  )}
                </TouchableOpacity>
              )}
            </Card.Content>
          </Card>

          {/* Niche Selection */}
          <Card style={styles.card}>
            <Card.Content>
              <Text style={styles.fieldLabel}>Niche *</Text>
              <TouchableOpacity 
                style={styles.selectButton}
                onPress={() => setShowNicheModal(true)}
              >
                <Text style={[
                  styles.selectButtonText,
                  formData.niche ? styles.selectedText : styles.placeholderText
                ]}>
                  {formData.niche || 'Select a niche'}
                </Text>
                <MaterialCommunityIcons name="chevron-down" size={20} color="#666" />
              </TouchableOpacity>
            </Card.Content>
          </Card>

          {/* Budget Selection */}
          <Card style={styles.card}>
            <Card.Content>
              <Text style={styles.fieldLabel}>Budget Range *</Text>
              <TouchableOpacity 
                style={styles.selectButton}
                onPress={() => setShowBudgetModal(true)}
              >
                <Text style={[
                  styles.selectButtonText,
                  formData.budget ? styles.selectedText : styles.placeholderText
                ]}>
                  {formData.budget || 'Select budget range'}
                </Text>
                <MaterialCommunityIcons name="chevron-down" size={20} color="#666" />
              </TouchableOpacity>
            </Card.Content>
          </Card>

          {/* Language Selection */}
          <Card style={styles.card}>
            <Card.Content>
              <Text style={styles.fieldLabel}>Language *</Text>
              <TouchableOpacity 
                style={styles.selectButton}
                onPress={() => setShowLanguageModal(true)}
              >
                <Text style={[
                  styles.selectButtonText,
                  formData.language ? styles.selectedText : styles.placeholderText
                ]}>
                  {formData.language || 'Select language'}
                </Text>
                <MaterialCommunityIcons name="chevron-down" size={20} color="#666" />
              </TouchableOpacity>
            </Card.Content>
          </Card>

          {/* Deadline Selection */}
          <Card style={styles.card}>
            <Card.Content>
              <DatePicker
                selectedDate={formData.deadline}
                onDateChange={(date) => handleInputChange('deadline', date)}
                placeholder="Select deadline"
                label="Deadline *"
              />
            </Card.Content>
          </Card>

          {/* Campaign Types */}
          <Card style={styles.card}>
            <Card.Content>
              <Text style={styles.fieldLabel}>Campaign Types *</Text>
              <TouchableOpacity 
                style={styles.selectButton}
                onPress={() => setShowCampaignTypesModal(true)}
              >
                <Text style={[
                  styles.selectButtonText,
                  formData.campaignTypes.length > 0 ? styles.selectedText : styles.placeholderText
                ]}>
                  {formData.campaignTypes.length > 0 
                    ? `${formData.campaignTypes.length} type${formData.campaignTypes.length > 1 ? 's' : ''} selected`
                    : 'Select campaign types'
                  }
                </Text>
                <MaterialCommunityIcons name="chevron-down" size={20} color="#666" />
              </TouchableOpacity>
            </Card.Content>
          </Card>

          {/* Location */}
          <Card style={styles.card}>
            <Card.Content>
              <LocationAutocomplete
                value={formData.location}
                onChange={(value) => handleInputChange('location', value)}
                placeholder="Enter preferred location"
                label="Location (Optional)"
              />
            </Card.Content>
          </Card>



          {/* Submit Button */}
          <Button
            mode="contained"
            style={styles.submitButton}
            onPress={handleSubmit}
            loading={loading}
            disabled={loading}
          >
            {loading ? 'Posting RFP...' : 'Post RFP'}
          </Button>

          {/* Bottom spacing */}
          <View style={styles.bottomSpacing} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Modals */}
      <SelectionModal
        visible={showNicheModal}
        onClose={() => setShowNicheModal(false)}
        title="Select Niche"
        options={loadingNiches ? ['Loading...'] : availableNiches}
        selectedValue={formData.niche}
        onSelect={(value) => handleInputChange('niche', value)}
      />

      <SelectionModal
        visible={showBudgetModal}
        onClose={() => setShowBudgetModal(false)}
        title="Select Budget Range"
        options={BUDGET_OPTIONS}
        selectedValue={formData.budget}
        onSelect={(value) => handleInputChange('budget', value)}
      />

      <SelectionModal
        visible={showLanguageModal}
        onClose={() => setShowLanguageModal(false)}
        title="Select Language"
        options={loadingLanguages ? ['Loading...'] : availableLanguages}
        selectedValue={formData.language}
        onSelect={(value) => handleInputChange('language', value)}
      />



      <CampaignTypesModal />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },

  keyboardAvoidingView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    paddingTop: 8,
  },
  card: {
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: '#ffffff',
    elevation: 3,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  fieldLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    backgroundColor: '#fafafa',
  },
  textArea: {
    minHeight: 80,
  },
  textAreaLarge: {
    minHeight: 140,
  },
  selectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#fafafa',
  },
  selectButtonText: {
    fontSize: 16,
    flex: 1,
  },
  selectedText: {
    color: '#333',
  },
  placeholderText: {
    color: '#999',
  },
  submitButton: {
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 16,
    paddingVertical: 16,
    backgroundColor: '#dc2626',
    borderRadius: 12,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  bottomSpacing: {
    height: 100,
  },
  enhanceButtonFixed: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#dc2626',
    borderRadius: 6,
    backgroundColor: '#fff',
    marginTop: 8,
    alignSelf: 'flex-end',
  },
  enhanceButtonLoading: {
    backgroundColor: '#fef2f2',
    opacity: 0.8,
  },
  
  // Modal styles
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
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  selectedOption: {
    backgroundColor: '#fef2f2',
  },
  optionText: {
    fontSize: 16,
    color: '#333',
    flex: 1,
  },
  selectedOptionText: {
    color: '#dc2626',
    fontWeight: '600',
  },
  doneButton: {
    marginHorizontal: 20,
    marginTop: 16,
    backgroundColor: '#dc2626',
  },
  enhanceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#dc2626',
    backgroundColor: '#fef2f2',
  },
  enhanceButtonText: {
    fontSize: 12,
    color: '#dc2626',
    fontWeight: '600',
    marginLeft: 4,
  },
  labelWithTooltip: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tooltipIcon: {
    marginLeft: 6,
  },
  tooltipText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
    fontStyle: 'italic',
  },
});