import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
  ActivityIndicator,
  Image,
  Animated,
  SafeAreaView,
  StatusBar,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';

type RFPProposalsRouteParams = {
  rfpId: number;
};

type RFPProposalsRouteProp = RouteProp<{ RFPProposals: RFPProposalsRouteParams }, 'RFPProposals'>;
type RFPProposalsNavigationProp = StackNavigationProp<any, 'RFPProposals'>;

interface Proposal {
  id: number;
  creatorId: number;
  creator: {
    displayName: string;
    profileImage?: string;
    instagramHandle?: string;
    instagramFollowers?: number;
    youtubeChannel?: string;
  };
  quotedPrice: string | number;
  proposal: string;
  deliveryTime: string;
  status: string;
  shortlisted: boolean;
  hasContract: boolean;
  contractStatus?: string;
  hasPendingDeliverables?: boolean;
  hasApprovedDeliverables?: boolean;
}

interface RFPDetails {
  id: number;
  title: string;
  description: string;
  budget: number;
  deadline: string;
  proposals_count: number;
  averageBudget?: number;
}

const RFPProposalsScreen: React.FC = () => {
  const navigation = useNavigation<RFPProposalsNavigationProp>();
  const route = useRoute<RFPProposalsRouteProp>();
  const { rfpId } = route.params;
  const [rfpDetails, setRfpDetails] = useState<RFPDetails | null>(null);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingProposal, setProcessingProposal] = useState<number | null>(null);
  
  // Animation for blinking effect
  const blinkAnimation = useRef(new Animated.Value(1)).current;
  // Animation for skeleton loading
  const shimmerAnimation = useRef(new Animated.Value(0.3)).current;

  const API_BASE_URL = 'https://trendcollab.com';

  const fetchData = async (retryCount = 0) => {
    try {
      // Get auth token
      const { getAuth } = await import('firebase/auth');
      const auth = getAuth();
      const user = auth.currentUser;
      
      if (!user) {
        Alert.alert('Error', 'Please log in to view proposals');
        return;
      }

      const token = await user.getIdToken();

      // Fetch RFP details with timeout
      const rfpResponse = await Promise.race([
        fetch(`${API_BASE_URL}/api/rfps/${rfpId}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Request timeout')), 15000)
        )
      ]) as Response;

      if (rfpResponse.ok) {
        const rfpData = await rfpResponse.json();
        setRfpDetails(rfpData);
      } else {
        console.warn(`RFP fetch failed with status: ${rfpResponse.status}`);
      }

      // Fetch proposals for this RFP with timeout
      const proposalsResponse = await Promise.race([
        fetch(`${API_BASE_URL}/api/rfps/${rfpId}/proposals`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Request timeout')), 15000)
        )
      ]) as Response;

      if (proposalsResponse.ok) {
        const proposalsData = await proposalsResponse.json();
        setProposals(proposalsData);
      } else {
        console.warn(`Proposals fetch failed with status: ${proposalsResponse.status}`);
      }
    } catch (error) {
      console.error('❌ Error loading data:', error);
      
      // Retry logic for network errors
      if (retryCount < 2 && (error instanceof TypeError || error.message.includes('Network'))) {
        console.log(`🔄 Retrying... (attempt ${retryCount + 1}/3)`);
        setTimeout(() => fetchData(retryCount + 1), 2000);
        return;
      }
      
      // Show user-friendly error message
      const errorMessage = error.message.includes('timeout') 
        ? 'Request timed out. Please check your connection and try again.' 
        : 'Failed to load data. Please check your internet connection.';
      
      Alert.alert('Network Error', errorMessage, [
        { text: 'Retry', onPress: () => fetchData() },
        { text: 'Cancel', style: 'cancel' }
      ]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
    
    // Start shimmer animation for skeleton loading
    const shimmerLoop = () => {
      Animated.sequence([
        Animated.timing(shimmerAnimation, {
          toValue: 0.8,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnimation, {
          toValue: 0.3,
          duration: 600,
          useNativeDriver: true,
        }),
      ]).start(shimmerLoop);
    };
    shimmerLoop();
  }, [rfpId]);

  // Animation for blinking pending deliverables
  useEffect(() => {
    const hasPendingDeliverables = proposals.some(proposal => proposal.hasPendingDeliverables);
    
    if (hasPendingDeliverables) {
      const blinkInterval = Animated.loop(
        Animated.sequence([
          Animated.timing(blinkAnimation, {
            toValue: 0.3,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(blinkAnimation, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      );
      
      blinkInterval.start();
      
      return () => {
        blinkInterval.stop();
        blinkAnimation.setValue(1);
      };
    } else {
      blinkAnimation.setValue(1);
    }
  }, [proposals, blinkAnimation]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const handleShortlist = async (proposalId: number) => {
    try {
      setProcessingProposal(proposalId);
      
      const { getAuth } = await import('firebase/auth');
      const auth = getAuth();
      const user = auth.currentUser;
      
      if (!user) {
        Alert.alert('Error', 'Please log in to shortlist proposals');
        return;
      }

      const token = await user.getIdToken();

      const response = await fetch(`${API_BASE_URL}/api/proposals/${proposalId}/shortlist`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ shortlisted: true }),
      });

      if (response.ok) {
        // Update local state immediately
        setProposals(prev => prev.map(proposal => 
          proposal.id === proposalId 
            ? { ...proposal, shortlisted: true }
            : proposal
        ));
        Alert.alert('Success', 'Proposal shortlisted successfully');
      } else {
        Alert.alert('Error', 'Failed to shortlist proposal');
      }
    } catch (error) {
      console.error('Error shortlisting proposal:', error);
      Alert.alert('Error', 'Failed to shortlist proposal');
    } finally {
      setProcessingProposal(null);
    }
  };

  const handleRemoveShortlist = async (proposalId: number) => {
    try {
      setProcessingProposal(proposalId);
      
      const { getAuth } = await import('firebase/auth');
      const auth = getAuth();
      const user = auth.currentUser;
      
      if (!user) {
        Alert.alert('Error', 'Please log in to remove shortlist');
        return;
      }

      const token = await user.getIdToken();

      const response = await fetch(`${API_BASE_URL}/api/proposals/${proposalId}/shortlist`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ shortlisted: false }),
      });

      if (response.ok) {
        // Update local state immediately
        setProposals(prev => prev.map(proposal => 
          proposal.id === proposalId 
            ? { ...proposal, shortlisted: false }
            : proposal
        ));
        Alert.alert('Success', 'Removed from shortlist successfully');
      } else {
        Alert.alert('Error', 'Failed to remove from shortlist');
      }
    } catch (error) {
      console.error('Error removing shortlist:', error);
      Alert.alert('Error', 'Failed to remove from shortlist');
    } finally {
      setProcessingProposal(null);
    }
  };

  const handleViewContract = async (proposal: Proposal) => {
    try {
      const { getAuth } = await import('firebase/auth');
      const auth = getAuth();
      const user = auth.currentUser;
      
      if (!user) {
        Alert.alert('Error', 'Please log in to view contract');
        return;
      }

      const token = await user.getIdToken();

      // Fetch contract details for this proposal
      const response = await fetch(`${API_BASE_URL}/api/contracts/proposal/${proposal.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const contractData = await response.json();
        // Navigate to contract detail screen
        navigation.navigate('ContractDetail', { contractId: contractData.id });
      } else {
        Alert.alert('Error', 'Contract not found');
      }
    } catch (error) {
      console.error('Error fetching contract:', error);
      Alert.alert('Error', 'Failed to load contract');
    }
  };

  const handleCreateContract = (proposal: Proposal) => {
    // Navigate to CreateContractScreen instead of directly creating sent contract
    navigation.navigate('CreateContract', {
      rfpId: rfpId,
      proposal: {
        id: proposal.id,
        creatorId: proposal.creatorId,
        creatorName: proposal.creator.displayName,
        proposal: proposal.proposal,
        quotedPrice: proposal.quotedPrice,
        deliveryTime: proposal.deliveryTime,
      }
    });
  };

  const handleWithdrawContract = async (proposalId: number) => {
    Alert.alert(
      'Withdraw Contract',
      'Are you sure you want to withdraw this contract?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Withdraw',
          style: 'destructive',
          onPress: async () => {
            try {
              setProcessingProposal(proposalId);
              
              const { getAuth } = await import('firebase/auth');
              const auth = getAuth();
              const user = auth.currentUser;
              
              if (!user) {
                Alert.alert('Error', 'Please log in to withdraw contract');
                return;
              }

              const token = await user.getIdToken();

              const response = await fetch(`${API_BASE_URL}/api/contracts/proposal/${proposalId}/withdraw`, {
                method: 'PATCH',
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
              });

              if (response.ok) {
                Alert.alert('Success', 'Contract withdrawn successfully');
                fetchData(); // Refresh data
              } else {
                Alert.alert('Error', 'Failed to withdraw contract');
              }
            } catch (error) {
              console.error('Error withdrawing contract:', error);
              Alert.alert('Error', 'Failed to withdraw contract');
            } finally {
              setProcessingProposal(null);
            }
          },
        },
      ]
    );
  };

  const formatPrice = (price: string | number) => {
    const numPrice = typeof price === 'string' ? parseInt(price.replace(/[^\d]/g, '') || '0') : price;
    return `₹${numPrice.toLocaleString()}`;
  };

  const getStatusBadge = (proposal: Proposal) => {
    if (proposal.hasContract) {
      switch (proposal.contractStatus) {
        case 'sent':
          return { text: 'Contract Sent', color: '#3b82f6', bg: '#eff6ff' };
        case 'accepted':
          // Check for approved deliverables for accepted contracts
          if (proposal.hasApprovedDeliverables) {
            return { text: 'Deliverable Approved ✅', color: '#059669', bg: '#f0fdf4' };
          }
          return { text: 'Contract Accepted', color: '#10b981', bg: '#f0fdf4' };
        case 'completed':
          return { text: 'Contract Completed', color: '#059669', bg: '#f0fdf4' };
        case 'withdrawn':
          return { text: 'Contract Withdrawn', color: '#6b7280', bg: '#f9fafb' };
        default:
          return { text: 'Contract Created', color: '#3b82f6', bg: '#eff6ff' };
      }
    } else if (proposal.shortlisted) {
      return { text: 'Shortlisted', color: '#f59e0b', bg: '#fffbeb' };
    } else {
      return { text: 'New Proposal', color: '#6b7280', bg: '#f9fafb' };
    }
  };

  const renderSkeletonProposal = () => (
    <View style={skeletonStyles.proposalCard}>
      {/* Header Section */}
      <View style={skeletonStyles.proposalHeader}>
        <View style={skeletonStyles.profileSection}>
          <Animated.View style={[skeletonStyles.avatar, { opacity: shimmerAnimation }]} />
          <View style={skeletonStyles.profileInfo}>
            <Animated.View style={[skeletonStyles.creatorName, { opacity: shimmerAnimation }]} />
            <Animated.View style={[skeletonStyles.creatorHandle, { opacity: shimmerAnimation }]} />
          </View>
        </View>
        <Animated.View style={[skeletonStyles.statusBadge, { opacity: shimmerAnimation }]} />
      </View>

      {/* Proposal Content */}
      <View style={skeletonStyles.proposalContent}>
        <Animated.View style={[skeletonStyles.proposalLine1, { opacity: shimmerAnimation }]} />
        <Animated.View style={[skeletonStyles.proposalLine2, { opacity: shimmerAnimation }]} />
        <Animated.View style={[skeletonStyles.proposalLine3, { opacity: shimmerAnimation }]} />
      </View>

      {/* Metrics */}
      <View style={skeletonStyles.metricsSection}>
        <Animated.View style={[skeletonStyles.metricBox, { opacity: shimmerAnimation }]} />
        <Animated.View style={[skeletonStyles.metricBox, { opacity: shimmerAnimation }]} />
        <Animated.View style={[skeletonStyles.metricBox, { opacity: shimmerAnimation }]} />
      </View>

      {/* Action Buttons */}
      <View style={skeletonStyles.actionButtons}>
        <Animated.View style={[skeletonStyles.actionButton, { opacity: shimmerAnimation }]} />
        <Animated.View style={[skeletonStyles.actionButton, { opacity: shimmerAnimation }]} />
      </View>
    </View>
  );

  const renderSkeletonRFPDetails = () => (
    <View style={skeletonStyles.rfpDetailsCard}>
      <Animated.View style={[skeletonStyles.rfpTitle, { opacity: shimmerAnimation }]} />
      <Animated.View style={[skeletonStyles.rfpDescription1, { opacity: shimmerAnimation }]} />
      <Animated.View style={[skeletonStyles.rfpDescription2, { opacity: shimmerAnimation }]} />
      
      <View style={skeletonStyles.rfpMetrics}>
        <Animated.View style={[skeletonStyles.rfpMetricBox, { opacity: shimmerAnimation }]} />
        <Animated.View style={[skeletonStyles.rfpMetricBox, { opacity: shimmerAnimation }]} />
        <Animated.View style={[skeletonStyles.rfpMetricBox, { opacity: shimmerAnimation }]} />
      </View>
    </View>
  );

  const renderSkeletonStats = () => (
    <View style={skeletonStyles.statsContainer}>
      {[1, 2, 3, 4].map((_, index) => (
        <View key={index} style={skeletonStyles.statItem}>
          <Animated.View style={[skeletonStyles.statNumber, { opacity: shimmerAnimation }]} />
          <Animated.View style={[skeletonStyles.statLabel, { opacity: shimmerAnimation }]} />
        </View>
      ))}
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={skeletonStyles.container}>
        <StatusBar backgroundColor="#dc2626" barStyle="light-content" />
        
        {/* Header Skeleton */}
        <View style={skeletonStyles.header}>
          <Animated.View style={[skeletonStyles.backButton, { opacity: shimmerAnimation }]} />
          <View style={skeletonStyles.headerContent}>
            <Animated.View style={[skeletonStyles.headerTitle, { opacity: shimmerAnimation }]} />
            <Animated.View style={[skeletonStyles.headerSubtitle, { opacity: shimmerAnimation }]} />
          </View>
        </View>

        {/* Stats Skeleton */}
        {renderSkeletonStats()}

        {/* RFP Details Skeleton */}
        {renderSkeletonRFPDetails()}

        {/* Proposals Skeleton */}
        <ScrollView style={skeletonStyles.scrollView} contentContainerStyle={skeletonStyles.scrollContent}>
          {[1, 2, 3].map((_, index) => (
            <React.Fragment key={index}>
              {renderSkeletonProposal()}
            </React.Fragment>
          ))}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#374151" />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Proposals</Text>
          <Text style={styles.headerSubtitle}>
            {rfpDetails?.title || 'RFP Details'}
          </Text>
        </View>
      </View>

      {/* Stats */}
      {rfpDetails && (
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{proposals.length}</Text>
            <Text style={styles.statLabel}>Total Proposals</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>
              {proposals.filter(p => p.shortlisted).length}
            </Text>
            <Text style={styles.statLabel}>Shortlisted</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>
              {proposals.filter(p => p.hasContract).length}
            </Text>
            <Text style={styles.statLabel}>Contracts</Text>
          </View>
          {rfpDetails.averageBudget && (
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>₹{rfpDetails.averageBudget.toLocaleString()}</Text>
              <Text style={styles.statLabel}>Avg Budget</Text>
            </View>
          )}
        </View>
      )}

      <ScrollView
        style={styles.scrollView}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {proposals.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="document-outline" size={48} color="#9ca3af" />
            <Text style={styles.emptyTitle}>No Proposals Yet</Text>
            <Text style={styles.emptySubtitle}>
              Creators haven't submitted proposals for this RFP yet. Check back later!
            </Text>
          </View>
        ) : (
          <View style={styles.proposalsContainer}>
            {proposals.map((proposal) => {
              const status = getStatusBadge(proposal);
              return (
                <View key={proposal.id} style={[
                  styles.proposalCard,
                  proposal.hasApprovedDeliverables && proposal.contractStatus !== 'completed' && styles.proposalCardApproved
                ]}>
                  <View style={styles.proposalContent}>
                    {/* Creator Info */}
                    <View style={styles.creatorInfo}>
                      <View style={styles.avatar}>
                        {proposal.creator.profileImage ? (
                          <Image
                            source={{ uri: proposal.creator.profileImage }}
                            style={styles.avatarImage}
                            onError={() => {
                              // Fallback to initials if image fails to load
                            }}
                          />
                        ) : (
                          <Text style={styles.avatarText}>
                            {proposal.creator.displayName?.charAt(0).toUpperCase() || 'C'}
                          </Text>
                        )}
                      </View>
                      <View style={styles.creatorDetails}>
                        <Text style={styles.creatorName}>{proposal.creator.displayName}</Text>
                        {proposal.creator.instagramHandle && (
                          <Text style={styles.instagramHandle}>
                            @{proposal.creator.instagramHandle}
                          </Text>
                        )}
                        {proposal.creator.instagramFollowers && (
                          <Text style={styles.followers}>
                            {proposal.creator.instagramFollowers.toLocaleString()} followers
                          </Text>
                        )}
                        {/* Social Media Icons */}
                        <View style={styles.socialMediaIcons}>
                          {proposal.creator.instagramHandle && (
                            <TouchableOpacity
                              style={styles.socialIcon}
                              onPress={() => {
                                const instagramUrl = `https://instagram.com/${proposal.creator.instagramHandle}`;
                                try {
                                  const { Linking } = require('react-native');
                                  Linking.openURL(instagramUrl);
                                } catch (error) {
                                  console.error('Error opening Instagram:', error);
                                }
                              }}
                            >
                              <Ionicons name="logo-instagram" size={16} color="#E4405F" />
                            </TouchableOpacity>
                          )}
                          {proposal.creator.youtubeChannel && (
                            <TouchableOpacity
                              style={styles.socialIcon}
                              onPress={() => {
                                const youtubeUrl = proposal.creator.youtubeChannel.startsWith('http') 
                                  ? proposal.creator.youtubeChannel 
                                  : `https://youtube.com/@${proposal.creator.youtubeChannel}`;
                                try {
                                  const { Linking } = require('react-native');
                                  Linking.openURL(youtubeUrl);
                                } catch (error) {
                                  console.error('Error opening YouTube:', error);
                                }
                              }}
                            >
                              <Ionicons name="logo-youtube" size={16} color="#FF0000" />
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>
                      <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
                        <Text style={[styles.statusText, { color: status.color }]}>
                          {status.text}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Timeline UI - Only show if contract exists */}
                  {proposal.hasContract && (
                    <View style={styles.timelineContainer}>
                      <Text style={styles.timelineTitle}>Contract Progress</Text>
                      <View style={styles.timeline}>
                        {/* Contract Accepted */}
                        <View style={styles.timelineStep}>
                          <View style={[styles.timelineIcon, styles.timelineIconCompleted]}>
                            <Ionicons name="checkmark" size={12} color="#fff" />
                          </View>
                          <Text style={[styles.timelineText, styles.timelineTextCompleted]}>
                            Contract Accepted
                          </Text>
                        </View>

                        {/* Deliverable Approval */}
                        <View style={styles.timelineStep}>
                          <Animated.View style={[
                            styles.timelineIcon, 
                            proposal.hasApprovedDeliverables || proposal.contractStatus === 'completed'
                              ? styles.timelineIconCompleted 
                              : styles.timelineIconPending,
                            // Add blinking animation for pending deliverables ONLY if not already approved
                            proposal.hasPendingDeliverables && !proposal.hasApprovedDeliverables && styles.timelineIconBlinking,
                            // Apply opacity animation for blinking effect ONLY if not already approved
                            proposal.hasPendingDeliverables && !proposal.hasApprovedDeliverables && { opacity: blinkAnimation }
                          ]}>
                            {proposal.hasApprovedDeliverables || proposal.contractStatus === 'completed' ? (
                              <Ionicons name="checkmark" size={12} color="#fff" />
                            ) : proposal.hasPendingDeliverables ? (
                              <Ionicons name="time" size={12} color="#10b981" />
                            ) : (
                              <Ionicons name="time" size={12} color="#6b7280" />
                            )}
                          </Animated.View>
                          <Text style={[
                            styles.timelineText,
                            proposal.hasApprovedDeliverables || proposal.contractStatus === 'completed'
                              ? styles.timelineTextCompleted 
                              : proposal.hasPendingDeliverables 
                                ? styles.timelineTextPendingAction
                                : styles.timelineTextPending
                          ]}>
                            {proposal.hasApprovedDeliverables ? 'Deliverable Approved' : 'Deliverable Approval'}
                            {proposal.hasPendingDeliverables && !proposal.hasApprovedDeliverables && (
                              <Text style={styles.pendingIndicator}> • Pending Review</Text>
                            )}
                          </Text>
                        </View>

                        {/* Collab Completed */}
                        <View style={styles.timelineStep}>
                          <View style={[
                            styles.timelineIcon, 
                            proposal.contractStatus === 'completed' 
                              ? styles.timelineIconCompleted 
                              : styles.timelineIconPending
                          ]}>
                            {proposal.contractStatus === 'completed' ? (
                              <Ionicons name="checkmark" size={12} color="#fff" />
                            ) : (
                              <Ionicons name="time" size={12} color="#6b7280" />
                            )}
                          </View>
                          <Text style={[
                            styles.timelineText,
                            proposal.contractStatus === 'completed' 
                              ? styles.timelineTextCompleted 
                              : styles.timelineTextPending
                          ]}>
                            Collab Completed
                          </Text>
                        </View>
                      </View>
                    </View>
                  )}

                  {/* Proposal Details */}
                  <View style={styles.proposalDetails}>
                    <Text style={styles.proposalText}>{proposal.proposal}</Text>
                    
                    <View style={styles.proposalMeta}>
                      <View style={styles.metaItem}>
                        <Ionicons name="cash-outline" size={16} color="#6b7280" />
                        <Text style={styles.metaText}>{formatPrice(proposal.quotedPrice)}</Text>
                      </View>
                      <View style={styles.metaItem}>
                        <Ionicons name="time-outline" size={16} color="#6b7280" />
                        <Text style={styles.metaText}>{proposal.deliveryTime}</Text>
                      </View>
                    </View>
                  </View>

                  {/* Action Buttons */}
                  <View style={styles.actionButtons}>
                    {!proposal.hasContract && !proposal.shortlisted && (
                      <TouchableOpacity
                        style={[styles.actionButton, styles.shortlistButton]}
                        onPress={() => handleShortlist(proposal.id)}
                        disabled={processingProposal === proposal.id}
                      >
                        {processingProposal === proposal.id ? (
                          <ActivityIndicator size="small" color="#f59e0b" />
                        ) : (
                          <>
                            <Ionicons name="star-outline" size={16} color="#f59e0b" />
                            <Text style={styles.shortlistButtonText}>Shortlist</Text>
                          </>
                        )}
                      </TouchableOpacity>
                    )}

                    {!proposal.hasContract && proposal.shortlisted && (
                      <TouchableOpacity
                        style={[styles.actionButton, styles.removeShortlistButton]}
                        onPress={() => handleRemoveShortlist(proposal.id)}
                        disabled={processingProposal === proposal.id}
                      >
                        {processingProposal === proposal.id ? (
                          <ActivityIndicator size="small" color="#ef4444" />
                        ) : (
                          <>
                            <Ionicons name="star" size={16} color="#ef4444" />
                            <Text style={styles.removeShortlistButtonText}>Remove Shortlist</Text>
                          </>
                        )}
                      </TouchableOpacity>
                    )}

                    {!proposal.hasContract && (
                      <TouchableOpacity
                        style={[styles.actionButton, styles.contractButton]}
                        onPress={() => handleCreateContract(proposal)}
                        disabled={processingProposal === proposal.id}
                      >
                        {processingProposal === proposal.id ? (
                          <ActivityIndicator size="small" color="#fff" />
                        ) : (
                          <>
                            <Ionicons name="document-text-outline" size={16} color="#fff" />
                            <Text style={styles.contractButtonText}>Create Contract</Text>
                          </>
                        )}
                      </TouchableOpacity>
                    )}

                    {proposal.hasContract && proposal.contractStatus !== 'withdrawn' && (
                      <TouchableOpacity
                        style={[styles.actionButton, styles.viewContractButton]}
                        onPress={() => handleViewContract(proposal)}
                        disabled={processingProposal === proposal.id}
                      >
                        <Ionicons name="eye-outline" size={16} color="#059669" />
                        <Text style={styles.viewContractButtonText}>View Contract</Text>
                      </TouchableOpacity>
                    )}

                    {proposal.hasContract && proposal.contractStatus !== 'withdrawn' && proposal.contractStatus !== 'accepted' && proposal.contractStatus !== 'completed' && (
                      <TouchableOpacity
                        style={[styles.actionButton, styles.withdrawButton]}
                        onPress={() => handleWithdrawContract(proposal.id)}
                        disabled={processingProposal === proposal.id}
                      >
                        {processingProposal === proposal.id ? (
                          <ActivityIndicator size="small" color="#ef4444" />
                        ) : (
                          <>
                            <Ionicons name="close-circle-outline" size={16} color="#ef4444" />
                            <Text style={styles.withdrawButtonText}>Withdraw</Text>
                          </>
                        )}
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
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
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
  },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  statLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  scrollView: {
    flex: 1,
  },
  proposalsContainer: {
    padding: 16,
    paddingBottom: 100, // Add extra padding to prevent bottom navigation overlap
  },
  proposalCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  proposalCardApproved: {
    borderWidth: 3,
    borderColor: '#10b981',
    backgroundColor: '#f0fdf4',
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  creatorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#dc2626',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  avatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  creatorDetails: {
    flex: 1,
    marginLeft: 12,
  },
  creatorName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  instagramHandle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
  },
  followers: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 2,
  },
  socialMediaIcons: {
    flexDirection: 'row',
    marginTop: 4,
    gap: 8,
  },
  socialIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#f9fafb',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  proposalDetails: {
    marginBottom: 16,
  },
  proposalText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
    marginBottom: 12,
  },
  proposalMeta: {
    flexDirection: 'row',
    gap: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 12,
    color: '#6b7280',
    marginLeft: 4,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    gap: 4,
  },
  shortlistButton: {
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#f59e0b',
  },
  shortlistButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#f59e0b',
  },
  contractButton: {
    backgroundColor: '#dc2626',
  },
  contractButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#fff',
  },
  withdrawButton: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#ef4444',
  },
  withdrawButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#ef4444',
  },
  removeShortlistButton: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#ef4444',
  },
  removeShortlistButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#ef4444',
  },
  viewContractButton: {
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#059669',
  },
  viewContractButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#059669',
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
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
  },
  loadingText: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: 12,
  },
  proposalContent: {
    flex: 1,
  },
  timelineContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  timelineTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  timeline: {
    gap: 12,
  },
  timelineStep: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timelineIcon: {
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  timelineIconCompleted: {
    backgroundColor: '#059669',
  },
  timelineIconPending: {
    backgroundColor: '#e5e7eb',
  },
  timelineText: {
    fontSize: 12,
    flex: 1,
  },
  timelineTextCompleted: {
    color: '#059669',
    fontWeight: '500',
  },
  timelineTextPending: {
    color: '#6b7280',
  },
  timelineTextPendingAction: {
    color: '#10b981',
    fontWeight: '500',
  },
  timelineIconBlinking: {
    backgroundColor: '#10b981',
  },
  pendingIndicator: {
    color: '#10b981',
    fontWeight: '600',
    fontSize: 10,
  },
});

// Skeleton Loading Styles
const skeletonStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    paddingTop: Platform.OS === 'ios' ? 50 : 12,
  },
  backButton: {
    width: 24,
    height: 24,
    backgroundColor: '#e5e7eb',
    borderRadius: 12,
  },
  headerContent: {
    flex: 1,
    marginLeft: 12,
  },
  headerTitle: {
    height: 20,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    marginBottom: 4,
    width: '40%',
  },
  headerSubtitle: {
    height: 16,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    width: '60%',
  },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    paddingVertical: 16,
    paddingHorizontal: 16,
    margin: 16,
    borderRadius: 8,
    elevation: 2,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    height: 24,
    width: 30,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    marginBottom: 4,
  },
  statLabel: {
    height: 12,
    width: 40,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
  },
  rfpDetailsCard: {
    backgroundColor: 'white',
    margin: 16,
    marginTop: 0,
    padding: 16,
    borderRadius: 8,
    elevation: 2,
  },
  rfpTitle: {
    height: 20,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    marginBottom: 12,
    width: '80%',
  },
  rfpDescription1: {
    height: 14,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    marginBottom: 6,
    width: '100%',
  },
  rfpDescription2: {
    height: 14,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    marginBottom: 12,
    width: '70%',
  },
  rfpMetrics: {
    flexDirection: 'row',
    gap: 12,
  },
  rfpMetricBox: {
    height: 16,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  proposalCard: {
    backgroundColor: 'white',
    marginBottom: 16,
    padding: 16,
    borderRadius: 8,
    elevation: 2,
  },
  proposalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    backgroundColor: '#e5e7eb',
    borderRadius: 20,
    marginRight: 12,
  },
  profileInfo: {
    flex: 1,
  },
  creatorName: {
    height: 16,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    marginBottom: 4,
    width: '60%',
  },
  creatorHandle: {
    height: 12,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    width: '40%',
  },
  statusBadge: {
    height: 20,
    width: 80,
    backgroundColor: '#e5e7eb',
    borderRadius: 10,
  },
  proposalContent: {
    marginBottom: 12,
  },
  proposalLine1: {
    height: 14,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    marginBottom: 6,
    width: '100%',
  },
  proposalLine2: {
    height: 14,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    marginBottom: 6,
    width: '85%',
  },
  proposalLine3: {
    height: 14,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    width: '65%',
  },
  metricsSection: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 12,
  },
  metricBox: {
    height: 16,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    flex: 1,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    height: 32,
    backgroundColor: '#e5e7eb',
    borderRadius: 6,
    flex: 1,
  },
});

export default RFPProposalsScreen;