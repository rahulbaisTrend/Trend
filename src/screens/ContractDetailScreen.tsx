import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Linking,
  Image,
} from 'react-native';
import { RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config/api';
import * as ImagePicker from 'expo-image-picker';

type ContractDetailRouteParams = {
  contractId: number;
};

type ContractDetailRouteProp = RouteProp<{ ContractDetail: ContractDetailRouteParams }, 'ContractDetail'>;
type ContractDetailNavigationProp = StackNavigationProp<any, 'ContractDetail'>;

interface Props {
  route: ContractDetailRouteProp;
  navigation: ContractDetailNavigationProp;
}

interface ContractDetails {
  id: number;
  rfpId: number;
  rfpTitle: string;
  creatorId: number;
  creatorName: string;
  businessId: number;
  businessName: string;
  proposedBudget: number;
  finalBudget: number;
  originalProposal: string;
  proposal: string;
  additionalTerms: string;
  status: 'draft' | 'sent' | 'accepted' | 'completed' | 'withdrawn';
  deliveryTime: string;
  advanceDeposited: boolean;
  createdAt: string;
  acceptedAt?: string;
  completedAt?: string;
}

interface ContractDeliverable {
  id: number;
  contractId: number;
  creatorId: number;
  type: string;
  videoLinks?: string[];
  photoUrls?: string[];
  message?: string;
  status: 'pending' | 'approved' | 'rejected';
  businessFeedback?: string;
  createdAt: string;
}

interface UserProfile {
  id: string;
  email: string;
  userType: 'creator' | 'business';
}

const ContractDetailScreen: React.FC<Props> = ({ route, navigation }) => {
  const { contractId } = route.params;
  const { user } = useAuth();
  const [contract, setContract] = useState<ContractDetails | null>(null);
  const [deliverables, setDeliverables] = useState<ContractDeliverable[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'approval' | 'final'>('details');

  // Deliverable form states
  const [deliverableVideoLinks, setDeliverableVideoLinks] = useState<string[]>(['']);
  const [deliverablePhotoUrls, setDeliverablePhotoUrls] = useState<string[]>([]);
  const [deliverableMessage, setDeliverableMessage] = useState('');

  // Business feedback state
  const [businessFeedback, setBusinessFeedback] = useState('');

  // Payment request tracking states
  const [advanceRequestSent, setAdvanceRequestSent] = useState(false);
  const [finalRequestSent, setFinalRequestSent] = useState(false);

  useEffect(() => {
    fetchContract();
    fetchUserProfile();
    fetchDeliverables();
  }, [contractId]);

  const fetchUserProfile = async () => {
    try {
      if (!user) return;
      
      const token = await user.getIdToken();
      const response = await fetch(`${API_BASE_URL}/api/auth/user`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      
      if (response.ok) {
        const userData = await response.json();
        setUserProfile(userData);
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
    }
  };

  const fetchContract = async () => {
    try {
      if (!user) return;
      
      setLoading(true);
      const token = await user.getIdToken();
      const response = await fetch(`${API_BASE_URL}/api/contracts/${contractId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const contractData = await response.json();
        setContract(contractData);
      } else {
        Alert.alert('Error', 'Failed to load contract details');
        navigation.goBack();
      }
    } catch (error) {
      console.error('Error fetching contract:', error);
      Alert.alert('Error', 'Failed to load contract details');
    } finally {
      setLoading(false);
    }
  };

  const fetchDeliverables = async () => {
    try {
      console.log('🔄 Starting fetchDeliverables for contract:', contractId);
      if (!user) {
        console.log('❌ No user available for deliverables fetch');
        return;
      }
      
      const token = await user.getIdToken();
      console.log('🔑 Got token for deliverables, length:', token.length);
      
      const url = `${API_BASE_URL}/api/contracts/${contractId}/deliverables`;
      console.log('🌐 Making deliverables request to:', url);
      
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      console.log('📦 Deliverables response status:', response.status);
      console.log('📦 Deliverables response ok:', response.ok);

      if (response.ok) {
        const deliverablesData = await response.json();
        console.log('✅ Deliverables data received:', JSON.stringify(deliverablesData, null, 2));
        console.log('✅ Deliverables count:', deliverablesData.length);
        setDeliverables(deliverablesData);
      } else {
        const errorText = await response.text();
        console.log('❌ Deliverables error response:', errorText);
      }
    } catch (error: any) {
      console.error('❌ Error in fetchDeliverables:', error);
      console.error('❌ Error message:', error.message);
    }
  };

  // Photo Upload Functions
  const takePhotoFromCamera = async () => {
    try {
      const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
      
      if (permissionResult.granted === false) {
        Alert.alert('Permission Required', 'Permission to access camera is required!');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 1,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        setDeliverablePhotoUrls(prev => [...prev, result.assets[0].uri]);
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  const choosePhotoFromLibrary = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (permissionResult.granted === false) {
        Alert.alert('Permission Required', 'Permission to access photo library is required!');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 1,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        setDeliverablePhotoUrls(prev => [...prev, result.assets[0].uri]);
      }
    } catch (error) {
      console.error('Error choosing photo:', error);
      Alert.alert('Error', 'Failed to choose photo');
    }
  };

  const addPhotoUrl = () => {
    Alert.prompt(
      'Add Photo URL',
      'Enter the URL of your photo:',
      (url) => {
        if (url && url.trim()) {
          setDeliverablePhotoUrls(prev => [...prev, url.trim()]);
        }
      },
      'plain-text'
    );
  };

  const removePhotoUrl = (index: number) => {
    setDeliverablePhotoUrls(prev => prev.filter((_, i) => i !== index));
  };

  // Video Link Functions
  const addVideoLink = () => {
    setDeliverableVideoLinks(prev => [...prev, '']);
  };

  const updateVideoLink = (index: number, value: string) => {
    setDeliverableVideoLinks(prev => {
      const newLinks = [...prev];
      newLinks[index] = value;
      return newLinks;
    });
  };

  const removeVideoLink = (index: number) => {
    setDeliverableVideoLinks(prev => prev.filter((_, i) => i !== index));
  };

  const handleAcceptContract = async () => {
    try {
      if (!user || !contract) return;
      
      setProcessing(true);
      const token = await user.getIdToken();
      const response = await fetch(`${API_BASE_URL}/api/contracts/${contract.id}/accept`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        Alert.alert('Success', 'Contract accepted successfully');
        fetchContract(); // Refresh contract details
      } else {
        let errorMessage = 'Failed to accept contract';
        try {
          const errorData = await response.json();
          // Check for the specific user-friendly message
          if (errorData.userFriendlyMessage) {
            errorMessage = errorData.userFriendlyMessage;
          } else if (errorData.message) {
            errorMessage = errorData.message;
          }
        } catch (parseError) {
          // If JSON parsing fails, use default message
          errorMessage = 'Failed to accept contract';
        }
        Alert.alert('Error', errorMessage);
      }
    } catch (error) {
      console.error('Error accepting contract:', error);
      Alert.alert('Error', 'Failed to accept contract');
    } finally {
      setProcessing(false);
    }
  };

  const handleRejectContract = async () => {
    try {
      if (!user || !contract) return;
      
      setProcessing(true);
      const token = await user.getIdToken();
      const response = await fetch(`${API_BASE_URL}/api/contracts/${contract.id}/reject`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        Alert.alert('Success', 'Contract rejected');
        navigation.goBack();
      } else {
        const errorData = await response.json();
        Alert.alert('Error', errorData.message || 'Failed to reject contract');
      }
    } catch (error) {
      console.error('Error rejecting contract:', error);
      Alert.alert('Error', 'Failed to reject contract');
    } finally {
      setProcessing(false);
    }
  };

  const handleDepositAdvancePayment = async () => {
    try {
      if (!user || !contract) return;
      
      setProcessing(true);
      const token = await user.getIdToken();
      const response = await fetch(`${API_BASE_URL}/api/contracts/${contract.id}/deposit-advance`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        Alert.alert('Success', 'Advance payment deposited successfully');
        fetchContract();
      } else {
        const errorData = await response.json();
        Alert.alert('Error', errorData.message || 'Failed to deposit advance payment');
      }
    } catch (error) {
      console.error('Error depositing advance payment:', error);
      Alert.alert('Error', 'Failed to deposit advance payment');
    } finally {
      setProcessing(false);
    }
  };

  const handleRequestPayment = async (type: 'advance' | 'final') => {
    try {
      if (!user || !contract) return;
      
      setProcessing(true);
      const token = await user.getIdToken();
      const response = await fetch(`${API_BASE_URL}/api/contracts/${contract.id}/request-payment`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          paymentType: type,
          amount: type === 'advance' 
            ? Math.ceil((contract.finalBudget || contract.proposedBudget) * 0.5)
            : Math.ceil((contract.finalBudget || contract.proposedBudget) * 0.5)
        }),
      });

      if (response.ok) {
        Alert.alert('Success', `${type === 'advance' ? 'Advance' : 'Final'} payment request sent`);
        // Update button state to show request sent
        if (type === 'advance') {
          setAdvanceRequestSent(true);
        } else {
          setFinalRequestSent(true);
        }
      } else {
        const errorData = await response.json();
        Alert.alert('Error', errorData.message || 'Failed to send payment request');
      }
    } catch (error) {
      console.error('Error requesting payment:', error);
      Alert.alert('Error', 'Failed to send payment request');
    } finally {
      setProcessing(false);
    }
  };

  const handleFinalPayment = async () => {
    try {
      if (!user || !contract) return;
      
      setProcessing(true);
      const token = await user.getIdToken();
      const finalAmount = Math.round((contract.finalBudget || 0) / 2);
      const response = await fetch(`${API_BASE_URL}/api/final-payment`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contractId: contract.id,
          amount: finalAmount
        }),
      });

      if (response.ok) {
        Alert.alert('Success', 'Final payment completed successfully');
        fetchContract();
      } else {
        const errorData = await response.json();
        Alert.alert('Error', errorData.message || 'Failed to complete final payment');
      }
    } catch (error) {
      console.error('Error completing final payment:', error);
      Alert.alert('Error', 'Failed to complete final payment');
    } finally {
      setProcessing(false);
    }
  };

  const updateDeliverableStatus = async (deliverableId: number, status: 'approved' | 'rejected', feedback: string) => {
    try {
      if (!user) return;
      
      setProcessing(true);
      const token = await user.getIdToken();
      const response = await fetch(`${API_BASE_URL}/api/deliverables/${deliverableId}/status`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status, businessFeedback: feedback }),
      });

      if (response.ok) {
        Alert.alert('Success', `Deliverable ${status} successfully`);
        fetchDeliverables(); // Refresh deliverables
        setBusinessFeedback('');
      } else {
        const errorData = await response.json();
        Alert.alert('Error', errorData.message || `Failed to ${status} deliverable`);
      }
    } catch (error) {
      console.error('Error updating deliverable status:', error);
      Alert.alert('Error', `Failed to ${status} deliverable`);
    } finally {
      setProcessing(false);
    }
  };

  const handleSubmitDeliverable = async () => {
    try {
      if (!user || !contract) return;
      
      if (!deliverableMessage.trim()) {
        Alert.alert('Error', 'Please provide a message describing your deliverable');
        return;
      }
      
      setProcessing(true);
      const token = await user.getIdToken();
      
      // Process video links and photo URLs from arrays
      const videoLinks = deliverableVideoLinks.filter(link => link.trim().length > 0);
      const photoUrls = deliverablePhotoUrls.filter(url => url.trim().length > 0);

      const response = await fetch(`${API_BASE_URL}/api/contracts/${contract.id}/deliverables`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'Content Deliverable',
          videoLinks: videoLinks.length > 0 ? videoLinks : null,
          photoUrls: photoUrls.length > 0 ? photoUrls : null,
          message: deliverableMessage.trim(),
        }),
      });

      if (response.ok) {
        Alert.alert('Success', 'Deliverable submitted for approval');
        // Clear form
        setDeliverableVideoLinks(['']);
        setDeliverablePhotoUrls([]);
        setDeliverableMessage('');
        // Refresh deliverables
        fetchDeliverables();
      } else {
        const errorData = await response.json();
        Alert.alert('Error', errorData.message || 'Failed to submit deliverable');
      }
    } catch (error) {
      console.error('Error submitting deliverable:', error);
      Alert.alert('Error', 'Failed to submit deliverable');
    } finally {
      setProcessing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'draft':
        return { text: 'Draft', bg: '#fef3c7', color: '#d97706' };
      case 'sent':
        return { text: 'Waiting to accept', bg: '#dbeafe', color: '#2563eb' };
      case 'accepted':
        return { text: 'Accepted', bg: '#d1fae5', color: '#059669' };
      case 'completed':
        return { text: 'Completed', bg: '#d1fae5', color: '#059669' };
      case 'withdrawn':
        return { text: 'Withdrawn', bg: '#fee2e2', color: '#dc2626' };
      default:
        return { text: status, bg: '#f3f4f6', color: '#6b7280' };
    }
  };

  const getDeliverableStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return { backgroundColor: '#fef3c7', color: '#d97706' };
      case 'approved':
        return { backgroundColor: '#d1fae5', color: '#059669' };
      case 'rejected':
        return { backgroundColor: '#fee2e2', color: '#dc2626' };
      default:
        return { backgroundColor: '#f3f4f6', color: '#6b7280' };
    }
  };

  const renderTabButton = (tabId: 'details' | 'approval' | 'final', title: string, icon: string, showNotification = false) => (
    <TouchableOpacity
      key={tabId}
      style={[styles.tabButton, activeTab === tabId && styles.activeTabButton]}
      onPress={() => setActiveTab(tabId)}
    >
      <View style={styles.tabButtonContent}>
        <View style={styles.tabIconContainer}>
          <Ionicons 
            name={icon as any} 
            size={20} 
            color={activeTab === tabId ? '#dc2626' : '#6b7280'} 
          />
          {showNotification && (
            <View style={styles.notificationDot}>
              <View style={styles.pulsingCircle} />
            </View>
          )}
        </View>
        <Text style={[styles.tabButtonText, activeTab === tabId && styles.activeTabButtonText]}>
          {title}
        </Text>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#dc2626" />
        <Text style={styles.loadingText}>Loading contract details...</Text>
      </View>
    );
  }

  if (!contract) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Contract not found</Text>
      </View>
    );
  }

  const statusBadge = getStatusBadge(contract.status);

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#374151" />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Contract Details</Text>
          <View style={[styles.statusBadge, { backgroundColor: statusBadge.bg }]}>
            <Text style={[styles.statusText, { color: statusBadge.color }]}>
              {statusBadge.text}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.campaignHeader}>
        <Text style={styles.campaignTitle}>{contract.rfpTitle}</Text>
      </View>

      <View style={styles.tabContainer}>
        {renderTabButton('details', 'Details', 'document-text-outline')}
        {renderTabButton(
          'approval', 
          'Approval', 
          'checkmark-circle-outline', 
          deliverables.some(d => d.status === 'pending')
        )}
        {renderTabButton(
          'final', 
          'Final Step', 
          contract.status === 'completed' ? 'checkmark-circle' : 'flag-outline',
          contract.status === 'completed'
        )}
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {activeTab === 'details' && (
          <View style={styles.tabContent}>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Contract Information</Text>
              <View style={styles.infoCard}>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Contract ID:</Text>
                  <Text style={styles.infoValue}>#{contract.id}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Business:</Text>
                  <Text style={styles.infoValue}>{contract.businessName}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Creator:</Text>
                  <Text style={styles.infoValue}>{contract.creatorName}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Delivery Time:</Text>
                  <Text style={styles.infoValue}>{contract.deliveryTime}</Text>
                </View>
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Budget Details</Text>
              <View style={styles.budgetCard}>
                <View style={styles.budgetRow}>
                  <Text style={styles.budgetLabel}>Creator's Proposed Budget:</Text>
                  <Text style={styles.budgetValue}>₹{contract.proposedBudget}</Text>
                </View>
                <View style={styles.budgetRow}>
                  <Text style={styles.budgetLabel}>Business Final Budget:</Text>
                  <Text style={[styles.budgetValue, styles.finalBudget]}>₹{contract.finalBudget}</Text>
                </View>
                
                {contract.finalBudget !== contract.proposedBudget && (
                  <View style={[styles.budgetDifference, { 
                    backgroundColor: contract.finalBudget > contract.proposedBudget ? '#d1fae5' : '#fee2e2' 
                  }]}>
                    <Text style={[styles.budgetDifferenceText, { 
                      color: contract.finalBudget > contract.proposedBudget ? '#059669' : '#dc2626' 
                    }]}>
                      {contract.finalBudget > contract.proposedBudget ? '+' : ''}
                      ₹{contract.finalBudget - contract.proposedBudget} from original proposal
                    </Text>
                  </View>
                )}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Creator's Original Proposal</Text>
              <View style={[styles.infoCard, { backgroundColor: '#f0fdf4' }]}>
                <Text style={[styles.proposalText, { color: '#059669' }]}>{contract.originalProposal || contract.proposal}</Text>
              </View>
            </View>

            {contract.additionalTerms && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Business Counter-Proposal Terms</Text>
                <View style={[styles.infoCard, { backgroundColor: '#eff6ff' }]}>
                  <Text style={[styles.proposalText, { color: '#2563eb' }]}>{contract.additionalTerms}</Text>
                </View>
              </View>
            )}

            {userProfile?.userType === 'creator' && contract.status === 'sent' && (
              <View style={styles.actionSection}>
                <TouchableOpacity 
                  onPress={handleAcceptContract} 
                  style={[styles.actionButton, { backgroundColor: '#059669' }]}
                  disabled={processing}
                >
                  {processing ? (
                    <>
                      <ActivityIndicator size="small" color="#fff" />
                      <Text style={[styles.actionButtonText, { marginLeft: 8 }]}>Processing...</Text>
                    </>
                  ) : (
                    <>
                      <Ionicons name="checkmark-circle-outline" size={16} color="#fff" />
                      <Text style={styles.actionButtonText}>Accept Contract</Text>
                    </>
                  )}
                </TouchableOpacity>
                
                <TouchableOpacity 
                  onPress={handleRejectContract} 
                  style={[styles.actionButton, { backgroundColor: '#dc2626', marginTop: 12 }]}
                  disabled={processing}
                >
                  <Ionicons name="close-circle-outline" size={16} color="#fff" />
                  <Text style={styles.actionButtonText}>Reject Contract</Text>
                </TouchableOpacity>
              </View>
            )}

            {userProfile?.userType === 'business' && contract.status === 'accepted' && !contract.advanceDeposited && (
              <View style={styles.actionSection}>
                <TouchableOpacity 
                  onPress={handleDepositAdvancePayment} 
                  style={[styles.actionButton, { backgroundColor: '#2563eb' }]}
                  disabled={processing}
                >
                  {processing ? (
                    <>
                      <ActivityIndicator size="small" color="#fff" />
                      <Text style={[styles.actionButtonText, { marginLeft: 8 }]}>Processing...</Text>
                    </>
                  ) : (
                    <>
                      <Ionicons name="card-outline" size={16} color="#fff" />
                      <Text style={styles.actionButtonText}>Deposit Advance Payment (50%)</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            )}

            {userProfile?.userType === 'creator' && contract.status === 'accepted' && !contract.advanceDeposited && (
              <View style={styles.actionSection}>
                <TouchableOpacity 
                  onPress={() => handleRequestPayment('advance')} 
                  style={[styles.actionButton, { backgroundColor: advanceRequestSent ? '#16a34a' : '#f59e0b' }]}
                  disabled={processing || advanceRequestSent}
                >
                  <Ionicons name={advanceRequestSent ? "checkmark-circle-outline" : "card-outline"} size={16} color="#fff" />
                  <Text style={styles.actionButtonText}>
                    {advanceRequestSent ? 'Advance Request Sent' : 'Request Advance Payment'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {activeTab === 'approval' && (
          <View style={styles.tabContent}>
            {console.log('📋 [APPROVAL TAB] User type:', userProfile?.userType)}
            {console.log('📋 [APPROVAL TAB] Contract advance deposited:', contract?.advanceDeposited)}
            {console.log('📋 [APPROVAL TAB] Contract status:', contract?.status)}
            {/* Submit Deliverable Section - Only for Creators who accepted contracts */}
            {userProfile?.userType === 'creator' && contract.advanceDeposited && (
              <View style={styles.section}>
                {/* Show approved deliverables if any exist */}
                {deliverables.some(d => d.status === 'approved') && (
                  <View style={{ marginBottom: 20 }}>
                    <Text style={styles.sectionTitle}>Deliverable Approved ✅</Text>
                    <View style={[styles.infoCard, { backgroundColor: '#d1fae5' }]}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                        <Ionicons name="checkmark-circle" size={20} color="#059669" />
                        <Text style={[styles.submitDescription, { color: '#059669', marginLeft: 8, fontWeight: '600' }]}>
                          Approved by Business
                        </Text>
                      </View>
                      <Text style={[styles.submitDescription, { color: '#059669' }]}>
                        Your deliverable has been approved! You can proceed to the Final Step tab to request final payment.
                      </Text>
                      
                      {/* Show approved deliverable details */}
                      {deliverables.filter(d => d.status === 'approved').map((deliverable) => (
                        <View key={deliverable.id} style={[styles.approvedDeliverableCard, { marginTop: 16 }]}>
                          <Text style={styles.approvedDeliverableTitle}>Approved Deliverable</Text>
                          
                          {deliverable.message && (
                            <View style={styles.approvedMessageSection}>
                              <Text style={styles.approvedMessageLabel}>Your Message:</Text>
                              <Text style={styles.approvedMessageText}>{deliverable.message}</Text>
                            </View>
                          )}
                          
                          {deliverable.videoLinks && deliverable.videoLinks.length > 0 && (
                            <View style={styles.approvedLinksSection}>
                              <Text style={styles.approvedLinksTitle}>Video Links:</Text>
                              {deliverable.videoLinks.map((link, index) => {
                                const cleanLink = typeof link === 'string' ? link.trim() : String(link);
                                if (!cleanLink || cleanLink === '#' || cleanLink.includes(',')) return null;
                                
                                return (
                                  <TouchableOpacity 
                                    key={index} 
                                    onPress={() => {
                                      if (cleanLink.startsWith('http://') || cleanLink.startsWith('https://')) {
                                        Linking.openURL(cleanLink);
                                      }
                                    }}
                                    style={styles.approvedLinkContainer}
                                  >
                                    <Ionicons name="play-circle" size={16} color="#059669" />
                                    <Text style={styles.approvedLinkText} numberOfLines={1}>
                                      {cleanLink.length > 40 ? `${cleanLink.substring(0, 40)}...` : cleanLink}
                                    </Text>
                                    <Ionicons name="open-outline" size={14} color="#059669" />
                                  </TouchableOpacity>
                                );
                              }).filter(Boolean)}
                            </View>
                          )}
                          
                          {deliverable.businessFeedback && (
                            <View style={styles.approvedFeedbackSection}>
                              <Text style={styles.approvedFeedbackLabel}>Business Remarks:</Text>
                              <Text style={styles.approvedFeedbackText}>{deliverable.businessFeedback}</Text>
                            </View>
                          )}
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                {/* Show rejected deliverables history if any exist (always visible regardless of other status) */}
                {deliverables.some(d => d.status === 'rejected') && (
                  <View style={styles.approvalHistorySection}>
                    <Text style={styles.approvalHistoryTitle}>Previous Submission History</Text>
                    {deliverables.filter(d => d.status === 'rejected').map((deliverable) => (
                      <View key={deliverable.id} style={[styles.rejectedDeliverableCard, { marginTop: 12 }]}>
                        <View style={styles.rejectedHeader}>
                          <Text style={styles.rejectedTitle}>Previous Submission</Text>
                          <View style={[styles.statusBadge, { backgroundColor: '#fee2e2' }]}>
                            <Text style={[styles.statusText, { color: '#dc2626' }]}>
                              Changes Requested
                            </Text>
                          </View>
                        </View>
                        
                        {deliverable.message && (
                          <View style={styles.rejectedMessageSection}>
                            <Text style={styles.rejectedMessageLabel}>Your Previous Message:</Text>
                            <Text style={styles.rejectedMessageText}>{deliverable.message}</Text>
                          </View>
                        )}
                        
                        {deliverable.videoLinks && deliverable.videoLinks.length > 0 && (
                          <View style={styles.rejectedLinksSection}>
                            <Text style={styles.rejectedLinksTitle}>Previous Video Links:</Text>
                            {deliverable.videoLinks.map((link, index) => {
                              const cleanLink = typeof link === 'string' ? link.trim() : String(link);
                              if (!cleanLink || cleanLink === '#' || cleanLink.includes(',')) return null;
                              
                              return (
                                <TouchableOpacity 
                                  key={index} 
                                  onPress={() => {
                                    if (cleanLink.startsWith('http://') || cleanLink.startsWith('https://')) {
                                      Linking.openURL(cleanLink);
                                    }
                                  }}
                                  style={styles.rejectedLinkContainer}
                                >
                                  <Ionicons name="play-circle" size={16} color="#dc2626" />
                                  <Text style={styles.rejectedLinkText} numberOfLines={1}>
                                    {cleanLink.length > 40 ? `${cleanLink.substring(0, 40)}...` : cleanLink}
                                  </Text>
                                  <Ionicons name="open-outline" size={14} color="#dc2626" />
                                </TouchableOpacity>
                              );
                            }).filter(Boolean)}
                          </View>
                        )}
                        
                        {deliverable.businessFeedback && (
                          <View style={styles.rejectedFeedbackSection}>
                            <Text style={styles.rejectedFeedbackLabel}>Business Feedback:</Text>
                            <Text style={styles.rejectedFeedbackText}>{deliverable.businessFeedback}</Text>
                          </View>
                        )}
                      </View>
                    ))}
                  </View>
                )}

                {/* Show current status section */}
                {deliverables.some(d => d.status === 'pending') ? (
                  <View>
                    <Text style={styles.sectionTitle}>Deliverable Submitted</Text>
                    <View style={[styles.infoCard, { backgroundColor: '#f0f9ff' }]}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                        <Ionicons name="time-outline" size={20} color="#0369a1" />
                        <Text style={[styles.submitDescription, { color: '#0369a1', marginLeft: 8 }]}>
                          Under Review
                        </Text>
                      </View>
                      <Text style={[styles.submitDescription, { color: '#0369a1' }]}>
                        Your deliverable has been submitted and is currently under business review. You'll be notified once it's approved or if any changes are needed.
                      </Text>
                    </View>
                  </View>
                ) : deliverables.some(d => d.status === 'approved') ? (
                  <View>
                    <Text style={styles.sectionTitle}>Deliverable Approved</Text>
                    <View style={[styles.infoCard, { backgroundColor: '#f0fdf4' }]}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                        <Ionicons name="checkmark-circle" size={20} color="#059669" />
                        <Text style={[styles.submitDescription, { color: '#059669', marginLeft: 8 }]}>
                          Approved ✅
                        </Text>
                      </View>
                      <Text style={[styles.submitDescription, { color: '#059669' }]}>
                        Your deliverable has been approved! You can proceed to the Final Step tab to request final payment.
                      </Text>
                    </View>
                  </View>
                ) : (
                  <View>
                    <Text style={styles.sectionTitle}>Submit Deliverable for Approval</Text>
                    <View style={styles.infoCard}>
                      <Text style={styles.submitDescription}>
                        Submit your work for business review and approval
                      </Text>
                      
                      <View style={styles.submitForm}>
                        <View style={styles.multiInputSection}>
                          <View style={styles.sectionHeader}>
                            <Text style={styles.inputLabel}>Video Links (if applicable)</Text>
                            <TouchableOpacity onPress={addVideoLink} style={styles.addButton}>
                              <Ionicons name="add-circle-outline" size={20} color="#dc2626" />
                              <Text style={styles.addButtonText}>Add Video</Text>
                            </TouchableOpacity>
                          </View>
                          {deliverableVideoLinks.map((link, index) => (
                            <View key={index} style={styles.inputRow}>
                              <TextInput
                                style={[styles.input, { flex: 1 }]}
                                placeholder={`Video link ${index + 1}`}
                                value={link}
                                onChangeText={(text) => updateVideoLink(index, text)}
                                multiline={false}
                              />
                              {deliverableVideoLinks.length > 1 && (
                                <TouchableOpacity onPress={() => removeVideoLink(index)} style={styles.removeButton}>
                                  <Ionicons name="close-circle" size={20} color="#dc2626" />
                                </TouchableOpacity>
                              )}
                            </View>
                          ))}
                        </View>

                        <View style={styles.multiInputSection}>
                          <View style={styles.sectionHeader}>
                            <Text style={styles.inputLabel}>Photo Upload</Text>
                          </View>
                          <View style={styles.photoUploadContainer}>
                            <TouchableOpacity onPress={takePhotoFromCamera} style={styles.photoUploadButton}>
                              <Ionicons name="camera-outline" size={24} color="#dc2626" />
                              <Text style={styles.photoUploadText}>Camera</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={choosePhotoFromLibrary} style={styles.photoUploadButton}>
                              <Ionicons name="image-outline" size={24} color="#dc2626" />
                              <Text style={styles.photoUploadText}>Gallery</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={addPhotoUrl} style={styles.photoUploadButton}>
                              <Ionicons name="link-outline" size={24} color="#dc2626" />
                              <Text style={styles.photoUploadText}>URL</Text>
                            </TouchableOpacity>
                          </View>
                          
                          {deliverablePhotoUrls.length > 0 && (
                            <View style={styles.photoPreviewContainer}>
                              {deliverablePhotoUrls.map((photoUrl, index) => (
                                <View key={index} style={styles.photoPreviewItem}>
                                  <Text style={styles.photoUrlText} numberOfLines={1}>
                                    {photoUrl.length > 30 ? `${photoUrl.substring(0, 30)}...` : photoUrl}
                                  </Text>
                                  <TouchableOpacity onPress={() => removePhotoUrl(index)} style={styles.removePhotoButton}>
                                    <Ionicons name="close-circle" size={16} color="#dc2626" />
                                  </TouchableOpacity>
                                </View>
                              ))}
                            </View>
                          )}
                        </View>

                        <View style={styles.inputSection}>
                          <Text style={styles.inputLabel}>Deliverable Message</Text>
                          <TextInput
                            style={[styles.input, styles.textArea]}
                            placeholder="Describe your deliverable and any important details..."
                            value={deliverableMessage}
                            onChangeText={setDeliverableMessage}
                            multiline={true}
                            numberOfLines={4}
                          />
                        </View>

                        <TouchableOpacity 
                          onPress={handleSubmitDeliverable} 
                          style={[styles.actionButton, { backgroundColor: '#dc2626' }]}
                          disabled={processing}
                        >
                          {processing ? (
                            <>
                              <ActivityIndicator size="small" color="#fff" />
                              <Text style={[styles.actionButtonText, { color: '#fff', marginLeft: 8 }]}>Submitting...</Text>
                            </>
                          ) : (
                            <>
                              <Ionicons name="cloud-upload-outline" size={16} color="#fff" />
                              <Text style={[styles.actionButtonText, { color: '#fff' }]}>Submit for Approval</Text>
                            </>
                          )}
                        </TouchableOpacity>
                      </View>
                    </View>


                  </View>
                )}
              </View>
            )}

            {/* Deliverables Review Section - Only for Business Users */}
            {userProfile?.userType === 'business' && contract.advanceDeposited && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Review Deliverables</Text>
                {console.log('📋 [APPROVAL TAB] Business user section rendering')}
                {console.log('📋 [APPROVAL TAB] Deliverables count:', deliverables.length)}
                {console.log('📋 [APPROVAL TAB] Deliverables data:', JSON.stringify(deliverables, null, 2))}
                {deliverables.length === 0 ? (
                  <View style={styles.infoCard}>
                    <Text style={styles.emptyText}>No deliverables submitted yet</Text>
                  </View>
                ) : (
                  deliverables.map((deliverable) => (
                    <View key={deliverable.id} style={styles.deliverableCard}>
                      <View style={styles.deliverableHeader}>
                        <Text style={styles.deliverableType}>{deliverable.type}</Text>
                        <View style={[styles.statusBadge, getDeliverableStatusBadge(deliverable.status)]}>
                          <Text style={[styles.statusText, { color: getDeliverableStatusBadge(deliverable.status).color }]}>
                            {deliverable.status}
                          </Text>
                        </View>
                      </View>
                      
                      {deliverable.message && (
                        <View style={styles.deliverableMessage}>
                          <Text style={styles.messageText}>{deliverable.message}</Text>
                        </View>
                      )}
                      
                      {deliverable.videoLinks && deliverable.videoLinks.length > 0 && (
                        <View style={styles.linksSection}>
                          <Text style={styles.linksTitle}>Videos ({deliverable.videoLinks.length}):</Text>
                          {deliverable.videoLinks.map((link, index) => {
                            // Clean and validate the URL before displaying
                            const cleanLink = typeof link === 'string' ? link.trim() : String(link);
                            
                            // Skip empty or invalid links
                            if (!cleanLink || cleanLink === '#' || cleanLink.includes(',')) {
                              console.warn('Skipping invalid video link:', cleanLink);
                              return null;
                            }
                            
                            const handleLinkPress = () => {
                              try {
                                // Validate URL format before opening
                                if (cleanLink.startsWith('http://') || cleanLink.startsWith('https://')) {
                                  Linking.openURL(cleanLink);
                                } else {
                                  Alert.alert('Invalid Link', 'This link cannot be opened');
                                }
                              } catch (error) {
                                console.error('Error opening link:', error);
                                Alert.alert('Error', 'Unable to open this link');
                              }
                            };
                            
                            return (
                              <TouchableOpacity 
                                key={index} 
                                onPress={handleLinkPress}
                                style={styles.linkContainer}
                              >
                                <Ionicons name="play-circle" size={16} color="#dc2626" />
                                <Text style={styles.linkText} numberOfLines={1}>
                                  {cleanLink.length > 50 ? `${cleanLink.substring(0, 50)}...` : cleanLink}
                                </Text>
                                <Ionicons name="open-outline" size={14} color="#6b7280" />
                              </TouchableOpacity>
                            );
                          }).filter(Boolean)}
                        </View>
                      )}
                      
                      {deliverable.photoUrls && deliverable.photoUrls.length > 0 && (
                        <View style={styles.linksSection}>
                          <Text style={styles.linksTitle}>Photos ({deliverable.photoUrls?.length || 0}):</Text>
                          <View style={styles.imageGrid}>
                            {deliverable.photoUrls.slice(0, 4).map((imageUrl, index) => {
                              // Clean and validate the image URL
                              const cleanImageUrl = typeof imageUrl === 'string' ? imageUrl.trim() : String(imageUrl);
                              
                              // Skip invalid URLs
                              if (!cleanImageUrl || cleanImageUrl === '#' || cleanImageUrl.includes(',')) {
                                console.warn('Skipping invalid image URL:', cleanImageUrl);
                                return null;
                              }
                              
                              const handleImagePress = () => {
                                try {
                                  if (cleanImageUrl.startsWith('http://') || cleanImageUrl.startsWith('https://')) {
                                    Linking.openURL(cleanImageUrl);
                                  } else {
                                    Alert.alert('Invalid Link', 'This image link cannot be opened');
                                  }
                                } catch (error) {
                                  console.error('Error opening image:', error);
                                  Alert.alert('Error', 'Unable to open this image');
                                }
                              };
                              
                              return (
                                <TouchableOpacity 
                                  key={index} 
                                  onPress={handleImagePress}
                                  style={styles.imageContainer}
                                >
                                  <Image source={{ uri: cleanImageUrl }} style={styles.deliverableImage} />
                                </TouchableOpacity>
                              );
                            }).filter(Boolean)}
                            {deliverable.photoUrls && deliverable.photoUrls.length > 4 && (
                              <View style={styles.moreImagesOverlay}>
                                <Text style={styles.moreImagesText}>+{deliverable.photoUrls.length - 4}</Text>
                              </View>
                            )}
                          </View>
                        </View>
                      )}

                      {deliverable.status === 'pending' && (
                        <View style={styles.reviewSection}>
                          <Text style={styles.feedbackLabel}>Business Feedback (Optional):</Text>
                          <TextInput
                            style={[styles.input, styles.feedbackInput]}
                            placeholder="Provide feedback for the creator..."
                            value={businessFeedback}
                            onChangeText={setBusinessFeedback}
                            multiline={true}
                            numberOfLines={3}
                          />
                          
                          <View style={styles.reviewButtons}>
                            <TouchableOpacity 
                              onPress={() => updateDeliverableStatus(deliverable.id, 'approved', businessFeedback)}
                              style={[styles.reviewButton, { backgroundColor: '#059669' }]}
                              disabled={processing}
                            >
                              <Ionicons name="checkmark-outline" size={16} color="#fff" />
                              <Text style={styles.reviewButtonText}>Approve</Text>
                            </TouchableOpacity>
                            
                            <TouchableOpacity 
                              onPress={() => updateDeliverableStatus(deliverable.id, 'rejected', businessFeedback)}
                              style={[styles.reviewButton, { backgroundColor: '#dc2626' }]}
                              disabled={processing}
                            >
                              <Ionicons name="close-outline" size={16} color="#fff" />
                              <Text style={styles.reviewButtonText}>Request Changes</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      )}

                      {deliverable.businessFeedback && (
                        <View style={styles.feedbackSection}>
                          <Text style={styles.feedbackLabel}>Business Feedback:</Text>
                          <Text style={styles.feedbackText}>{deliverable.businessFeedback}</Text>
                        </View>
                      )}
                    </View>
                  ))
                )}
              </View>
            )}
          </View>
        )}

        {activeTab === 'final' && (
          <View style={styles.tabContent}>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Final Payment (50%)</Text>
              {contract.status !== 'completed' ? (
                <View style={styles.infoCard}>
                  <Text style={styles.paymentDescription}>
                    Release final payment to complete the collaboration
                  </Text>
                  
                  {userProfile?.userType === 'business' && deliverables.some(d => d.status === 'approved') && (
                    <TouchableOpacity 
                      onPress={handleFinalPayment} 
                      style={[styles.actionButton, { backgroundColor: '#059669' }]}
                      disabled={processing}
                    >
                      {processing ? (
                        <>
                          <ActivityIndicator size="small" color="#fff" />
                          <Text style={[styles.actionButtonText, { marginLeft: 8 }]}>Processing...</Text>
                        </>
                      ) : (
                        <>
                          <Ionicons name="card-outline" size={16} color="#fff" />
                          <Text style={styles.actionButtonText}>Complete Final Payment</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  )}

                  {userProfile?.userType === 'creator' && contract.status === 'accepted' && contract.advanceDeposited && (
                    <TouchableOpacity 
                      onPress={() => handleRequestPayment('final')} 
                      style={[styles.actionButton, { backgroundColor: finalRequestSent ? '#16a34a' : '#f59e0b' }]}
                      disabled={processing || finalRequestSent}
                    >
                      <Ionicons name={finalRequestSent ? "checkmark-circle-outline" : "card-outline"} size={16} color="#fff" />
                      <Text style={styles.actionButtonText}>
                        {finalRequestSent ? 'Final Request Sent' : 'Request Final Payment'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              ) : (
                <View style={[styles.infoCard, { backgroundColor: '#d1fae5' }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                    <Ionicons name="checkmark-circle" size={24} color="#059669" />
                    <Text style={[styles.completedTitle, { marginLeft: 8 }]}>Collab Completed</Text>
                  </View>
                  <Text style={styles.completedDescription}>
                    Collab Contract is now complete. Final payment has been processed successfully.
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    paddingTop: 50,
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  headerContent: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  campaignHeader: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  campaignTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  tabButton: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTabButton: {
    borderBottomColor: '#dc2626',
  },
  tabButtonContent: {
    alignItems: 'center',
  },
  tabIconContainer: {
    position: 'relative',
    alignItems: 'center',
  },
  notificationDot: {
    position: 'absolute',
    top: -4,
    right: -8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#059669',
  },
  pulsingCircle: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#059669',
  },
  tabButtonText: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
    textAlign: 'center',
  },
  activeTabButtonText: {
    color: '#dc2626',
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  tabContent: {
    padding: 16,
    paddingBottom: 100, // Add extra padding for mobile bottom navigation
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#6b7280',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 18,
    color: '#dc2626',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  infoLabel: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  budgetCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  budgetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  budgetLabel: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  budgetValue: {
    fontSize: 16,
    color: '#111827',
    fontWeight: '600',
  },
  finalBudget: {
    color: '#059669',
    fontSize: 18,
  },
  budgetDifference: {
    marginTop: 12,
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  budgetDifferenceText: {
    fontSize: 12,
    fontWeight: '600',
  },
  proposalText: {
    fontSize: 14,
    lineHeight: 20,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 16,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  actionSection: {
    marginTop: 24,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  submitDescription: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 16,
  },
  submitForm: {
    marginTop: 16,
  },
  multiInputSection: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#dc2626',
  },
  addButtonText: {
    fontSize: 12,
    color: '#dc2626',
    fontWeight: '600',
    marginLeft: 4,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: '#fff',
  },
  removeButton: {
    marginLeft: 8,
    padding: 4,
  },
  photoUploadContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  photoUploadButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: '#dc2626',
    borderRadius: 8,
    borderStyle: 'dashed',
    flex: 1,
    marginHorizontal: 4,
  },
  photoUploadText: {
    fontSize: 12,
    color: '#dc2626',
    fontWeight: '600',
    marginTop: 4,
  },
  photoPreviewContainer: {
    marginTop: 12,
  },
  photoPreviewItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#f3f4f6',
    borderRadius: 6,
    marginBottom: 8,
  },
  photoUrlText: {
    fontSize: 12,
    color: '#374151',
    flex: 1,
  },
  removePhotoButton: {
    marginLeft: 8,
  },
  inputSection: {
    marginBottom: 20,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  deliverableCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  deliverableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  deliverableType: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  deliverableMessage: {
    marginBottom: 12,
  },
  messageText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  linksSection: {
    marginBottom: 12,
  },
  linksTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  linkContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#f9fafb',
    borderRadius: 6,
    marginBottom: 4,
  },
  linkText: {
    fontSize: 12,
    color: '#2563eb',
    marginLeft: 8,
    flex: 1,
  },
  imageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  imageContainer: {
    width: 60,
    height: 60,
    marginRight: 8,
    marginBottom: 8,
    borderRadius: 6,
    overflow: 'hidden',
  },
  deliverableImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  moreImagesOverlay: {
    width: 60,
    height: 60,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 6,
  },
  moreImagesText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  reviewSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  feedbackLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  feedbackInput: {
    height: 80,
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  reviewButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  reviewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 6,
    flex: 0.48,
  },
  reviewButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  feedbackSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  feedbackText: {
    fontSize: 14,
    color: '#374151',
    fontStyle: 'italic',
  },
  emptyText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  paymentDescription: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 16,
    textAlign: 'center',
  },
  completedTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#059669',
  },
  completedDescription: {
    fontSize: 14,
    color: '#059669',
    lineHeight: 20,
  },
  // Approved deliverable styles
  approvedDeliverableCard: {
    backgroundColor: '#f9fdf9',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#d1fae5',
  },
  approvedDeliverableTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#059669',
    marginBottom: 8,
  },
  approvedMessageSection: {
    marginBottom: 8,
  },
  approvedMessageLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#065f46',
    marginBottom: 4,
  },
  approvedMessageText: {
    fontSize: 12,
    color: '#374151',
    lineHeight: 16,
  },
  approvedLinksSection: {
    marginBottom: 8,
  },
  approvedLinksTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#065f46',
    marginBottom: 4,
  },
  approvedLinkContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 8,
    backgroundColor: '#ecfdf5',
    borderRadius: 4,
    marginBottom: 2,
  },
  approvedLinkText: {
    fontSize: 11,
    color: '#059669',
    marginLeft: 6,
    flex: 1,
  },
  approvedFeedbackSection: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#d1fae5',
  },
  approvedFeedbackLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#065f46',
    marginBottom: 4,
  },
  approvedFeedbackText: {
    fontSize: 12,
    color: '#374151',
    fontStyle: 'italic',
    lineHeight: 16,
  },
  // Approval history styles
  approvalHistorySection: {
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  approvalHistoryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  // Rejected deliverable styles
  rejectedDeliverableCard: {
    backgroundColor: '#fef2f2',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#fee2e2',
  },
  rejectedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  rejectedTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#dc2626',
  },
  rejectedMessageSection: {
    marginBottom: 8,
  },
  rejectedMessageLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#991b1b',
    marginBottom: 4,
  },
  rejectedMessageText: {
    fontSize: 12,
    color: '#374151',
    lineHeight: 16,
  },
  rejectedLinksSection: {
    marginBottom: 8,
  },
  rejectedLinksTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#991b1b',
    marginBottom: 4,
  },
  rejectedLinkContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 8,
    backgroundColor: '#fef2f2',
    borderRadius: 4,
    marginBottom: 2,
  },
  rejectedLinkText: {
    fontSize: 11,
    color: '#dc2626',
    marginLeft: 6,
    flex: 1,
  },
  rejectedFeedbackSection: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#fee2e2',
  },
  rejectedFeedbackLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#991b1b',
    marginBottom: 4,
  },
  rejectedFeedbackText: {
    fontSize: 12,
    color: '#374151',
    fontStyle: 'italic',
    lineHeight: 16,
  },
});

export default ContractDetailScreen;