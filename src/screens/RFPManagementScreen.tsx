import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
  SafeAreaView,
  StatusBar,
  FlatList,
  Platform,
  Animated,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config/api';

interface RFP {
  id: number;
  title: string;
  description: string;
  budget: string;
  deadline: string;
  campaign_type: string;
  status: string;
  created_at: string;
  proposals_count: number;
  average_budget?: number | null;
  is_expired: boolean;
}

const RFPManagementScreen = ({ navigation }: any) => {
  const { user } = useAuth();
  const [allRfps, setAllRfps] = useState<RFP[]>([]);
  const [displayedRfps, setDisplayedRfps] = useState<RFP[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 5;

  // Animation for skeleton loading
  const shimmerAnimation = useRef(new Animated.Value(0.3)).current;

  const fetchUserRFPs = async () => {
    try {
      if (!user) {
        console.log('No authenticated user');
        return;
      }

      const token = await user.getIdToken();
      if (!token) {
        console.log('No auth token available');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/api/my-rfps`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        // If user is not a business or has no RFPs, that's okay
        const errorText = await response.text();
        console.log('📝 RFP fetch response:', response.status, errorText);
        
        if (response.status === 403) {
          // User is not a business user - show empty state
          console.log('User is not a business user, showing empty state');
          setAllRfps([]);
          setDisplayedRfps([]);
        } else {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
      } else {
        const data = await response.json();
        console.log('📋 Fetched user RFPs:', data);
        setAllRfps(data || []);
        // Show first 5 items initially
        setDisplayedRfps((data || []).slice(0, ITEMS_PER_PAGE));
        setCurrentPage(1);
      }
    } catch (error) {
      console.error('❌ Error fetching RFPs:', error);
      // Don't show alert for 403 errors (non-business users)
      if (!error.message.includes('403')) {
        Alert.alert('Error', 'Failed to load your RFPs. Please try again.');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Load more RFPs when user scrolls to the end
  const loadMoreRfps = () => {
    if (loadingMore || displayedRfps.length >= allRfps.length) {
      return;
    }

    setLoadingMore(true);
    
    setTimeout(() => {
      const nextPage = currentPage + 1;
      const startIndex = 0;
      const endIndex = nextPage * ITEMS_PER_PAGE;
      const newDisplayedRfps = allRfps.slice(startIndex, endIndex);
      
      setDisplayedRfps(newDisplayedRfps);
      setCurrentPage(nextPage);
      setLoadingMore(false);
    }, 500); // Small delay for better UX
  };

  useEffect(() => {
    fetchUserRFPs();
    
    // Start shimmer animation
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
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchUserRFPs();
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'active':
        return '#10b981';
      case 'closed':
        return '#ef4444';
      case 'draft':
        return '#f59e0b';
      default:
        return '#6b7280';
    }
  };

  const getStatusBadge = (status: string) => (
    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(status) }]}>
      <Text style={styles.statusText}>{status?.toUpperCase() || 'DRAFT'}</Text>
    </View>
  );

  const renderRFPCard = (rfp: RFP) => (
    <TouchableOpacity
      key={rfp.id}
      style={styles.rfpCard}
      onPress={() => navigation.navigate('RFPDetails', { rfpId: rfp.id })}
    >
      <View style={styles.rfpHeader}>
        <Text style={styles.rfpTitle} numberOfLines={2}>
          {rfp.title}
        </Text>
        {getStatusBadge(rfp.status)}
      </View>

      <Text style={styles.rfpDescription} numberOfLines={3}>
        {rfp.description}
      </Text>

      <View style={styles.rfpMetrics}>
        <View style={styles.metricItem}>
          <MaterialCommunityIcons name="currency-inr" size={16} color="#6b7280" />
          <Text style={styles.metricText}>₹{rfp.budget}</Text>
        </View>

        <View style={styles.metricItem}>
          <MaterialCommunityIcons name="file-document" size={16} color="#6b7280" />
          <Text style={styles.metricText}>{rfp.proposals_count} proposals</Text>
        </View>

        <View style={styles.metricItem}>
          <MaterialCommunityIcons name="tag" size={16} color="#dc2626" />
          <Text style={styles.metricText}>{rfp.campaign_type}</Text>
        </View>
      </View>

      {/* Deadline and Created Date Row */}
      <View style={styles.dateInfoContainer}>
        <View style={styles.dateItem}>
          <MaterialCommunityIcons 
            name="calendar-clock" 
            size={14} 
            color={rfp.is_expired ? "#ef4444" : "#6b7280"} 
          />
          <Text style={[styles.dateText, rfp.is_expired && styles.expiredText]}>
            Deadline: {formatDate(rfp.deadline)}
          </Text>
        </View>
        <View style={styles.dateItem}>
          <MaterialCommunityIcons name="clock-outline" size={14} color="#6b7280" />
          <Text style={styles.dateText}>
            Created {formatDate(rfp.created_at)}
          </Text>
        </View>
      </View>

      {/* Average Budget Display */}
      {rfp.average_budget && rfp.proposals_count > 0 && (
        <View style={styles.averageBudgetContainer}>
          <MaterialCommunityIcons name="trending-up" size={14} color="#10b981" />
          <Text style={styles.averageBudgetText}>
            Avg. Proposal: ₹{rfp.average_budget.toLocaleString()}
          </Text>
        </View>
      )}

      {/* Expired indicator */}
      {rfp.is_expired && (
        <View style={styles.expiredBanner}>
          <MaterialCommunityIcons name="clock-alert" size={14} color="#ef4444" />
          <Text style={styles.expiredBannerText}>Expired</Text>
        </View>
      )}


      
      {/* Action Buttons */}
      <View style={styles.actionButtonsContainer}>
        <TouchableOpacity
          style={styles.viewProposalsButton}
          onPress={(e) => {
            e.stopPropagation();
            navigation.navigate('RFPProposals', { rfpId: rfp.id });
          }}
        >
          <MaterialCommunityIcons name="file-document-multiple" size={16} color="#fff" />
          <Text style={styles.viewProposalsButtonText}>
            View Proposals ({rfp.proposals_count})
          </Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <MaterialCommunityIcons name="clipboard-text-outline" size={80} color="#d1d5db" />
      <Text style={styles.emptyTitle}>No RFPs Posted Yet</Text>
      <Text style={styles.emptySubtitle}>
        Start by posting your first RFP to connect with creators
      </Text>
      <TouchableOpacity
        style={styles.postFirstButton}
        onPress={() => navigation.navigate('PostRFP')}
      >
        <MaterialCommunityIcons name="plus" size={20} color="#fff" />
        <Text style={styles.postFirstButtonText}>Post Your First RFP</Text>
      </TouchableOpacity>
    </View>
  );

  const renderSkeletonRFPCard = () => (
    <View style={skeletonStyles.rfpCard}>
      {/* Header Section */}
      <View style={skeletonStyles.cardHeader}>
        <View style={skeletonStyles.titleSection}>
          <Animated.View style={[skeletonStyles.titleBox, { opacity: shimmerAnimation }]} />
          <Animated.View style={[skeletonStyles.statusBox, { opacity: shimmerAnimation }]} />
        </View>
      </View>

      {/* Description */}
      <View style={skeletonStyles.descriptionSection}>
        <Animated.View style={[skeletonStyles.descriptionLine1, { opacity: shimmerAnimation }]} />
        <Animated.View style={[skeletonStyles.descriptionLine2, { opacity: shimmerAnimation }]} />
      </View>

      {/* Metrics Row */}
      <View style={skeletonStyles.metricsRow}>
        <Animated.View style={[skeletonStyles.metricBox, { opacity: shimmerAnimation }]} />
        <Animated.View style={[skeletonStyles.metricBox, { opacity: shimmerAnimation }]} />
        <Animated.View style={[skeletonStyles.metricBox, { opacity: shimmerAnimation }]} />
      </View>

      {/* Date Info */}
      <View style={skeletonStyles.dateRow}>
        <Animated.View style={[skeletonStyles.dateBox, { opacity: shimmerAnimation }]} />
        <Animated.View style={[skeletonStyles.dateBox, { opacity: shimmerAnimation }]} />
      </View>

      {/* Action Button */}
      <View style={skeletonStyles.actionSection}>
        <Animated.View style={[skeletonStyles.actionButton, { opacity: shimmerAnimation }]} />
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
          <Animated.View style={[skeletonStyles.headerTitle, { opacity: shimmerAnimation }]} />
          <Animated.View style={[skeletonStyles.headerSubtitle, { opacity: shimmerAnimation }]} />
        </View>

        {/* Stats Skeleton */}
        {renderSkeletonStats()}

        {/* RFP Cards Skeleton */}
        <ScrollView style={skeletonStyles.scrollView} contentContainerStyle={skeletonStyles.scrollContent}>
          {[1, 2, 3].map((_, index) => (
            <React.Fragment key={index}>
              {renderSkeletonRFPCard()}
            </React.Fragment>
          ))}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>

      {/* Stats Row */}
      {allRfps.length > 0 && (
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{allRfps.length}</Text>
            <Text style={styles.statLabel}>Total RFPs</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>
              {allRfps.filter(rfp => rfp.status?.toLowerCase() === 'active' && !rfp.is_expired).length}
            </Text>
            <Text style={styles.statLabel}>Active</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>
              {allRfps.filter(rfp => rfp.is_expired).length}
            </Text>
            <Text style={styles.statLabel}>Expired</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>
              {allRfps.reduce((total, rfp) => total + (rfp.proposals_count || 0), 0)}
            </Text>
            <Text style={styles.statLabel}>Proposals</Text>
          </View>
        </View>
      )}

      {/* RFPs List with Pagination */}
      {displayedRfps.length === 0 ? (
        renderEmptyState()
      ) : (
        <FlatList
          data={displayedRfps}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => renderRFPCard(item)}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          showsVerticalScrollIndicator={false}
          onEndReached={loadMoreRfps}
          onEndReachedThreshold={0.1}
          contentContainerStyle={styles.flatListContent}
          ListFooterComponent={() => 
            loadingMore ? (
              <View style={styles.loadingMoreContainer}>
                <ActivityIndicator size="small" color="#dc2626" />
                <Text style={styles.loadingMoreText}>Loading more RFPs...</Text>
              </View>
            ) : displayedRfps.length < allRfps.length ? (
              <View style={styles.loadMoreContainer}>
                <Text style={styles.loadMoreText}>
                  Showing {displayedRfps.length} of {allRfps.length} RFPs
                </Text>
              </View>
            ) : null
          }
        />
      )}

      {/* Floating Action Button */}
      {allRfps.length > 0 && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => navigation.navigate('PostRFP')}
        >
          <MaterialCommunityIcons name="plus" size={28} color="#fff" />
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },

  statsContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: '#dc2626',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  rfpsList: {
    padding: 16,
  },
  rfpCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  rfpHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  rfpTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginRight: 12,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#fff',
  },
  rfpDescription: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
    marginBottom: 16,
  },
  rfpMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  metricText: {
    fontSize: 12,
    color: '#6b7280',
    marginLeft: 4,
  },
  expiredText: {
    color: '#ef4444',
    fontWeight: '500',
  },
  averageBudgetContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f9ff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginTop: 8,
    marginBottom: 4,
  },
  averageBudgetText: {
    fontSize: 11,
    color: '#10b981',
    marginLeft: 4,
    fontWeight: '500',
  },
  expiredBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef2f2',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginTop: 4,
    marginBottom: 8,
  },
  expiredBannerText: {
    fontSize: 11,
    color: '#ef4444',
    marginLeft: 4,
    fontWeight: '600',
  },
  actionButtonsContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  viewProposalsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#dc2626',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  viewProposalsButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  rfpFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
    paddingTop: 12,
  },
  campaignType: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  campaignTypeText: {
    fontSize: 12,
    color: '#dc2626',
    marginLeft: 4,
    fontWeight: '500',
  },
  createdDate: {
    fontSize: 11,
    color: '#9ca3af',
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
    marginBottom: 24,
  },
  postFirstButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#dc2626',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  postFirstButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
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
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#dc2626',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
  },
  flatListContent: {
    paddingHorizontal: 16,
    paddingBottom: 100, // Extra space for bottom navigation
  },
  loadingMoreContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  loadingMoreText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  loadMoreContainer: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  loadMoreText: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  addButton: {
    padding: 8,
  },
  dateInfoContainer: {
    backgroundColor: '#f9fafb',
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginTop: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  dateItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  dateText: {
    fontSize: 12,
    color: '#6b7280',
    marginLeft: 6,
  },
});

// Skeleton Loading Styles
const skeletonStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    padding: 16,
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
  },
  headerTitle: {
    height: 24,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    marginBottom: 8,
    width: '60%',
  },
  headerSubtitle: {
    height: 16,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    width: '40%',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    elevation: 2,
  },
  statItem: {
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  rfpCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  cardHeader: {
    marginBottom: 12,
  },
  titleSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  titleBox: {
    height: 20,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    flex: 1,
    marginRight: 12,
  },
  statusBox: {
    height: 20,
    width: 60,
    backgroundColor: '#e5e7eb',
    borderRadius: 10,
  },
  descriptionSection: {
    marginBottom: 12,
  },
  descriptionLine1: {
    height: 14,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    marginBottom: 6,
    width: '100%',
  },
  descriptionLine2: {
    height: 14,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    width: '75%',
  },
  metricsRow: {
    flexDirection: 'row',
    marginBottom: 12,
    gap: 12,
  },
  metricBox: {
    height: 16,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    flex: 1,
  },
  dateRow: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 12,
  },
  dateBox: {
    height: 14,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    flex: 1,
  },
  actionSection: {
    marginTop: 8,
  },
  actionButton: {
    height: 36,
    backgroundColor: '#e5e7eb',
    borderRadius: 8,
  },
});

export default RFPManagementScreen;