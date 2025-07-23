import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  SafeAreaView,
  StatusBar,
  Alert,
  Animated,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config/api';

interface UnlockedRFP {
  id: number;
  title: string;
  description: string;
  budget: number;
  deadline: string;
  createdAt: string;
  businessName: string;
  businessEmail: string;
  businessWhatsapp?: string;
  campaignType: string;
  targetAudience: string;
  deliverables: string;
  unlockedAt: string;
  hasProposal?: boolean;
  isExpired?: boolean;
}

// Skeleton Loading Component
const SkeletonLoader = () => {
  const [shimmerAnim] = useState(new Animated.Value(0));

  useEffect(() => {
    const shimmer = () => {
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]).start(() => shimmer());
    };
    shimmer();
  }, [shimmerAnim]);

  const shimmerOpacity = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  const SkeletonBox = ({ width, height, style }: { width: number | string; height: number; style?: any }) => (
    <Animated.View
      style={[
        {
          width,
          height,
          backgroundColor: '#e5e7eb',
          borderRadius: 6,
          opacity: shimmerOpacity,
        },
        style,
      ]}
    />
  );

  return (
    <View style={skeletonStyles.container}>
      {/* Summary Card Skeleton */}
      <View style={skeletonStyles.summaryCard}>
        <View style={skeletonStyles.summaryHeader}>
          <SkeletonBox width={24} height={24} style={{ borderRadius: 12 }} />
          <SkeletonBox width={150} height={16} style={{ marginLeft: 8 }} />
        </View>
        <SkeletonBox width="80%" height={14} style={{ marginTop: 8 }} />
      </View>

      {/* Filter Buttons Skeleton */}
      <View style={skeletonStyles.filterContainer}>
        <SkeletonBox width="30%" height={36} style={{ borderRadius: 8 }} />
        <SkeletonBox width="30%" height={36} style={{ borderRadius: 8 }} />
        <SkeletonBox width="30%" height={36} style={{ borderRadius: 8 }} />
      </View>

      {/* RFP Cards Skeleton */}
      <View style={skeletonStyles.rfpsList}>
        {[1, 2, 3].map((index) => (
          <View key={index} style={skeletonStyles.rfpCard}>
            {/* Header Section */}
            <View style={skeletonStyles.rfpHeader}>
              <View style={skeletonStyles.rfpTitleSection}>
                <SkeletonBox width="90%" height={16} style={{ marginBottom: 6 }} />
                <View style={skeletonStyles.rfpMeta}>
                  <View style={skeletonStyles.metaItem}>
                    <SkeletonBox width={14} height={14} style={{ borderRadius: 7 }} />
                    <SkeletonBox width={80} height={12} style={{ marginLeft: 4 }} />
                  </View>
                  <View style={skeletonStyles.metaItem}>
                    <SkeletonBox width={14} height={14} style={{ borderRadius: 7 }} />
                    <SkeletonBox width={100} height={12} style={{ marginLeft: 4 }} />
                  </View>
                </View>
              </View>
              <SkeletonBox width={80} height={28} style={{ borderRadius: 6 }} />
            </View>

            {/* Description */}
            <SkeletonBox width="100%" height={14} style={{ marginBottom: 4 }} />
            <SkeletonBox width="70%" height={14} style={{ marginBottom: 12 }} />

            {/* Details */}
            <View style={skeletonStyles.rfpDetails}>
              <View style={skeletonStyles.detailItem}>
                <SkeletonBox width={16} height={16} style={{ borderRadius: 8 }} />
                <SkeletonBox width={60} height={12} style={{ marginLeft: 4 }} />
              </View>
              <View style={skeletonStyles.detailItem}>
                <SkeletonBox width={16} height={16} style={{ borderRadius: 8 }} />
                <SkeletonBox width={80} height={12} style={{ marginLeft: 4 }} />
              </View>
            </View>

            {/* Status Section */}
            <View style={skeletonStyles.unlockStatus}>
              <SkeletonBox width={80} height={20} style={{ borderRadius: 6 }} />
              <SkeletonBox width={60} height={12} />
            </View>

            {/* Action Indicator */}
            <View style={skeletonStyles.actionIndicator}>
              <SkeletonBox width={180} height={12} />
              <SkeletonBox width={20} height={20} style={{ borderRadius: 10 }} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

export default function UnlockedRFPsScreen({ navigation }: any) {
  const { user } = useAuth();
  const [unlockedRFPs, setUnlockedRFPs] = useState<UnlockedRFP[]>([]);
  const [filteredRFPs, setFilteredRFPs] = useState<UnlockedRFP[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'expired'>('all');

  const loadUnlockedRFPs = async (isRefresh = false) => {
    try {
      if (!isRefresh) setLoading(true);

      const token = await user?.getIdToken();
      if (!token) {
        Alert.alert('Error', 'Authentication required');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/api/rfps/unlocked`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Unlocked RFPs loaded:', data);
        setUnlockedRFPs(data || []);
        setFilteredRFPs(applyFilter(data || [], activeFilter));
      } else {
        const errorText = await response.text();
        console.error('Failed to load unlocked RFPs:', response.status, errorText);
        Alert.alert('Error', 'Failed to load unlocked RFPs');
      }
    } catch (error) {
      console.error('Error loading unlocked RFPs:', error);
      Alert.alert('Error', 'Network error occurred');
    } finally {
      setLoading(false);
      if (isRefresh) setRefreshing(false);
    }
  };

  useEffect(() => {
    loadUnlockedRFPs();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadUnlockedRFPs(true);
  };

  const handleViewRFP = (rfpId: number) => {
    navigation.navigate('RFPDetails', { rfpId });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatBudget = (amount: number) => {
    return `₹${amount.toLocaleString()}`;
  };

  const isExpired = (deadline: string) => {
    return new Date(deadline) < new Date();
  };

  const applyFilter = (rfps: UnlockedRFP[], filter: 'all' | 'active' | 'expired') => {
    switch (filter) {
      case 'active':
        return rfps.filter(rfp => !isExpired(rfp.deadline));
      case 'expired':
        return rfps.filter(rfp => isExpired(rfp.deadline));
      case 'all':
      default:
        return rfps;
    }
  };

  const handleFilterChange = (filter: 'all' | 'active' | 'expired') => {
    setActiveFilter(filter);
    setFilteredRFPs(applyFilter(unlockedRFPs, filter));
  };

  const getStatusBadge = (rfp: UnlockedRFP) => {
    if (isExpired(rfp.deadline)) {
      return {
        text: 'Expired',
        color: '#ef4444',
        backgroundColor: '#fee2e2',
        icon: 'clock-alert-outline'
      };
    }
    if (rfp.hasProposal) {
      return {
        text: 'Proposal Submitted',
        color: '#059669',
        backgroundColor: '#d1fae5',
        icon: 'check-circle-outline'
      };
    }
    return null;
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
        <ScrollView style={styles.scrollContainer}>
          <SkeletonLoader />
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      
      {/* Content */}
      <ScrollView
        style={styles.scrollContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#dc2626']}
            tintColor="#dc2626"
          />
        }
      >
        {/* Stats Summary */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <MaterialCommunityIcons name="file-document-outline" size={24} color="#dc2626" />
            <Text style={styles.summaryTitle}>Your Unlocked RFPs</Text>
          </View>
          <Text style={styles.summaryDescription}>
            {unlockedRFPs.length === 0 
              ? 'No RFPs unlocked yet' 
              : `You have unlocked campaigns available for proposals`
            }
          </Text>
        </View>

        {/* Filter Buttons */}
        {unlockedRFPs.length > 0 && (
          <View style={styles.filterContainer}>
            <TouchableOpacity
              style={[styles.filterButton, activeFilter === 'all' && styles.activeFilterButton]}
              onPress={() => handleFilterChange('all')}
            >
              <Text style={[styles.filterButtonText, activeFilter === 'all' && styles.activeFilterButtonText]}>
                All ({unlockedRFPs.length})
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.filterButton, activeFilter === 'active' && styles.activeFilterButton]}
              onPress={() => handleFilterChange('active')}
            >
              <Text style={[styles.filterButtonText, activeFilter === 'active' && styles.activeFilterButtonText]}>
                Active ({unlockedRFPs.filter(rfp => !isExpired(rfp.deadline)).length})
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.filterButton, activeFilter === 'expired' && styles.activeFilterButton]}
              onPress={() => handleFilterChange('expired')}
            >
              <Text style={[styles.filterButtonText, activeFilter === 'expired' && styles.activeFilterButtonText]}>
                Expired ({unlockedRFPs.filter(rfp => isExpired(rfp.deadline)).length})
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* RFPs List */}
        {filteredRFPs.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="file-document-outline" size={64} color="#d1d5db" />
            <Text style={styles.emptyTitle}>
              {unlockedRFPs.length === 0 ? 'No Unlocked RFPs' : 
               activeFilter === 'active' ? 'No Active RFPs' :
               activeFilter === 'expired' ? 'No Expired RFPs' : 'No RFPs Found'}
            </Text>
            <Text style={styles.emptyDescription}>
              {unlockedRFPs.length === 0 
                ? 'You haven\'t unlocked any RFPs yet. Browse available campaigns and unlock them to submit proposals.'
                : activeFilter === 'active' 
                ? 'You don\'t have any active RFPs. All your unlocked RFPs have expired.'
                : activeFilter === 'expired'
                ? 'You don\'t have any expired RFPs. All your unlocked RFPs are still active.'
                : 'No RFPs match the current filter.'
              }
            </Text>
            <TouchableOpacity 
              style={styles.browseButton}
              onPress={() => navigation.navigate('Campaigns')}
            >
              <MaterialCommunityIcons name="magnify" size={20} color="#ffffff" />
              <Text style={styles.browseButtonText}>Browse RFPs</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.rfpsList}>
            {filteredRFPs.map((rfp) => (
              <TouchableOpacity
                key={rfp.id}
                style={styles.rfpCard}
                onPress={() => handleViewRFP(rfp.id)}
              >
                {/* RFP Header */}
                <View style={styles.rfpHeader}>
                  <View style={styles.rfpTitleSection}>
                    <Text style={styles.rfpTitle} numberOfLines={2}>
                      {rfp.title}
                    </Text>
                    <View style={styles.rfpMeta}>
                      <View style={styles.metaItem}>
                        <MaterialCommunityIcons name="domain" size={14} color="#6b7280" />
                        <Text style={styles.metaText}>{rfp.businessName}</Text>
                      </View>
                      <View style={styles.metaItem}>
                        <MaterialCommunityIcons name="calendar" size={14} color="#6b7280" />
                        <Text style={styles.metaText}>Due: {formatDate(rfp.deadline)}</Text>
                      </View>
                    </View>
                  </View>
                  <View style={styles.budgetBadge}>
                    <Text style={styles.budgetText}>{formatBudget(rfp.budget)}</Text>
                  </View>
                </View>

                {/* RFP Description */}
                <Text style={styles.rfpDescription} numberOfLines={2}>
                  {rfp.description}
                </Text>

                {/* RFP Details */}
                <View style={styles.rfpDetails}>
                  <View style={styles.detailItem}>
                    <MaterialCommunityIcons name="tag" size={16} color="#dc2626" />
                    <Text style={styles.detailText}>{rfp.campaignType}</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <MaterialCommunityIcons name="account-group" size={16} color="#059669" />
                    <Text style={styles.detailText}>{rfp.targetAudience}</Text>
                  </View>
                </View>

                {/* Status Section */}
                <View style={styles.unlockStatus}>
                  {(() => {
                    const statusBadge = getStatusBadge(rfp);
                    if (statusBadge) {
                      return (
                        <View style={[styles.statusBadge, { backgroundColor: statusBadge.backgroundColor }]}>
                          <MaterialCommunityIcons name={statusBadge.icon as any} size={14} color={statusBadge.color} />
                          <Text style={[styles.statusText, { color: statusBadge.color }]}>{statusBadge.text}</Text>
                        </View>
                      );
                    } else {
                      return (
                        <View style={styles.unlockedBadge}>
                          <MaterialCommunityIcons name="lock-open" size={14} color="#059669" />
                          <Text style={styles.unlockedText}>Unlocked</Text>
                        </View>
                      );
                    }
                  })()}
                  <Text style={styles.unlockDate}>
                    {formatDate(rfp.unlockedAt)}
                  </Text>
                </View>

                {/* Action Indicator */}
                <View style={styles.actionIndicator}>
                  <Text style={styles.actionText}>Tap to view details & submit proposal</Text>
                  <MaterialCommunityIcons name="chevron-right" size={20} color="#9ca3af" />
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = {
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 20,
  },
  loadingText: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: 8,
  },
  scrollContainer: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  summaryCard: {
    margin: 16,
    padding: 20,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    marginBottom: 8,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#111827',
    marginLeft: 8,
  },
  summaryCount: {
    fontSize: 32,
    fontWeight: '700' as const,
    color: '#dc2626',
    marginBottom: 4,
  },
  summaryDescription: {
    fontSize: 14,
    color: '#6b7280',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 32,
    paddingVertical: 64,
    paddingBottom: 120, // Added to prevent overlap with bottom navigation
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600' as const,
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center' as const,
    lineHeight: 20,
    marginBottom: 24,
  },
  browseButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: '#dc2626',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  browseButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600' as const,
    marginLeft: 8,
  },
  rfpsList: {
    paddingHorizontal: 16,
    paddingBottom: 120, // Increased to prevent overlap with bottom navigation
  },
  rfpCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderLeftWidth: 4,
    borderLeftColor: '#dc2626',
  },
  rfpHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'flex-start' as const,
    marginBottom: 12,
  },
  rfpTitleSection: {
    flex: 1,
    marginRight: 12,
  },
  rfpTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#111827',
    marginBottom: 6,
  },
  rfpMeta: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 12,
  },
  metaItem: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  metaText: {
    fontSize: 12,
    color: '#6b7280',
    marginLeft: 4,
  },
  budgetBadge: {
    backgroundColor: '#fef3c7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  budgetText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: '#d97706',
  },
  rfpDescription: {
    fontSize: 14,
    color: '#4b5563',
    lineHeight: 20,
    marginBottom: 12,
  },
  rfpDetails: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 16,
    marginBottom: 12,
  },
  detailItem: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  detailText: {
    fontSize: 12,
    color: '#6b7280',
    marginLeft: 4,
  },
  unlockStatus: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  unlockedBadge: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: '#d1fae5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  unlockedText: {
    fontSize: 12,
    fontWeight: '500' as const,
    color: '#059669',
    marginLeft: 4,
  },
  statusBadge: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500' as const,
    marginLeft: 4,
  },
  unlockDate: {
    fontSize: 12,
    color: '#6b7280',
  },
  actionIndicator: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  actionText: {
    fontSize: 12,
    color: '#9ca3af',
    fontStyle: 'italic' as const,
  },
  filterContainer: {
    flexDirection: 'row' as const,
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
    gap: 8,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#f9fafb',
    alignItems: 'center' as const,
  },
  activeFilterButton: {
    backgroundColor: '#dc2626',
    borderColor: '#dc2626',
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '500' as const,
    color: '#6b7280',
  },
  activeFilterButtonText: {
    color: '#ffffff',
  },
};

const skeletonStyles = {
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  summaryCard: {
    margin: 16,
    padding: 20,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  filterContainer: {
    flexDirection: 'row' as const,
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
    gap: 8,
    justifyContent: 'space-between' as const,
  },
  rfpsList: {
    paddingHorizontal: 16,
    paddingBottom: 120,
  },
  rfpCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderLeftWidth: 4,
    borderLeftColor: '#e5e7eb',
  },
  rfpHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'flex-start' as const,
    marginBottom: 12,
  },
  rfpTitleSection: {
    flex: 1,
    marginRight: 12,
  },
  rfpMeta: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 12,
  },
  metaItem: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  rfpDetails: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 16,
    marginBottom: 12,
  },
  detailItem: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  unlockStatus: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  actionIndicator: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
};