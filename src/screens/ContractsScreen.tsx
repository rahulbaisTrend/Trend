import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  RefreshControl,
  Alert,
  Modal,
  TextInput,
  SafeAreaView,
  StatusBar,
  Animated,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';

const API_BASE_URL = 'https://trendcollab.com';

interface Contract {
  id: number;
  status: string;
  proposedBudget: number;
  finalBudget: number;
  additionalTerms: string;
  rfpTitle: string;
  businessName: string;
  businessEmail: string;
  createdAt: string;
  advanceDeposited: boolean;
  finalPaymentDeposited: boolean;
}

// Skeleton Loading Component for Contracts Screen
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
        <SkeletonBox width={120} height={24} />
        <SkeletonBox width={80} height={16} />
      </View>

      {/* Stats Section Skeleton */}
      <View style={skeletonStyles.statsContainer}>
        <View style={skeletonStyles.statCard}>
          <SkeletonBox width={40} height={40} style={{ borderRadius: 20, marginBottom: 8 }} />
          <SkeletonBox width={60} height={24} style={{ marginBottom: 4 }} />
          <SkeletonBox width={80} height={14} />
        </View>
        <View style={skeletonStyles.statCard}>
          <SkeletonBox width={40} height={40} style={{ borderRadius: 20, marginBottom: 8 }} />
          <SkeletonBox width={50} height={24} style={{ marginBottom: 4 }} />
          <SkeletonBox width={70} height={14} />
        </View>
        <View style={skeletonStyles.statCard}>
          <SkeletonBox width={40} height={40} style={{ borderRadius: 20, marginBottom: 8 }} />
          <SkeletonBox width={60} height={24} style={{ marginBottom: 4 }} />
          <SkeletonBox width={90} height={14} />
        </View>
      </View>

      {/* Contract Cards Skeleton */}
      <View style={skeletonStyles.contractsContainer}>
        {[1, 2, 3, 4, 5].map((index) => (
          <View key={index} style={skeletonStyles.contractCard}>
            <View style={skeletonStyles.contractHeader}>
              <SkeletonBox width="75%" height={18} style={{ marginBottom: 8 }} />
              <SkeletonBox width={80} height={24} style={{ borderRadius: 12 }} />
            </View>
            
            <View style={skeletonStyles.contractDetails}>
              <SkeletonBox width="60%" height={14} style={{ marginBottom: 4 }} />
              <SkeletonBox width="80%" height={14} style={{ marginBottom: 8 }} />
              <SkeletonBox width="40%" height={14} />
            </View>
            
            {/* Action Buttons Skeleton */}
            <View style={skeletonStyles.actionsRow}>
              <SkeletonBox width={80} height={36} style={{ borderRadius: 18, marginRight: 8 }} />
              <SkeletonBox width={100} height={36} style={{ borderRadius: 18 }} />
            </View>
          </View>
        ))}
      </View>
    </SafeAreaView>
  );
};

const ContractsScreen = ({ navigation }: any) => {
  const { user } = useAuth();
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedContract, setSelectedContract] = useState<Contract | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [wallet, setWallet] = useState({ balance: 0 });

  useEffect(() => {
    loadContracts();
    loadWallet();
  }, []);

  const loadWallet = async () => {
    if (!user) return;
    
    try {
      const token = await user.getIdToken();
      const response = await fetch(`${API_BASE_URL}/api/wallets/balance`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const walletData = await response.json();
        setWallet(walletData);
      } else if (response.status === 500) {
        console.log('[CONTRACTS] ℹ️ Wallet not available - user needs to complete signup');
        setWallet({ balance: 0 });
      }
    } catch (error) {
      console.log('[CONTRACTS] ℹ️ Wallet loading skipped - user needs to complete signup');
      setWallet({ balance: 0 });
    }
  };

  const loadContracts = async () => {
    if (!user) return;

    try {
      const token = await user.getIdToken();
      const response = await fetch(`${API_BASE_URL}/api/contracts/creator`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const contractsData = await response.json();
        setContracts(contractsData);
        console.log('[CONTRACTS] Loaded contracts:', contractsData.length);
      } else if (response.status === 403) {
        console.log('[CONTRACTS] ℹ️ Contracts not available - user needs to complete creator profile');
        setContracts([]);
      } else {
        console.error('[CONTRACTS] Failed to load contracts:', response.status);
        setContracts([]);
      }
    } catch (error) {
      console.log('[CONTRACTS] ℹ️ Contracts loading skipped - user needs to complete signup');
      setContracts([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadContracts();
    await loadWallet();
    setRefreshing(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return '#10b981';
      case 'accepted': return '#3b82f6';
      case 'sent': return '#f59e0b';
      case 'rejected': return '#ef4444';
      case 'withdrawn': return '#f97316';
      default: return '#6b7280';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return 'check-circle';
      case 'accepted': return 'hourglass-empty';
      case 'sent': return 'mail';
      case 'rejected': return 'cancel';
      case 'withdrawn': return 'undo';
      default: return 'description';
    }
  };

  const getStatusDisplayText = (status: string): string => {
    switch (status) {
      case 'sent': return 'Waiting for acceptance';
      case 'completed': return 'Completed';
      case 'accepted': return 'Accepted';
      case 'rejected': return 'Rejected';
      case 'withdrawn': return 'Withdrawn';
      default: return status.charAt(0).toUpperCase() + status.slice(1);
    }
  };

  const handleAcceptContract = async (contract: Contract) => {
    if (wallet.balance < 50) {
      Alert.alert(
        'Insufficient Coins',
        'You need 50 coins to accept a contract. Would you like to buy more coins?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Buy Coins', onPress: () => navigation.navigate('Wallet') }
        ]
      );
      return;
    }

    Alert.alert(
      'Accept Contract',
      'Are you sure you want to accept this contract? This will deduct 50 coins from your wallet.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Accept',
          onPress: async () => {
            try {
              const token = await user.getIdToken();
              const response = await fetch(`${API_BASE_URL}/api/contracts/${contract.id}/accept`, {
                method: 'PATCH',
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
              });

              if (response.ok) {
                Alert.alert('Success', 'Contract accepted successfully!');
                loadContracts();
                loadWallet();
                setShowDetailModal(false);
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
                  // If JSON parsing fails, fall back to text
                  const textError = await response.text();
                  errorMessage = textError || errorMessage;
                }
                Alert.alert('Error', errorMessage);
              }
            } catch (error) {
              console.error('[CONTRACTS] Error accepting contract:', error);
              Alert.alert('Error', 'Failed to accept contract');
            }
          }
        }
      ]
    );
  };

  const handleRejectContract = async () => {
    if (!selectedContract || !rejectReason.trim()) {
      Alert.alert('Error', 'Please provide a reason for rejection');
      return;
    }

    try {
      const token = await user.getIdToken();
      const response = await fetch(`${API_BASE_URL}/api/contracts/${selectedContract.id}/reject`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reason: rejectReason }),
      });

      if (response.ok) {
        Alert.alert('Success', 'Contract rejected successfully');
        setShowRejectModal(false);
        setShowDetailModal(false);
        setRejectReason('');
        loadContracts();
      } else {
        const errorData = await response.text();
        Alert.alert('Error', `Failed to reject contract: ${errorData}`);
      }
    } catch (error) {
      console.error('[CONTRACTS] Error rejecting contract:', error);
      Alert.alert('Error', 'Failed to reject contract');
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const renderContractCard = (contract: Contract) => (
    <TouchableOpacity
      key={contract.id}
      style={styles.contractCard}
      onPress={() => {
        navigation.navigate('ContractDetail', { contractId: contract.id });
      }}
    >
      <View style={styles.contractHeader}>
        <View style={styles.contractTitleRow}>
          <Text style={styles.contractTitle} numberOfLines={1}>
            {contract.rfpTitle}
          </Text>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(contract.status) }]}>
            <MaterialIcons name={getStatusIcon(contract.status)} size={12} color="white" />
            <Text style={styles.statusText}>{getStatusDisplayText(contract.status)}</Text>
          </View>
        </View>
        <Text style={styles.businessName}>{contract.businessName}</Text>
      </View>

      <View style={styles.contractDetails}>
        <View style={styles.budgetRow}>
          <View style={styles.budgetItem}>
            <Text style={styles.budgetLabel}>Your Proposal</Text>
            <Text style={styles.budgetAmount}>₹{contract.proposedBudget}</Text>
          </View>
          <MaterialIcons name="arrow-forward" size={16} color="#6b7280" />
          <View style={styles.budgetItem}>
            <Text style={styles.budgetLabel}>Final Budget</Text>
            <Text style={[styles.budgetAmount, { color: '#10b981' }]}>₹{contract.finalBudget}</Text>
          </View>
        </View>

        <View style={styles.contractMeta}>
          <View style={styles.metaItem}>
            <MaterialIcons name="business" size={14} color="#6b7280" />
            <Text style={styles.metaText}>{contract.businessEmail}</Text>
          </View>
          <View style={styles.metaItem}>
            <MaterialIcons name="schedule" size={14} color="#6b7280" />
            <Text style={styles.metaText}>{formatDate(contract.createdAt)}</Text>
          </View>
        </View>

        {contract.status === 'accepted' && (
          <View style={styles.paymentInfo}>
            <View style={styles.paymentItem}>
              <MaterialIcons 
                name={contract.advanceDeposited ? "check-circle" : "schedule"} 
                size={16} 
                color={contract.advanceDeposited ? "#10b981" : "#f59e0b"} 
              />
              <Text style={styles.paymentText}>
                Advance Payment {contract.advanceDeposited ? 'Received' : 'Pending'}
              </Text>
            </View>
            <View style={styles.paymentItem}>
              <MaterialIcons 
                name={contract.finalPaymentDeposited ? "check-circle" : "schedule"} 
                size={16} 
                color={contract.finalPaymentDeposited ? "#10b981" : "#f59e0b"} 
              />
              <Text style={styles.paymentText}>
                Final Payment {contract.finalPaymentDeposited ? 'Completed' : 'Pending'}
              </Text>
            </View>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  const renderDetailModal = () => (
    <Modal
      visible={showDetailModal}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setShowDetailModal(false)}>
            <MaterialIcons name="close" size={24} color="#374151" />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Contract Details</Text>
          <View style={{ width: 24 }} />
        </View>

        {selectedContract && (
          <ScrollView style={styles.modalContent}>
            {/* Campaign Info */}
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Campaign Information</Text>
              <View style={styles.detailCard}>
                <Text style={styles.campaignTitle}>{selectedContract.rfpTitle}</Text>
                <Text style={styles.businessInfo}>{selectedContract.businessName}</Text>
                <Text style={styles.businessEmail}>{selectedContract.businessEmail}</Text>
              </View>
            </View>

            {/* Budget Comparison */}
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Budget Details</Text>
              <View style={styles.detailCard}>
                <View style={styles.budgetComparison}>
                  <View style={styles.budgetColumn}>
                    <Text style={styles.budgetColumnLabel}>Your Proposal</Text>
                    <Text style={styles.budgetColumnAmount}>₹{selectedContract.proposedBudget}</Text>
                  </View>
                  <MaterialIcons name="arrow-forward" size={20} color="#6b7280" />
                  <View style={styles.budgetColumn}>
                    <Text style={styles.budgetColumnLabel}>Final Budget</Text>
                    <Text style={[styles.budgetColumnAmount, { color: '#10b981' }]}>₹{selectedContract.finalBudget}</Text>
                  </View>
                </View>

                {selectedContract.finalBudget !== selectedContract.proposedBudget && (
                  <View style={styles.budgetDifference}>
                    <Text style={styles.budgetDifferenceText}>
                      Budget {selectedContract.finalBudget > selectedContract.proposedBudget ? 'Increased' : 'Decreased'} by ₹
                      {Math.abs(selectedContract.finalBudget - selectedContract.proposedBudget)}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            {/* Contract Terms */}
            {selectedContract.additionalTerms && (
              <View style={styles.detailSection}>
                <Text style={styles.detailSectionTitle}>Additional Terms</Text>
                <View style={styles.detailCard}>
                  <Text style={styles.termsText}>{selectedContract.additionalTerms}</Text>
                </View>
              </View>
            )}

            {/* Action Buttons */}
            {selectedContract.status === 'sent' && (
              <View style={styles.actionButtons}>
                <TouchableOpacity
                  style={[styles.actionButton, styles.acceptButton]}
                  onPress={() => handleAcceptContract(selectedContract)}
                >
                  <MaterialIcons name="check" size={20} color="white" />
                  <Text style={styles.actionButtonText}>Accept Contract (50 coins)</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, styles.rejectButton]}
                  onPress={() => setShowRejectModal(true)}
                >
                  <MaterialIcons name="close" size={20} color="white" />
                  <Text style={styles.actionButtonText}>Reject Contract</Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        )}
      </View>
    </Modal>
  );

  const renderRejectModal = () => (
    <Modal
      visible={showRejectModal}
      animationType="slide"
      transparent={true}
    >
      <View style={styles.rejectModalOverlay}>
        <View style={styles.rejectModalContent}>
          <Text style={styles.rejectModalTitle}>Reject Contract</Text>
          <Text style={styles.rejectModalSubtitle}>Please provide a reason for rejection:</Text>
          
          <TextInput
            style={styles.rejectInput}
            multiline
            numberOfLines={4}
            placeholder="Enter your reason..."
            value={rejectReason}
            onChangeText={setRejectReason}
            textAlignVertical="top"
          />

          <View style={styles.rejectModalButtons}>
            <TouchableOpacity
              style={[styles.rejectModalButton, styles.cancelButton]}
              onPress={() => {
                setShowRejectModal(false);
                setRejectReason('');
              }}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.rejectModalButton, styles.confirmRejectButton]}
              onPress={handleRejectContract}
            >
              <Text style={styles.confirmRejectButtonText}>Reject Contract</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  if (loading) {
    return <SkeletonLoader />;
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#dc2626']} />
        }
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Header Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <MaterialCommunityIcons name="handshake" size={24} color="#3b82f6" />
            <Text style={styles.statNumber}>{contracts.length}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={styles.statCard}>
            <MaterialIcons name="schedule" size={24} color="#f59e0b" />
            <Text style={styles.statNumber}>{contracts.filter(c => c.status === 'sent').length}</Text>
            <Text style={styles.statLabel}>Waiting for acceptance</Text>
          </View>
          <View style={styles.statCard}>
            <MaterialIcons name="check-circle" size={24} color="#10b981" />
            <Text style={styles.statNumber}>{contracts.filter(c => c.status === 'accepted').length}</Text>
            <Text style={styles.statLabel}>Active</Text>
          </View>
          <View style={styles.statCard}>
            <MaterialIcons name="done-all" size={24} color="#059669" />
            <Text style={styles.statNumber}>{contracts.filter(c => c.status === 'completed').length}</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
          <View style={styles.statCard}>
            <MaterialIcons name="cancel" size={24} color="#ef4444" />
            <Text style={styles.statNumber}>{contracts.filter(c => c.status === 'withdrawn').length}</Text>
            <Text style={styles.statLabel}>Withdrawn</Text>
          </View>
          <View style={styles.statCard}>
            <MaterialIcons name="close" size={24} color="#f59e0b" />
            <Text style={styles.statNumber}>{contracts.filter(c => c.status === 'rejected').length}</Text>
            <Text style={styles.statLabel}>Rejected</Text>
          </View>
        </View>

        {/* Contracts List */}
        {contracts.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="handshake-outline" size={64} color="#9ca3af" />
            <Text style={styles.emptyTitle}>No Contracts Yet</Text>
            <Text style={styles.emptySubtitle}>
              Your collaboration contracts will appear here once businesses send you contract proposals.
            </Text>
          </View>
        ) : (
          <View style={styles.contractsList}>
            <Text style={styles.sectionTitle}>Your Contracts</Text>
            {contracts.map(renderContractCard)}
          </View>
        )}
      </ScrollView>

      {renderDetailModal()}
      {renderRejectModal()}
    </View>
  );
};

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
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6b7280',
  },
  scrollView: {
    flex: 1,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 16,
    gap: 12,
  },
  statCard: {
    width: '30%',
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
    textAlign: 'center',
  },
  contractsList: {
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  contractCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  contractHeader: {
    marginBottom: 12,
  },
  contractTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  contractTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
    marginRight: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '500',
    color: 'white',
  },
  businessName: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  contractDetails: {
    gap: 12,
  },
  budgetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f9fafb',
    padding: 12,
    borderRadius: 8,
  },
  budgetItem: {
    alignItems: 'center',
  },
  budgetLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 2,
  },
  budgetAmount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  contractMeta: {
    gap: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 13,
    color: '#6b7280',
  },
  paymentInfo: {
    backgroundColor: '#f0f9ff',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  paymentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  paymentText: {
    fontSize: 13,
    color: '#374151',
    fontWeight: '500',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 64,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  // Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: 'white',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  detailSection: {
    marginBottom: 24,
  },
  detailSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  detailCard: {
    backgroundColor: '#f9fafb',
    padding: 16,
    borderRadius: 12,
  },
  campaignTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  businessInfo: {
    fontSize: 16,
    color: '#374151',
    marginBottom: 4,
  },
  businessEmail: {
    fontSize: 14,
    color: '#6b7280',
  },
  budgetComparison: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  budgetColumn: {
    alignItems: 'center',
  },
  budgetColumnLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  budgetColumnAmount: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  budgetDifference: {
    backgroundColor: '#ecfdf5',
    padding: 8,
    borderRadius: 8,
  },
  budgetDifferenceText: {
    fontSize: 14,
    color: '#059669',
    textAlign: 'center',
    fontWeight: '500',
  },
  termsText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  actionButtons: {
    gap: 12,
    marginTop: 24,
    marginBottom: 32,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  acceptButton: {
    backgroundColor: '#10b981',
  },
  rejectButton: {
    backgroundColor: '#ef4444',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  // Reject Modal Styles
  rejectModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  rejectModalContent: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  rejectModalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  rejectModalSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 16,
  },
  rejectInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#111827',
    height: 100,
    marginBottom: 20,
  },
  rejectModalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  rejectModalButton: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#f3f4f6',
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  confirmRejectButton: {
    backgroundColor: '#ef4444',
  },
  confirmRejectButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
  },
});

// Skeleton Styles for Contracts Screen
const skeletonStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    padding: 20,
    paddingTop: 50,
    backgroundColor: '#dc2626',
    alignItems: 'center',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 16,
    backgroundColor: 'white',
    marginBottom: 8,
  },
  statCard: {
    alignItems: 'center',
    padding: 12,
  },
  contractsContainer: {
    padding: 16,
  },
  contractCard: {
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
  contractHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  contractDetails: {
    marginBottom: 16,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default ContractsScreen;