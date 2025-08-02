import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
  TouchableOpacity,
  StatusBar,
  Platform,
  Animated,
} from 'react-native';
import {
  Card,
  Title,
  Text,
  Button,
  Chip,
  ActivityIndicator,
  Portal,
  Modal,
  Divider,
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { NavigationProp } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL, makeApiCall } from '../config/api';

interface CampaignsScreenProps {
  navigation: NavigationProp<any>;
}

interface RFP {
  id: number;
  title: string;
  description: string;
  budget: number;
  niche: string;
  location: string;
  language: string;
  campaignTypes: string[];
  deadline: string;
  hasViewed: boolean;
  viewCost: number;
}

interface WalletData {
  balance: number;
}

// Skeleton Loading Component for Browse RFP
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
    <View style={skeletonStyles.container}>
      {/* Header Skeleton */}
      <View style={skeletonStyles.headerSkeleton}>
        <View style={skeletonStyles.headerLeft}>
          <SkeletonBox width={180} height={24} style={{ marginBottom: 6 }} />
          <SkeletonBox width={140} height={16} />
        </View>
        <View style={skeletonStyles.headerRight}>
          <SkeletonBox width={40} height={40} style={{ borderRadius: 20, marginRight: 8 }} />
          <SkeletonBox width={60} height={32} style={{ borderRadius: 16 }} />
        </View>
      </View>

      {/* Campaign Cards Skeleton */}
      <View style={skeletonStyles.campaignsList}>
        {[1, 2, 3, 4].map((index) => (
          <View key={index} style={skeletonStyles.campaignCard}>
            {/* Card Header */}
            <View style={skeletonStyles.cardHeader}>
              <View style={skeletonStyles.cardTitleSection}>
                <SkeletonBox width="85%" height={20} style={{ marginBottom: 8 }} />
                <View style={skeletonStyles.cardMeta}>
                  <SkeletonBox width={100} height={14} style={{ marginRight: 12 }} />
                  <SkeletonBox width={80} height={14} />
                </View>
              </View>
              <SkeletonBox width={80} height={32} style={{ borderRadius: 16 }} />
            </View>

            {/* Card Description */}
            <View style={skeletonStyles.cardDescription}>
              <SkeletonBox width="100%" height={14} style={{ marginBottom: 4 }} />
              <SkeletonBox width="75%" height={14} style={{ marginBottom: 12 }} />
            </View>

            {/* Card Tags */}
            <View style={skeletonStyles.cardTags}>
              <SkeletonBox width={70} height={24} style={{ borderRadius: 12, marginRight: 8 }} />
              <SkeletonBox width={90} height={24} style={{ borderRadius: 12, marginRight: 8 }} />
              <SkeletonBox width={60} height={24} style={{ borderRadius: 12 }} />
            </View>

            {/* Card Details */}
            <View style={skeletonStyles.cardDetails}>
              <View style={skeletonStyles.detailRow}>
                <SkeletonBox width={16} height={16} style={{ borderRadius: 8 }} />
                <SkeletonBox width={80} height={14} style={{ marginLeft: 6 }} />
              </View>
              <View style={skeletonStyles.detailRow}>
                <SkeletonBox width={16} height={16} style={{ borderRadius: 8 }} />
                <SkeletonBox width={100} height={14} style={{ marginLeft: 6 }} />
              </View>
            </View>

            {/* Card Action */}
            <View style={skeletonStyles.cardAction}>
              <SkeletonBox width="100%" height={44} style={{ borderRadius: 8 }} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

export default function CampaignsScreen({ navigation }: CampaignsScreenProps) {
  const { user } = useAuth();
  const [rfps, setRFPs] = useState<RFP[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [wallet, setWallet] = useState<WalletData>({ balance: 0 });
  const [selectedRFP, setSelectedRFP] = useState<RFP | null>(null);
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('');
  const [selectedNiche, setSelectedNiche] = useState('');
  const [languages] = useState(['Hindi', 'English', 'Marathi', 'Bengali', 'Tamil', 'Telugu', 'Gujarati', 'Kannada', 'Malayalam', 'Punjabi', 'Urdu', 'Odia']);
  const [niches] = useState(['Art & Design', 'Automotive', 'Beauty & Fashion', 'Comedy', 'Education', 'Entertainment', 'Finance & Investments', 'Fitness & Health', 'Food & Kitchen', 'Gaming', 'Lifestyle', 'Lifestyle & Living', 'News & Publishers', 'Parenting & Kids', 'Pets & Animals', 'Photography & Videography', 'Politics & Social', 'Social & politics', 'Sports', 'Tech Reviewer', 'Technology', 'Travel & Places', 'UGC Creator', '⁠Business & Startups', '⁠Celebs & Actors', '⁠Home & Decor']);

  const fetchRFPs = async (pageNum: number = 1, loadMore: boolean = false) => {
    if (!user) return;

    try {
      const token = await user.getIdToken();
      const params = new URLSearchParams({
        offset: ((pageNum - 1) * 10).toString(),
        limit: '10',
      });
      
      if (selectedLanguage) params.append('language', selectedLanguage);
      if (selectedNiche) params.append('niche', selectedNiche);

      console.log('[CAMPAIGNS-SCREEN] Fetching RFPs with filters:', {
        language: selectedLanguage,
        niche: selectedNiche,
        url: `${API_BASE_URL}/api/rfps?${params}`
      });

      const response = await makeApiCall(`/api/rfps?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch RFPs');
      }

      const data = await response.json();
      
      if (loadMore) {
        setRFPs(prev => [...prev, ...data.rfps || data]);
      } else {
        setRFPs(data.rfps || data);
      }
      
      // Check if there are more pages
      if (data.rfps) {
        setHasMore(data.rfps.length === 10);
      } else {
        setHasMore(data.length === 10);
      }
    } catch (error) {
      console.error('[CAMPAIGNS-SCREEN] Error fetching RFPs:', error);
      Alert.alert('Error', 'Failed to load campaigns');
    }
  };

  const fetchWallet = async () => {
    if (!user) return;

    try {
      const token = await user.getIdToken();
      const response = await makeApiCall('/api/wallets/balance', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch wallet');
      }

      const data = await response.json();
      setWallet(data);
    } catch (error) {
      console.error('[CAMPAIGNS-SCREEN] Error fetching wallet:', error);
    }
  };

  const loadData = async () => {
    setLoading(true);
    await Promise.all([fetchRFPs(1, false), fetchWallet()]);
    setLoading(false);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    setPage(1);
    setHasMore(true);
    await Promise.all([fetchRFPs(1, false), fetchWallet()]);
    setRefreshing(false);
  };

  const loadMore = async () => {
    if (!hasMore || isLoadingMore) return;
    
    setIsLoadingMore(true);
    const nextPage = page + 1;
    setPage(nextPage);
    await fetchRFPs(nextPage, true);
  };

  const handleScroll = (event: any) => {
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    const paddingToBottom = 20;
    
    if (layoutMeasurement.height + contentOffset.y >= contentSize.height - paddingToBottom) {
      loadMore();
    }
  };

  const applyFilters = async () => {
    setLoading(true);
    setPage(1);
    setHasMore(true);
    try {
      await fetchRFPs(1, false);
    } catch (error) {
      console.error('[CAMPAIGNS-SCREEN] Error applying filters:', error);
    } finally {
      setLoading(false);
    }
    setShowFilters(false);
  };

  const clearFilters = async () => {
    setSelectedLanguage('');
    setSelectedNiche('');
    setLoading(true);
    setPage(1);
    setHasMore(true);
    try {
      await fetchRFPs(1, false);
    } catch (error) {
      console.error('[CAMPAIGNS-SCREEN] Error clearing filters:', error);
    } finally {
      setLoading(false);
    }
    setShowFilters(false);
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const handleViewCampaign = (rfp: RFP) => {
    if (rfp.hasViewed) {
      // Navigate to campaign details page
      console.log('[CAMPAIGNS-SCREEN] Direct navigation to RFPDetails with rfpId:', rfp.id);
      navigation.navigate('RFPDetails', { rfpId: rfp.id });
      return;
    }

    setSelectedRFP(rfp);
    setShowUnlockModal(true);
  };

  const handleUnlockCampaign = async () => {
    if (!selectedRFP || !user) return;

    if (wallet.balance < 50) {
      Alert.alert(
        'Insufficient Coins',
        `You need 50 coins to unlock this RFP. You have ${wallet.balance} coins.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Buy Coins', onPress: () => {
            setShowUnlockModal(false);
            // Navigate to wallet/buy coins - we'll implement this later
            Alert.alert('Info', 'Redirecting to Buy Coins...');
          }}
        ]
      );
      return;
    }

    setUnlocking(true);

    try {
      const token = await user.getIdToken();
      const response = await makeApiCall('/api/rfps/unlock', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ rfpId: selectedRFP.id }),
      });

      if (!response.ok) {
        throw new Error('Failed to unlock campaign');
      }

      console.log('[CAMPAIGNS-SCREEN] Campaign unlocked successfully, navigating to RFP details');
      
      // Close modal first
      setShowUnlockModal(false);
      
      // Small delay to ensure modal is closed before navigation
      setTimeout(() => {
        console.log('[CAMPAIGNS-SCREEN] Navigating to RFPDetails with rfpId:', selectedRFP.id);
        navigation.navigate('RFPDetails', { rfpId: selectedRFP.id });
      }, 100);
      
      setSelectedRFP(null);
      
      // Refresh data to get updated status
      await loadData();
      
      Alert.alert('Success', 'Campaign unlocked successfully!');
    } catch (error) {
      console.error('[CAMPAIGNS-SCREEN] Error unlocking campaign:', error);
      Alert.alert('Error', 'Failed to unlock campaign');
    } finally {
      setUnlocking(false);
    }
  };

  const formatBudget = (budget: number) => {
    return `₹${budget.toLocaleString()}`;
  };

  const isDeadlinePassed = (deadline: string) => {
    return new Date() > new Date(deadline);
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar
          backgroundColor="#dc2626"
          barStyle="light-content"
          translucent={false}
        />
        <ScrollView style={styles.scrollView}>
          <SkeletonLoader />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar
        backgroundColor="#dc2626"
        barStyle="light-content"
        translucent={false}
      />
      
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Title style={styles.headerTitle}>Browse RFP</Title>
          <Text style={styles.headerSubtitle}>
            {rfps.length} opportunities available
          </Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity 
            style={styles.filterButton} 
            onPress={() => setShowFilters(true)}
          >
            <MaterialCommunityIcons name="filter-variant" size={20} color="#dc2626" />
          </TouchableOpacity>
          <View style={styles.walletBadge}>
            <MaterialCommunityIcons name="wallet" size={16} color="#dc2626" />
            <Text style={styles.walletText}>{wallet.balance}</Text>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollViewContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {rfps.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Card.Content style={styles.emptyContent}>
              <MaterialCommunityIcons name="briefcase-search" size={64} color="#dc2626" />
              <Title style={styles.emptyTitle}>No Campaigns Found</Title>
              <Text style={styles.emptyText}>
                Check back later for new opportunities
              </Text>
            </Card.Content>
          </Card>
        ) : (
          <View style={styles.rfpsList}>
            {rfps.map((rfp) => (
              <Card key={rfp.id} style={styles.rfpCard}>
                <Card.Content style={styles.rfpContent}>
                  {/* Header with title and lock status */}
                  <View style={styles.rfpHeader}>
                    <View style={styles.rfpTitleContainer}>
                      <Title style={styles.rfpTitle} numberOfLines={2}>
                        {rfp.title}
                      </Title>
                      <Chip
                        icon={rfp.hasViewed ? "eye" : "lock"}
                        style={[
                          styles.statusChip,
                          rfp.hasViewed ? styles.unlockedChip : styles.lockedChip
                        ]}
                        textStyle={[
                          styles.statusChipText,
                          rfp.hasViewed ? styles.unlockedChipText : styles.lockedChipText
                        ]}
                      >
                        {rfp.hasViewed ? 'Unlocked' : 'Locked'}
                      </Chip>
                    </View>
                  </View>

                  {/* Description */}
                  <Text style={styles.rfpDescription} numberOfLines={3}>
                    {rfp.description}
                  </Text>

                  {/* Tags */}
                  <View style={styles.tagsContainer}>
                    {rfp.campaignTypes && rfp.campaignTypes.length > 0 && (
                      <Chip style={styles.campaignTypeTag} textStyle={styles.campaignTypeTagText}>
                        {rfp.campaignTypes[0]}
                      </Chip>
                    )}
                    {rfp.niche && (
                      <Chip style={styles.tag} textStyle={styles.tagText}>
                        {rfp.niche}
                      </Chip>
                    )}
                    {rfp.location && (
                      <Chip style={styles.tag} textStyle={styles.tagText}>
                        📍 {rfp.location}
                      </Chip>
                    )}
                    {rfp.language && (
                      <Chip style={styles.tag} textStyle={styles.tagText}>
                        {rfp.language}
                      </Chip>
                    )}
                  </View>

                  {/* Stats */}
                  <View style={styles.statsContainer}>
                    <View style={styles.statItem}>
                      <MaterialCommunityIcons name="currency-inr" size={16} color="#059669" />
                      <Text style={styles.statText}>{formatBudget(rfp.budget)}</Text>
                    </View>
                    <View style={styles.statItem}>
                      <MaterialCommunityIcons name="calendar" size={16} color="#7c3aed" />
                      <Text style={[
                        styles.statText,
                        isDeadlinePassed(rfp.deadline) && styles.deadlinePassed
                      ]}>
                        {isDeadlinePassed(rfp.deadline) ? 'Expired' : 'Active'}
                      </Text>
                    </View>
                    {!rfp.hasViewed && (
                      <View style={styles.statItem}>
                        <MaterialCommunityIcons name="circle-multiple" size={16} color="#dc2626" />
                        <Text style={styles.statText}>50 coins</Text>
                      </View>
                    )}
                  </View>

                  {/* Action Button */}
                  <Button
                    mode={rfp.hasViewed ? "outlined" : "contained"}
                    style={[
                      styles.actionButton,
                      rfp.hasViewed ? styles.viewButton : styles.unlockButton
                    ]}
                    labelStyle={styles.actionButtonLabel}
                    onPress={() => handleViewCampaign(rfp)}
                    disabled={isDeadlinePassed(rfp.deadline)}
                  >
                    {isDeadlinePassed(rfp.deadline) 
                      ? 'Expired' 
                      : rfp.hasViewed 
                        ? 'View Details' 
                        : 'Unlock RFP'}
                  </Button>
                </Card.Content>
              </Card>
            ))}
          </View>
        )}
        
        {/* Load More Indicator */}
        {isLoadingMore && (
          <View style={styles.loadMoreContainer}>
            <ActivityIndicator size="small" color="#dc2626" />
            <Text style={styles.loadMoreText}>Loading more campaigns...</Text>
          </View>
        )}
      </ScrollView>

      {/* Unlock Modal */}
      <Portal>
        <Modal
          visible={showUnlockModal}
          onDismiss={() => setShowUnlockModal(false)}
          contentContainerStyle={styles.modalContainer}
        >
          <Card style={styles.modalCard}>
            <Card.Content style={styles.modalContent}>
              <View style={styles.modalIcon}>
                <MaterialCommunityIcons name="lock-open" size={48} color="#dc2626" />
              </View>
              
              <Title style={styles.modalTitle}>Unlock RFP</Title>
              <Text style={styles.modalDescription}>
                {selectedRFP?.title}
              </Text>
              
              <Divider style={styles.modalDivider} />
              
              <View style={styles.modalStats}>
                <View style={styles.modalStatItem}>
                  <Text style={styles.modalStatLabel}>Cost to unlock:</Text>
                  <Text style={styles.modalStatValue}>50 coins</Text>
                </View>
                <View style={styles.modalStatItem}>
                  <Text style={styles.modalStatLabel}>Your balance:</Text>
                  <Text style={styles.modalStatValue}>{wallet.balance} coins</Text>
                </View>
              </View>
              
              <View style={styles.modalButtons}>
                <Button
                  mode="outlined"
                  style={styles.modalCancelButton}
                  onPress={() => setShowUnlockModal(false)}
                  disabled={unlocking}
                >
                  Cancel
                </Button>
                <Button
                  mode="contained"
                  style={styles.modalUnlockButton}
                  onPress={handleUnlockCampaign}
                  loading={unlocking}
                  disabled={unlocking}
                >
                  {unlocking ? 'Unlocking...' : 'Unlock'}
                </Button>
              </View>
            </Card.Content>
          </Card>
        </Modal>

        {/* Filter Modal */}
        <Modal
          visible={showFilters}
          onDismiss={() => setShowFilters(false)}
          contentContainerStyle={styles.modalContainer}
        >
          <Card style={styles.modalCard}>
            <ScrollView style={styles.modalScrollView} showsVerticalScrollIndicator={false}>
              <Card.Content style={styles.modalContent}>
                <View style={styles.filterHeader}>
                  <Title style={styles.modalTitle}>Filter Campaigns</Title>
                  <TouchableOpacity onPress={() => setShowFilters(false)}>
                    <MaterialCommunityIcons name="close" size={24} color="#6b7280" />
                  </TouchableOpacity>
                </View>
              
              <Divider style={styles.modalDivider} />
              
              {/* Language Filter */}
              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>Language</Text>
                <View style={styles.filterOptions}>
                  {languages.map((lang) => (
                    <TouchableOpacity
                      key={lang}
                      style={[
                        styles.filterOption,
                        selectedLanguage === lang && styles.filterOptionSelected
                      ]}
                      onPress={() => setSelectedLanguage(selectedLanguage === lang ? '' : lang)}
                    >
                      <Text style={[
                        styles.filterOptionText,
                        selectedLanguage === lang && styles.filterOptionTextSelected
                      ]}>
                        {lang}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Niche Filter */}
              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>Niche</Text>
                <View style={styles.filterOptions}>
                  {niches.map((niche) => (
                    <TouchableOpacity
                      key={niche}
                      style={[
                        styles.filterOption,
                        selectedNiche === niche && styles.filterOptionSelected
                      ]}
                      onPress={() => setSelectedNiche(selectedNiche === niche ? '' : niche)}
                    >
                      <Text style={[
                        styles.filterOptionText,
                        selectedNiche === niche && styles.filterOptionTextSelected
                      ]}>
                        {niche}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              
              <View style={styles.modalButtons}>
                <Button
                  mode="outlined"
                  onPress={clearFilters}
                  style={[styles.modalButton, styles.cancelButton]}
                  labelStyle={styles.cancelButtonLabel}
                >
                  Clear Filters
                </Button>
                <Button
                  mode="contained"
                  onPress={applyFilters}
                  style={[styles.modalButton, styles.unlockButton]}
                  labelStyle={styles.actionButtonLabel}
                >
                  Apply Filters
                </Button>
              </View>
              </Card.Content>
            </ScrollView>
          </Card>
        </Modal>
      </Portal>
    </View>
  );
}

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
  header: {
    backgroundColor: '#dc2626',
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingBottom: 20,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  headerContent: {
    flex: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  filterButton: {
    backgroundColor: 'white',
    padding: 8,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  walletBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  walletText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#dc2626',
  },
  scrollView: {
    flex: 1,
  },
  scrollViewContent: {
    paddingBottom: 100, // Add bottom padding to prevent overlap with bottom navigation
  },
  emptyCard: {
    margin: 16,
    borderRadius: 16,
    elevation: 2,
  },
  emptyContent: {
    alignItems: 'center',
    padding: 32,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
  },
  rfpsList: {
    padding: 16,
    gap: 16,
  },
  rfpCard: {
    borderRadius: 16,
    elevation: 2,
    backgroundColor: 'white',
  },
  rfpContent: {
    padding: 16,
  },
  rfpHeader: {
    marginBottom: 12,
  },
  rfpTitleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  rfpTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    flex: 1,
    lineHeight: 24,
  },
  statusChip: {
    height: 32,
  },
  statusChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  unlockedChip: {
    backgroundColor: '#dcfce7',
  },
  unlockedChipText: {
    color: '#166534',
  },
  lockedChip: {
    backgroundColor: '#fee2e2',
  },
  lockedChipText: {
    color: '#991b1b',
  },
  rfpDescription: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
    marginBottom: 16,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  tag: {
    backgroundColor: '#f3f4f6',
    height: 28,
  },
  tagText: {
    fontSize: 10,
    color: '#374151',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  deadlinePassed: {
    color: '#dc2626',
  },
  actionButton: {
    borderRadius: 8,
    width: '100%',
    alignSelf: 'stretch',
  },
  actionButtonLabel: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  viewButton: {
    borderColor: '#dc2626',
  },
  unlockButton: {
    backgroundColor: '#dc2626',
  },
  modalContainer: {
    flex: 1,
    padding: 12,
    justifyContent: 'center',
  },
  modalCard: {
    borderRadius: 16,
    elevation: 8,
    maxHeight: Platform.OS === 'ios' ? '75%' : '90%',
    minHeight: Platform.OS === 'ios' ? 350 : 400,
  },
  modalScrollView: {
    maxHeight: Platform.OS === 'ios' ? 400 : 500,
  },
  modalContent: {
    padding: 16,
    alignItems: 'center',
  },
  modalIcon: {
    width: 80,
    height: 80,
    backgroundColor: '#fee2e2',
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8,
  },
  modalDescription: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 16,
  },
  modalDivider: {
    width: '100%',
    marginBottom: 16,
  },
  modalStats: {
    width: '100%',
    gap: 12,
    marginBottom: 24,
  },
  modalStatItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalStatLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  modalStatValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  modalCancelButton: {
    flex: 1,
    borderColor: '#d1d5db',
  },
  modalUnlockButton: {
    flex: 1,
    backgroundColor: '#dc2626',
  },
  loadMoreContainer: {
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  loadMoreText: {
    fontSize: 14,
    color: '#6b7280',
  },
  filterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 16,
  },
  filterSection: {
    width: '100%',
    marginBottom: 20,
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  filterOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: 'white',
  },
  filterOptionSelected: {
    backgroundColor: '#dc2626',
    borderColor: '#dc2626',
  },
  filterOptionText: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  filterOptionTextSelected: {
    color: 'white',
  },
  modalButton: {
    flex: 1,
  },
  cancelButton: {
    borderColor: '#d1d5db',
  },
  cancelButtonLabel: {
    color: '#6b7280',
  },
  campaignTypeTag: {
    backgroundColor: '#dc2626',
    marginBottom: 4,
    marginRight: 8,
  },
  campaignTypeTagText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 12,
  },
});

// Skeleton Loading Styles
const skeletonStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  headerSkeleton: {
    backgroundColor: '#dc2626',
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingBottom: 20,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  headerLeft: {
    flex: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  campaignsList: {
    padding: 16,
    gap: 16,
  },
  campaignCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  cardTitleSection: {
    flex: 1,
    marginRight: 12,
  },
  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardDescription: {
    marginBottom: 12,
  },
  cardTags: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  cardDetails: {
    marginBottom: 16,
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardAction: {
    marginTop: 8,
  },
});