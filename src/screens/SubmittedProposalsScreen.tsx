import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Alert,
  StatusBar,
  Platform,
  Linking,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';

const API_BASE_URL = 'https://trendcollab.com';

interface Proposal {
  id: number;
  rfpId: number;
  creatorId: number;
  proposal: string;
  quotedPrice: number;
  deliveryTime: string;
  deliverables: string[];
  sampleWorkUrl?: string;
  status: string;
  finalStatus: string; // Enhanced status that considers contract and deliverable status
  contractId?: number;
  contractStatus?: string;
  hasApprovedDeliverables?: boolean;
  createdAt: string;
  // RFP details
  rfpTitle?: string;
  rfpBudget?: number;
  rfpDeadline?: string;
  // Business details
  businessName?: string;
  businessEmail?: string;
}

// Skeleton Loading Component for Submitted Proposals Screen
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
        <SkeletonBox width={150} height={24} />
        <SkeletonBox width={100} height={16} />
      </View>

      {/* Stats Section Skeleton */}
      <View style={skeletonStyles.statsContainer}>
        <View style={skeletonStyles.statCard}>
          <SkeletonBox width={30} height={30} style={{ borderRadius: 15, marginBottom: 8 }} />
          <SkeletonBox width={40} height={20} style={{ marginBottom: 4 }} />
          <SkeletonBox width={60} height={12} />
        </View>
        <View style={skeletonStyles.statCard}>
          <SkeletonBox width={30} height={30} style={{ borderRadius: 15, marginBottom: 8 }} />
          <SkeletonBox width={35} height={20} style={{ marginBottom: 4 }} />
          <SkeletonBox width={70} height={12} />
        </View>
        <View style={skeletonStyles.statCard}>
          <SkeletonBox width={30} height={30} style={{ borderRadius: 15, marginBottom: 8 }} />
          <SkeletonBox width={45} height={20} style={{ marginBottom: 4 }} />
          <SkeletonBox width={80} height={12} />
        </View>
      </View>

      {/* Proposal Cards Skeleton */}
      <ScrollView style={skeletonStyles.scrollView}>
        {[1, 2, 3, 4, 5].map((index) => (
          <View key={index} style={skeletonStyles.proposalCard}>
            <View style={skeletonStyles.proposalHeader}>
              <SkeletonBox width="70%" height={18} style={{ marginBottom: 8 }} />
              <SkeletonBox width={80} height={24} style={{ borderRadius: 12 }} />
            </View>
            
            <View style={skeletonStyles.proposalContent}>
              <SkeletonBox width="90%" height={14} style={{ marginBottom: 4 }} />
              <SkeletonBox width="75%" height={14} style={{ marginBottom: 8 }} />
              <SkeletonBox width="60%" height={14} style={{ marginBottom: 12 }} />
            </View>

            <View style={skeletonStyles.proposalMeta}>
              <SkeletonBox width={120} height={12} style={{ marginBottom: 4 }} />
              <SkeletonBox width={100} height={12} style={{ marginBottom: 4 }} />
              <SkeletonBox width={90} height={12} />
            </View>
            
            {/* Action Buttons Skeleton */}
            <View style={skeletonStyles.actionsRow}>
              <SkeletonBox width={80} height={32} style={{ borderRadius: 16, marginRight: 8 }} />
              <SkeletonBox width={90} height={32} style={{ borderRadius: 16 }} />
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
};

const SubmittedProposalsScreen = ({ navigation }: any) => {
  const { user } = useAuth();
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [displayedProposals, setDisplayedProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    shortlisted: 0,
    rejected: 0,
    contractsActive: 0,
    completed: 0,
  });

  useEffect(() => {
    loadProposals();
  }, []);

  const loadProposals = async () => {
    try {
      if (!user) {
        console.log('No user found');
        return;
      }
      
      console.log('Loading proposals for user:', user.email);
      const token = await user.getIdToken();
      console.log('Token length:', token?.length);
      
      const response = await fetch(`${API_BASE_URL}/api/proposals/my-proposals-detailed`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      console.log('Response status:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log('Received proposals data:', Array.isArray(data) ? data.length : 'undefined', 'proposals');
        console.log('First proposal sample:', Array.isArray(data) ? data[0] : 'no data');
        
        // Handle undefined or non-array responses
        const proposalsArray = Array.isArray(data) ? data : [];
        setProposals(proposalsArray);
        
        // Initialize with first 3 proposals
        setDisplayedProposals(proposalsArray.slice(0, 3));
        setCurrentPage(0);
        
        // Calculate stats using finalStatus for accurate counts
        const stats = {
          total: proposalsArray.length,
          pending: proposalsArray.filter((p: Proposal) => p.finalStatus === 'Pending').length,
          shortlisted: proposalsArray.filter((p: Proposal) => p.finalStatus === 'Shortlisted').length,
          rejected: proposalsArray.filter((p: Proposal) => p.finalStatus === 'Rejected').length,
          // Add new status counts
          contractsActive: proposalsArray.filter((p: Proposal) => 
            p.finalStatus === 'Contract Sent' || 
            p.finalStatus === 'Contract Accepted' || 
            p.finalStatus === 'Deliverable Approved'
          ).length,
          completed: proposalsArray.filter((p: Proposal) => p.finalStatus === 'Contract Completed').length,
        };
        console.log('Calculated stats:', stats);
        setStats(stats);
      } else {
        const errorText = await response.text();
        console.error('Failed to load proposals:', response.status, errorText);
        Alert.alert('Error', `Failed to load your proposals: ${response.status}`);
      }
    } catch (error) {
      console.error('Error loading proposals:', error);
      Alert.alert('Error', 'Failed to load your proposals');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadMore = () => {
    if (loadingMore || displayedProposals.length >= proposals.length) {
      return; // Already loading or no more data
    }

    setLoadingMore(true);
    
    setTimeout(() => {
      const currentLength = displayedProposals.length;
      const itemsToLoad = 5; // Load 5 more items
      const newProposals = proposals.slice(currentLength, currentLength + itemsToLoad);
      
      console.log(`Loading more: current ${currentLength}, loading ${newProposals.length} more, total ${proposals.length}`);
      
      setDisplayedProposals(prev => [...prev, ...newProposals]);
      setCurrentPage(prev => prev + 1);
      setLoadingMore(false);
    }, 500); // Small delay for better UX
  };

  const onRefresh = () => {
    setRefreshing(true);
    setCurrentPage(0);
    setDisplayedProposals([]);
    loadProposals();
  };

  const openSampleWork = async (url: string) => {
    try {
      // Validate URL format
      if (!url || !url.startsWith('http')) {
        Alert.alert('Invalid URL', 'The sample work link appears to be invalid.');
        return;
      }
      
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert('Cannot open URL', 'Unable to open this link.');
      }
    } catch (error) {
      console.error('Error opening URL:', error);
      Alert.alert('Error', 'Failed to open the link.');
    }
  };

  const handleScroll = (event: any) => {
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    const paddingToBottom = 20;
    const isCloseToBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height - paddingToBottom;
    
    console.log('Scroll Debug:', {
      scrollY: contentOffset.y,
      contentHeight: contentSize.height,
      layoutHeight: layoutMeasurement.height,
      isCloseToBottom,
      displayedCount: displayedProposals.length,
      totalCount: proposals.length,
      loadingMore
    });
    
    if (isCloseToBottom && !loadingMore && displayedProposals.length < proposals.length) {
      console.log('🔄 Triggering loadMore from scroll');
      loadMore();
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending': return '#f59e0b';
      case 'shortlisted': return '#10b981';
      case 'rejected': return '#ef4444';
      case 'contract completed': return '#16a34a';
      case 'contract accepted': return '#0ea5e9';
      case 'contract sent': return '#8b5cf6';
      case 'contract draft': return '#f97316';
      case 'deliverable approved': return '#059669';
      default: return '#6b7280';
    }
  };

  const getStatusBadge = (status: string) => {
    const color = getStatusColor(status);
    return (
      <View style={[styles.statusBadge, { backgroundColor: color + '20' }]}>
        <Text style={[styles.statusText, { color }]}>
          {status.charAt(0).toUpperCase() + status.slice(1)}
        </Text>
      </View>
    );
  };

  if (loading) {
    return <SkeletonLoader />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar 
        barStyle="dark-content" 
        backgroundColor="#ffffff" 
        translucent={false}
      />
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#374151" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Submitted Proposals</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Stats Cards */}
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <MaterialCommunityIcons name="file-document-multiple" size={20} color="#dc2626" />
          <Text style={styles.statNumber}>{stats.total}</Text>
          <Text style={styles.statLabel}>Total</Text>
        </View>
        <View style={styles.statCard}>
          <MaterialCommunityIcons name="clock-outline" size={20} color="#f59e0b" />
          <Text style={styles.statNumber}>{stats.pending}</Text>
          <Text style={styles.statLabel}>Pending</Text>
        </View>
        <View style={styles.statCard}>
          <MaterialCommunityIcons name="handshake" size={20} color="#8b5cf6" />
          <Text style={styles.statNumber}>{stats.contractsActive}</Text>
          <Text style={styles.statLabel}>Active</Text>
        </View>
        <View style={styles.statCard}>
          <MaterialCommunityIcons name="check-circle" size={20} color="#10b981" />
          <Text style={styles.statNumber}>{stats.completed}</Text>
          <Text style={styles.statLabel}>Completed</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={styles.scrollContent}
        onScroll={handleScroll}
        scrollEventThrottle={100}
      >
        {displayedProposals.length === 0 && !loading ? (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="file-document-outline" size={64} color="#d1d5db" />
            <Text style={styles.emptyTitle}>No Proposals Yet</Text>
            <Text style={styles.emptySubtitle}>
              You haven't submitted any proposals yet. Browse RFPs to get started!
            </Text>
            <TouchableOpacity
              style={styles.browseButton}
              onPress={() => navigation.navigate('Campaigns')}
            >
              <Text style={styles.browseButtonText}>Browse RFPs</Text>
            </TouchableOpacity>
          </View>
        ) : (
          displayedProposals.map((proposal, proposalIndex) => (
            <View key={`proposal-${proposal.id}-${proposalIndex}`} style={styles.proposalCard}>
              {/* RFP Title and Status */}
              <View style={styles.proposalHeader}>
                <Text style={styles.rfpTitle} numberOfLines={2}>
                  {proposal.rfpTitle || 'Campaign Title'}
                </Text>
                {getStatusBadge(proposal.finalStatus || proposal.status)}
              </View>

              {/* Business Info */}
              <View style={styles.businessInfo}>
                <MaterialCommunityIcons name="office-building" size={16} color="#6b7280" />
                <Text style={styles.businessName}>
                  {proposal.businessName || 'Business Name'}
                </Text>
              </View>

              {/* Proposal Details */}
              <View style={styles.proposalDetails}>
                <View style={styles.detailRow}>
                  <MaterialCommunityIcons name="currency-inr" size={16} color="#059669" />
                  <Text style={styles.detailLabel}>Your Quote:</Text>
                  <Text style={styles.detailValue}>₹{proposal.quotedPrice}</Text>
                </View>
                
                <View style={styles.detailRow}>
                  <MaterialCommunityIcons name="clock-outline" size={16} color="#f59e0b" />
                  <Text style={styles.detailLabel}>Delivery:</Text>
                  <Text style={styles.detailValue}>{proposal.deliveryTime}</Text>
                </View>

                <View style={styles.detailRow}>
                  <MaterialCommunityIcons name="calendar" size={16} color="#6b7280" />
                  <Text style={styles.detailLabel}>Submitted:</Text>
                  <Text style={styles.detailValue}>{formatDate(proposal.createdAt)}</Text>
                </View>
              </View>

              {/* Proposal Message */}
              <View style={styles.proposalMessage}>
                <Text style={styles.messageLabel}>Your Proposal:</Text>
                <Text style={styles.messageText} numberOfLines={3}>
                  {proposal.proposal}
                </Text>
              </View>

              {/* Deliverables */}
              {proposal.deliverables && proposal.deliverables.length > 0 && (
                <View style={styles.deliverables}>
                  <Text style={styles.deliverablesLabel}>Deliverables:</Text>
                  <View style={styles.deliverablesList}>
                    {proposal.deliverables.map((deliverable, index) => (
                      <View key={`deliverable-${proposal.id}-${index}`} style={styles.deliverableItem}>
                        <MaterialCommunityIcons name="check" size={14} color="#10b981" />
                        <Text style={styles.deliverableText}>{deliverable}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              {/* Sample Work URL */}
              {proposal.sampleWorkUrl && (
                <TouchableOpacity 
                  style={styles.sampleWork}
                  onPress={() => openSampleWork(proposal.sampleWorkUrl || '')}
                  activeOpacity={0.7}
                >
                  <MaterialCommunityIcons name="link" size={16} color="#3b82f6" />
                  <Text style={styles.sampleWorkLabel}>Sample Work:</Text>
                  <Text style={styles.sampleWorkUrl} numberOfLines={1}>
                    {proposal.sampleWorkUrl}
                  </Text>
                  <MaterialCommunityIcons name="open-in-new" size={14} color="#3b82f6" />
                </TouchableOpacity>
              )}
            </View>
          ))
        )}

        {/* Load More Indicator */}
        {loadingMore && (
          <View style={styles.loadMoreContainer}>
            <MaterialCommunityIcons name="loading" size={24} color="#dc2626" />
            <Text style={styles.loadMoreText}>Loading more proposals...</Text>
          </View>
        )}

        {/* Show "No more proposals" message when all are loaded */}
        {!loadingMore && displayedProposals.length > 0 && displayedProposals.length >= proposals.length && (
          <View style={styles.endContainer}>
            <Text style={styles.endText}>You've reached the end</Text>
          </View>
        )}

        {/* Bottom spacing */}
        <View style={styles.bottomSpacing} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
    marginTop: Platform.OS === 'android' ? 25 : 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'android' ? 14 : 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    minHeight: Platform.OS === 'android' ? 64 : 50,
    elevation: Platform.OS === 'android' ? 8 : 0,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    zIndex: 10,
  },
  headerTitle: {
    fontSize: Platform.OS === 'android' ? 20 : 18,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'center',
    flex: 1,
    marginHorizontal: 8,
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  statNumber: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginTop: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: 12,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 32,
  },
  browseButton: {
    backgroundColor: '#dc2626',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 24,
  },
  browseButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  proposalCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  proposalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  rfpTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginRight: 12,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  businessInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  businessName: {
    fontSize: 14,
    color: '#6b7280',
    marginLeft: 6,
  },
  proposalDetails: {
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  detailLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginLeft: 6,
    flex: 1,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  proposalMessage: {
    marginBottom: 12,
  },
  messageLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  messageText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  deliverables: {
    marginBottom: 12,
  },
  deliverablesLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 6,
  },
  deliverablesList: {
    marginLeft: 8,
  },
  deliverableItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  deliverableText: {
    fontSize: 14,
    color: '#374151',
    marginLeft: 6,
  },
  sampleWork: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sampleWorkLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 6,
  },
  sampleWorkUrl: {
    fontSize: 14,
    color: '#3b82f6',
    marginLeft: 8,
    flex: 1,
    textDecorationLine: 'underline',
    fontWeight: '500',
  },
  bottomSpacing: {
    height: 100,
  },
  loadMoreContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
  },
  loadMoreText: {
    fontSize: 14,
    color: '#6b7280',
    marginLeft: 8,
  },
  endContainer: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  endText: {
    fontSize: 14,
    color: '#9ca3af',
    fontStyle: 'italic',
  },
});

// Skeleton Styles for Submitted Proposals Screen
const skeletonStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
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
    marginHorizontal: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  statCard: {
    alignItems: 'center',
    padding: 8,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 16,
  },
  proposalCard: {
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
  proposalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  proposalContent: {
    marginBottom: 12,
  },
  proposalMeta: {
    marginBottom: 16,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default SubmittedProposalsScreen;