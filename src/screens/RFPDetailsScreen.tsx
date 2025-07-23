import React, { useState, useEffect } from 'react';
import {
  ScrollView,
  View,
  StyleSheet,
  Alert,
  Linking,
  Modal,
  TouchableOpacity,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import {
  Text,
  Button,
  Card,
  Chip,
  IconButton,
  ActivityIndicator,
  TextInput,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { NavigationProp, RouteProp } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config/api';

interface RFP {
  id: number;
  title: string;
  description: string;
  budget: number;
  deadline: string;
  businessId: number;
  requirements: string[];
  preferredLocation: string;
  campaignType: string;
  isUnlocked?: boolean;
}

interface Business {
  id: number;
  businessName: string;
  contactEmail: string;
  whatsappNumber: string;
  website: string;
}

type RootStackParamList = {
  RFPDetails: { rfpId: number };
};

type RFPDetailsScreenProps = {
  navigation: NavigationProp<RootStackParamList>;
  route: RouteProp<RootStackParamList, 'RFPDetails'>;
};

export default function RFPDetailsScreen({ navigation, route }: RFPDetailsScreenProps) {
  const rfpId = route?.params?.rfpId;
  const { user } = useAuth();
  
  const [rfp, setRfp] = useState<RFP | null>(null);
  const [business, setBusiness] = useState<Business | null>(null);
  const [userBusiness, setUserBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState(true);
  const [submittingProposal, setSubmittingProposal] = useState(false);
  const [showProposalModal, setShowProposalModal] = useState(false);
  const [hasSubmittedProposal, setHasSubmittedProposal] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  
  const [proposalData, setProposalData] = useState({
    proposal: '',
    quotedPrice: '',
    deliveryDate: new Date(),
    sampleWorkUrl: '',
  });
  const [deliverables, setDeliverables] = useState(['']);

  // Calendar helper functions
  const changeMonth = (direction: number) => {
    const newMonth = new Date(currentMonth);
    newMonth.setMonth(currentMonth.getMonth() + direction);
    setCurrentMonth(newMonth);
  };

  const getMonthYearText = (date: Date) => {
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  const generateCalendarDays = (monthDate: Date) => {
    const firstDay = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());
    
    const days: any[] = [];
    const today = new Date();
    const selectedDate = proposalData.deliveryDate;
    
    for (let i = 0; i < 42; i++) {
      const current = new Date(startDate);
      current.setDate(startDate.getDate() + i);
      
      const isCurrentMonth = current.getMonth() === monthDate.getMonth();
      const isToday = current.toDateString() === today.toDateString();
      const isSelected = current.toDateString() === selectedDate.toDateString();
      
      days.push({
        date: current,
        day: current.getDate(),
        isCurrentMonth,
        isToday,
        isSelected,
      });
    }
    
    return days;
  };

  const selectDate = (date: Date) => {
    setProposalData(prev => ({ ...prev, deliveryDate: date }));
  };

  const checkProposalStatus = async () => {
    if (!user || !rfpId) return;

    try {
      const token = await user.getIdToken();
      const response = await fetch(`${API_BASE_URL}/api/rfps/${rfpId}/proposals`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const proposals = await response.json();
        if (proposals && proposals.length > 0) {
          console.log('[PROPOSAL-CHECK] Found existing proposals:', proposals.length);
          setHasSubmittedProposal(true);
        }
      }
    } catch (error) {
      console.error('Error checking proposal status:', error);
      // Don't show error to user, just assume no proposal exists
    }
  };

  const loadUserBusinessProfile = async () => {
    if (!user) return;

    try {
      const token = await user.getIdToken();
      const response = await fetch(`${API_BASE_URL}/api/business-profile`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const businessData = await response.json();
        setUserBusiness(businessData);
      }
      // If response is not ok, user is not a business (creator), which is fine
    } catch (error) {
      console.log('User is not a business user (creator):', error);
      // This is expected for creator users
    }
  };

  const loadRFPDetails = async () => {
    if (!user || !rfpId) return;

    try {
      const token = await user.getIdToken();
      const response = await fetch(`${API_BASE_URL}/api/rfps/${rfpId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to load RFP details');
      }

      const data = await response.json();
      setRfp(data);

      if (data.businessId) {
        const businessResponse = await fetch(`${API_BASE_URL}/api/business/${data.businessId}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        if (businessResponse.ok) {
          const businessData = await businessResponse.json();
          setBusiness(businessData);
        }
      }
    } catch (error) {
      console.error('Error loading RFP:', error);
      Alert.alert('Error', 'Failed to load campaign details');
    } finally {
      setLoading(false);
    }
  };

  // Deliverable management functions
  const addDeliverable = () => {
    setDeliverables([...deliverables, '']);
  };

  const removeDeliverable = (index: number) => {
    setDeliverables(deliverables.filter((_, i) => i !== index));
  };

  const updateDeliverable = (index: number, value: string) => {
    const newDeliverables = [...deliverables];
    newDeliverables[index] = value;
    setDeliverables(newDeliverables);
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  // Load RFP details and check proposal status when component mounts
  useEffect(() => {
    if (rfpId) {
      loadRFPDetails();
      checkProposalStatus();
      loadUserBusinessProfile();
    } else {
      setLoading(false);
      Alert.alert('Error', 'No campaign ID provided', [
        { text: 'Go Back', onPress: () => navigation.goBack() }
      ]);
    }
  }, [rfpId]);

  const submitProposalForm = async () => {
    if (!user || !rfp) return;

    // Validation
    if (!proposalData.proposal.trim()) {
      Alert.alert('Error', 'Please enter your offer message');
      return;
    }
    if (!proposalData.quotedPrice.trim()) {
      Alert.alert('Error', 'Please enter your proposed budget');
      return;
    }
    if (deliverables.filter(d => d.trim().length > 0).length === 0) {
      Alert.alert('Error', 'Please add at least one deliverable');
      return;
    }

    setSubmittingProposal(true);

    try {
      const token = await user.getIdToken();
      
      // Prepare proposal data to match backend schema
      const proposalPayload = {
        rfpId: rfp.id,
        proposal: proposalData.proposal,
        quotedPrice: parseFloat(proposalData.quotedPrice),
        deliveryTime: proposalData.deliveryDate.toISOString().split('T')[0], // Convert Date to string format
        deliverables: deliverables.filter(d => d.trim().length > 0),
        sampleWorkUrl: proposalData.sampleWorkUrl,
      };

      console.log('[PROPOSAL-SUBMIT] Sending payload:', JSON.stringify(proposalPayload, null, 2));

      const response = await fetch(`${API_BASE_URL}/api/rfps/${rfp.id}/proposals`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(proposalPayload),
      });

      console.log('[PROPOSAL-SUBMIT] Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.log('[PROPOSAL-SUBMIT] Error response:', errorText);
        throw new Error(`Failed to submit proposal: ${response.status} ${errorText}`);
      }

      setShowProposalModal(false);
      setHasSubmittedProposal(true);
      Alert.alert('Success', 'Your proposal has been submitted successfully!');
    } catch (error) {
      console.error('Error submitting proposal:', error);
      Alert.alert('Error', 'Failed to submit proposal. Please try again.');
    } finally {
      setSubmittingProposal(false);
    }
  };

  const handleContactBusiness = (type: 'email' | 'whatsapp') => {
    if (!business) return;

    if (type === 'email' && business.contactEmail) {
      Linking.openURL(`mailto:${business.contactEmail}`);
    } else if (type === 'whatsapp' && business.whatsappNumber) {
      Linking.openURL(`https://wa.me/${business.whatsappNumber.replace(/[^0-9]/g, '')}`);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#dc2626" />
          <Text style={styles.loadingText}>Loading campaign details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!rfp) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.errorText}>Campaign not found</Text>
          <Button
            mode="contained"
            onPress={() => navigation.goBack()}
          >
            Go Back
          </Button>
        </View>
      </SafeAreaView>
    );
  }

  const deadlinePassed = new Date(rfp.deadline) < new Date();

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Campaign Info */}
        <Card style={styles.campaignCard}>
          <Card.Content>
            <Text variant="headlineSmall" style={styles.campaignTitle}>
              {rfp.title}
            </Text>
            
            <View style={styles.campaignMeta}>
              <View style={styles.metaRow}>
                <MaterialCommunityIcons name="cash" size={16} color="#6b7280" />
                <Text style={styles.metaText}>Budget: ₹{rfp.budget?.toLocaleString()}</Text>
              </View>
              <View style={styles.metaRow}>
                <MaterialCommunityIcons name="calendar" size={16} color="#6b7280" />
                <Text style={styles.metaText}>
                  Deadline: {new Date(rfp.deadline).toLocaleDateString()}
                </Text>
              </View>
            </View>

            <Text style={styles.description}>{rfp.description}</Text>

            {/* Requirements */}
            {rfp.requirements && rfp.requirements.length > 0 && (
              <View style={styles.requirementsSection}>
                <Text variant="titleMedium" style={styles.sectionTitle}>
                  Requirements
                </Text>
                {rfp.requirements.map((req, index) => (
                  <View key={index} style={styles.requirementItem}>
                    <Text style={styles.requirementText}>• {req}</Text>
                  </View>
                ))}
              </View>
            )}
          </Card.Content>
        </Card>

        {/* Business Info */}
        {business && (
          <Card style={styles.businessCard}>
            <Card.Content>
              <Text variant="titleMedium" style={styles.sectionTitle}>
                Business Information
              </Text>
              <Text style={styles.businessName}>{business.businessName}</Text>
              
              <View style={styles.contactActions}>
                {business.contactEmail && (
                  <Button
                    mode="outlined"
                    onPress={() => handleContactBusiness('email')}
                    style={styles.contactButton}
                    icon="email"
                  >
                    Email
                  </Button>
                )}
                {business.whatsappNumber && (
                  <Button
                    mode="outlined"
                    onPress={() => handleContactBusiness('whatsapp')}
                    style={styles.contactButton}
                    icon="whatsapp"
                  >
                    WhatsApp
                  </Button>
                )}
              </View>
            </Card.Content>
          </Card>
        )}
      </ScrollView>

      {/* Bottom Action */}
      <View style={styles.bottomAction}>
        {deadlinePassed ? (
          <Button
            mode="outlined"
            disabled
            style={styles.expiredButton}
            labelStyle={styles.expiredButtonLabel}
          >
            Campaign Expired
          </Button>
        ) : userBusiness && rfp && userBusiness.id === rfp.businessId ? (
          <Button
            mode="outlined"
            disabled
            style={styles.expiredButton}
            labelStyle={styles.expiredButtonLabel}
            icon="account-check"
          >
            You Created This Campaign
          </Button>
        ) : hasSubmittedProposal ? (
          <Button
            mode="outlined"
            style={styles.submittedButton}
            labelStyle={styles.submittedButtonLabel}
            icon="check-circle"
          >
            Proposal Submitted
          </Button>
        ) : (
          <Button
            mode="contained"
            onPress={() => setShowProposalModal(true)}
            style={styles.submitButton}
            labelStyle={styles.submitButtonLabel}
            icon="send"
          >
            Submit Proposal
          </Button>
        )}
      </View>

      {/* Proposal Modal */}
      <Modal
        visible={showProposalModal}
        animationType="slide"
        transparent
        statusBarTranslucent
      >
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.keyboardAvoidingView}
          >
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text variant="headlineSmall" style={styles.modalTitle}>
                  Submit Proposal
                </Text>
                <IconButton
                  icon="close"
                  size={24}
                  onPress={() => setShowProposalModal(false)}
                  style={styles.closeButton}
                />
              </View>

              <ScrollView 
                style={styles.modalBody}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                <Text variant="titleMedium" style={styles.fieldLabel}>
                  Offer Message *
                </Text>
                <Text style={styles.fieldDescription}>
                  Explain your approach, experience, and why you're the perfect fit for this project
                </Text>
                <TextInput
                  mode="outlined"
                  multiline
                  numberOfLines={6}
                  value={proposalData.proposal}
                  onChangeText={(text) => setProposalData(prev => ({ ...prev, proposal: text }))}
                  placeholder="Hi! I'm excited about your project. Here's how I can help..."
                  style={[styles.textInput, { minHeight: 120 }]}
                />

                <Text variant="titleMedium" style={styles.fieldLabel}>
                  Proposed Budget (₹) *
                </Text>
                <Text style={styles.fieldDescription}>
                  Quote your best price for this project including all deliverables
                </Text>
                <TextInput
                  mode="outlined"
                  value={proposalData.quotedPrice}
                  onChangeText={(text) => setProposalData(prev => ({ ...prev, quotedPrice: text }))}
                  placeholder="₹ 15,000"
                  keyboardType="numeric"
                  style={styles.textInput}
                />

                <Text variant="titleMedium" style={styles.fieldLabel}>
                  Estimated Delivery Date *
                </Text>
                <Text style={styles.fieldDescription}>
                  When can you complete this project?
                </Text>
                <TouchableOpacity
                  style={styles.datePickerButton}
                  onPress={() => setShowDatePicker(true)}
                >
                  <Text style={styles.datePickerText}>
                    {formatDate(proposalData.deliveryDate)}
                  </Text>
                  <MaterialCommunityIcons name="calendar" size={20} color="#6b7280" />
                </TouchableOpacity>

                <Text variant="titleMedium" style={styles.fieldLabel}>
                  Sample Work URL (Optional)
                </Text>
                <Text style={styles.fieldDescription}>
                  Share a link to your best relevant work or portfolio
                </Text>
                <TextInput
                  mode="outlined"
                  value={proposalData.sampleWorkUrl}
                  onChangeText={(text) => setProposalData(prev => ({ ...prev, sampleWorkUrl: text }))}
                  placeholder="https://instagram.com/yourwork or portfolio link"
                  keyboardType="url"
                  style={styles.textInput}
                />

                <Text variant="titleMedium" style={styles.fieldLabel}>
                  Deliverables *
                </Text>
                <Text style={styles.fieldDescription}>
                  List exactly what you'll deliver (e.g., "5 Instagram posts", "1 YouTube video", "Product photos")
                </Text>
                {deliverables.map((deliverable, index) => (
                  <View key={index} style={styles.deliverableRow}>
                    <TextInput
                      mode="outlined"
                      value={deliverable}
                      onChangeText={(text) => updateDeliverable(index, text)}
                      placeholder={`Deliverable ${index + 1}`}
                      style={styles.deliverableInput}
                    />
                    {deliverables.length > 1 && (
                      <IconButton
                        icon="minus"
                        size={20}
                        onPress={() => removeDeliverable(index)}
                        style={styles.removeButton}
                      />
                    )}
                  </View>
                ))}
                <Button
                  mode="outlined"
                  onPress={addDeliverable}
                  style={styles.addDeliverableButton}
                  icon="plus"
                >
                  Add Deliverable
                </Button>
              </ScrollView>

              <View style={styles.modalFooter}>
                <Button
                  mode="outlined"
                  onPress={() => setShowProposalModal(false)}
                  style={styles.cancelButton}
                >
                  Cancel
                </Button>
                <Button
                  mode="contained"
                  onPress={submitProposalForm}
                  loading={submittingProposal}
                  disabled={submittingProposal}
                  style={styles.submitModalButton}
                >
                  Submit Proposal
                </Button>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>

        {/* Calendar Date Picker Modal */}
        <Modal
          visible={showDatePicker}
          animationType="slide"
          transparent
          statusBarTranslucent
        >
          <View style={styles.datePickerOverlay}>
            <View style={styles.datePickerModal}>
              <Text variant="titleMedium" style={styles.datePickerTitle}>
                Select Delivery Date
              </Text>
              <View style={styles.calendarContainer}>
                {/* Calendar Grid */}
                <View style={styles.calendarHeader}>
                  <TouchableOpacity onPress={() => changeMonth(-1)}>
                    <MaterialCommunityIcons name="chevron-left" size={24} color="#dc2626" />
                  </TouchableOpacity>
                  <Text style={styles.monthYearText}>
                    {getMonthYearText(currentMonth)}
                  </Text>
                  <TouchableOpacity onPress={() => changeMonth(1)}>
                    <MaterialCommunityIcons name="chevron-right" size={24} color="#dc2626" />
                  </TouchableOpacity>
                </View>
                
                <View style={styles.weekDaysHeader}>
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                    <Text key={day} style={styles.weekDayText}>{day}</Text>
                  ))}
                </View>
                
                <View style={styles.calendarGrid}>
                  {generateCalendarDays(currentMonth).map((day, index) => (
                    <TouchableOpacity
                      key={index}
                      style={[
                        styles.calendarDay,
                        day.isToday && styles.todayDay,
                        day.isSelected && styles.selectedDay,
                        !day.isCurrentMonth && styles.otherMonthDay
                      ]}
                      onPress={() => day.isCurrentMonth && selectDate(day.date)}
                      disabled={!day.isCurrentMonth}
                    >
                      <Text style={[
                        styles.calendarDayText,
                        day.isToday && styles.todayDayText,
                        day.isSelected && styles.selectedDayText,
                        !day.isCurrentMonth && styles.otherMonthDayText
                      ]}>
                        {day.day}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              
              <View style={styles.datePickerButtons}>
                <Button
                  mode="outlined"
                  onPress={() => setShowDatePicker(false)}
                  style={styles.datePickerButtonInModal}
                >
                  Cancel
                </Button>
                <Button
                  mode="contained"
                  onPress={() => setShowDatePicker(false)}
                  style={styles.datePickerButtonInModal}
                >
                  Done
                </Button>
              </View>
            </View>
          </View>
        </Modal>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  scrollView: {
    flex: 1,
    paddingBottom: 100,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: '#6b7280',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 16,
    marginBottom: 16,
  },

  campaignCard: {
    margin: 16,
    backgroundColor: '#ffffff',
  },
  campaignTitle: {
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  campaignMeta: {
    marginBottom: 16,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  metaText: {
    marginLeft: 8,
    color: '#6b7280',
    fontSize: 14,
  },
  description: {
    color: '#374151',
    lineHeight: 20,
    marginBottom: 16,
  },
  requirementsSection: {
    marginTop: 16,
  },
  sectionTitle: {
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  requirementItem: {
    marginBottom: 4,
  },
  requirementText: {
    color: '#374151',
    fontSize: 14,
  },
  businessCard: {
    margin: 16,
    backgroundColor: '#ffffff',
  },
  businessName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  contactActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  contactButton: {
    flex: 1,
  },
  bottomAction: {
    backgroundColor: '#ffffff',
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 100,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    marginTop: 16,
  },
  submitButton: {
    backgroundColor: '#dc2626',
  },
  submitButtonLabel: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  expiredButton: {
    borderColor: '#d1d5db',
  },
  expiredButtonLabel: {
    color: '#9ca3af',
  },
  submittedButton: {
    borderColor: '#10b981',
    backgroundColor: '#f0fdf4',
  },
  submittedButtonLabel: {
    color: '#10b981',
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  keyboardAvoidingView: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '95%',
    minHeight: '85%',
    height: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalTitle: {
    fontWeight: '600',
    color: '#111827',
  },
  closeButton: {
    margin: 0,
  },
  modalBody: {
    flex: 1,
    padding: 20,
    paddingBottom: 24,
  },
  fieldLabel: {
    marginBottom: 12,
    marginTop: 20,
    color: '#374151',
    fontWeight: '600',
    fontSize: 16,
  },
  textInput: {
    marginBottom: 20,
    fontSize: 16,
  },
  fieldDescription: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 16,
    lineHeight: 20,
  },

  datePickerButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 4,
    padding: 16,
    backgroundColor: '#ffffff',
    marginBottom: 16,
  },
  datePickerText: {
    fontSize: 16,
    color: '#374151',
  },
  deliverableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  deliverableInput: {
    flex: 1,
    marginRight: 8,
    marginBottom: 0,
  },
  removeButton: {
    margin: 0,
  },
  addDeliverableButton: {
    marginTop: 8,
    marginBottom: 16,
    borderColor: '#dc2626',
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 20,
    paddingBottom: 30,
    gap: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    backgroundColor: '#ffffff',
  },
  cancelButton: {
    flex: 1,
    borderColor: '#dc2626',
    borderWidth: 1,
  },
  submitModalButton: {
    flex: 1,
    backgroundColor: '#dc2626',
    minHeight: 48,
  },
  datePickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  datePickerModal: {
    backgroundColor: 'white',
    margin: 20,
    borderRadius: 16,
    padding: 20,
    minWidth: 300,
  },
  datePickerTitle: {
    textAlign: 'center',
    marginBottom: 16,
    color: '#dc2626',
    fontWeight: '600',
  },
  calendarContainer: {
    marginBottom: 16,
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  monthYearText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
  },
  weekDaysHeader: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  weekDayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    paddingVertical: 8,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calendarDay: {
    width: '14.28%',
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  calendarDayText: {
    fontSize: 16,
    color: '#374151',
  },
  todayDay: {
    backgroundColor: '#fef3c7',
    borderRadius: 20,
  },
  todayDayText: {
    color: '#d97706',
    fontWeight: '600',
  },
  selectedDay: {
    backgroundColor: '#dc2626',
    borderRadius: 20,
  },
  selectedDayText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  otherMonthDay: {
    opacity: 0.3,
  },
  otherMonthDayText: {
    color: '#9ca3af',
  },
  datePickerButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  datePickerButtonInModal: {
    flex: 1,
  },
});