import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  StatusBar,
  Platform,
  AppState,
  Animated,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  Card,
  Title,
  Paragraph,
  Button,
  Surface,
  Avatar,
  IconButton,
  Chip,
  ProgressBar,
  Searchbar,
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { NavigationProp } from '@react-navigation/native';
import SmartLoadingIndicator from '../components/SmartLoadingIndicator';
import NotificationBanner from '../components/NotificationBanner';
import ConnectionHealthIndicator from '../components/ConnectionHealthIndicator';
import SmartCache, { CACHE_KEYS } from '../utils/SmartCache';
import { API_BASE_URL } from '../config/api';
import { PayUPaymentService } from '../services/payuPaymentService';

interface HomeScreenProps {
  navigation: NavigationProp<any>;
}

interface DashboardStats {
  totalCoins: number;
  connectionsUsed: number;
  proposalsReceived: number;
  campaignsCreated: number;
  rfpsUnlocked: number;
  activeContracts: number;
}

interface ProfileCompletion {
  score: number;
  missingFields: string[];
  totalFields: number;
  completedFields: number;
}

export default function HomeScreen({ navigation }: HomeScreenProps) {
  const { user, userProfile, logout } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [profileCompletion, setProfileCompletion] = useState<ProfileCompletion | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isBusinessUser, setIsBusinessUser] = useState(false);
  const [lastRefreshTime, setLastRefreshTime] = useState(Date.now());
  const [notification, setNotification] = useState<{
    type: 'success' | 'error' | 'info' | 'warning';
    message: string;
    visible: boolean;
    actionText?: string;
    onActionPress?: () => void;
  } | null>(null);
  const [isConnected, setIsConnected] = useState(true);
  const [isDataSyncing, setIsDataSyncing] = useState(false);
  const [lastNotificationCheck, setLastNotificationCheck] = useState(0);
  
  // Animated search placeholder
  const [currentPlaceholderIndex, setCurrentPlaceholderIndex] = useState(0);
  const placeholderAnimation = useRef(new Animated.Value(0)).current;
  const placeholders = [
    'Find UGC Creators',
    'Find Gujarati Creators', 
    'Find Meme Pages',
    'Find Fashion Influencers',
    'Find Tech Reviewers',
    'Find Food Bloggers'
  ];

  const fetchDashboardData = useCallback(async (showLoading = true, forceRefresh = false) => {
    if (!user) return;

    if (showLoading) {
      setLoading(true);
    }

    // Set syncing state
    setIsDataSyncing(true);

    try {
      const token = await user.getIdToken();
      const userId = user.uid;
      
      console.log('📊 Fetching dashboard data...', { forceRefresh });
      
      // Test connectivity
      setIsConnected(true);
      
      // Try to get cached data first for instant loading (skip if force refresh)
      if (!forceRefresh) {
        const cachedStats = await SmartCache.get<DashboardStats>(CACHE_KEYS.DASHBOARD_STATS, userId);
        const cachedProfile = await SmartCache.get<ProfileCompletion>(CACHE_KEYS.PROFILE_COMPLETION, userId);
        
        if (cachedStats && !showLoading) {
          setStats(cachedStats);
          console.log('📊 Using cached dashboard stats');
        }
        
        if (cachedProfile && !showLoading) {
          setProfileCompletion(cachedProfile);
          console.log('📊 Using cached profile completion');
        }
      } else {
        // Clear cache if force refresh
        await SmartCache.invalidate(CACHE_KEYS.DASHBOARD_STATS, userId);
        await SmartCache.invalidate(CACHE_KEYS.PROFILE_COMPLETION, userId);
        console.log('📊 Cache cleared for force refresh');
      }
      
      // Fetch fresh data using stale-while-revalidate pattern
      const fetchStats = async () => {
        console.log('📊 [DEBUG] Calling dashboard stats API...');
        const statsResponse = await fetch(`${API_BASE_URL}/api/dashboard/stats`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        console.log('📊 [DEBUG] Dashboard stats response status:', statsResponse.status);
        if (statsResponse.ok) {
          const statsData = await statsResponse.json();
          console.log('📊 [DEBUG] Dashboard stats data received:', JSON.stringify(statsData, null, 2));
          await SmartCache.set(CACHE_KEYS.DASHBOARD_STATS, statsData, 5 * 60 * 1000, userId); // 5 min cache
          return statsData;
        }
        throw new Error('Failed to fetch stats');
      };

      const statsData = await SmartCache.getWithStaleWhileRevalidate(
        CACHE_KEYS.DASHBOARD_STATS,
        fetchStats,
        30000, // 30 seconds stale time
        userId
      );
      
      console.log('📊 [DEBUG] Setting stats state with data:', JSON.stringify(statsData, null, 2));
      setStats(statsData);
      console.log('📊 [DEBUG] Stats state updated successfully');

      // Fetch profile completion for creators
      if (userProfile?.user_type === 'creator') {
        const fetchProfileCompletion = async () => {
          const profileResponse = await fetch(`${API_BASE_URL}/api/profile/completion`, {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          });

          if (profileResponse.ok) {
            const profileData = await profileResponse.json();
            await SmartCache.set(CACHE_KEYS.PROFILE_COMPLETION, profileData, 10 * 60 * 1000, userId); // 10 min cache
            return profileData;
          }
          throw new Error('Failed to fetch profile completion');
        };

        const profileData = await SmartCache.getWithStaleWhileRevalidate(
          CACHE_KEYS.PROFILE_COMPLETION,
          fetchProfileCompletion,
          60000, // 1 minute stale time
          userId
        );
        
        setProfileCompletion(profileData);
      }
      
      // Show success notification on manual refresh
      if (refreshing) {
        setNotification({
          type: 'success',
          message: 'Dashboard updated successfully',
          visible: true,
        });
      }
      
      setLastRefreshTime(Date.now());
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      
      // Handle connection errors
      if (error.message.includes('network') || error.message.includes('fetch')) {
        setIsConnected(false);
        setNotification({
          type: 'error',
          message: 'Connection lost. Please check your internet connection.',
          visible: true,
          actionText: 'Retry',
          onActionPress: () => {
            setNotification(null);
            fetchDashboardData();
          }
        });
      } else {
        setNotification({
          type: 'error',
          message: 'Failed to load dashboard data. Please try again.',
          visible: true,
          actionText: 'Retry',
          onActionPress: () => {
            setNotification(null);
            fetchDashboardData();
          }
        });
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
      setIsDataSyncing(false);
    }
  }, [user, userProfile, refreshing]);

  // Auto-refresh functionality
  useEffect(() => {
    const handleAppStateChange = (nextAppState: string) => {
      if (nextAppState === 'active') {
        // Refresh data when app becomes active
        fetchDashboardData(false);
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [fetchDashboardData]);

  // Check for recent notifications that might indicate wallet changes
  const checkForWalletUpdates = useCallback(async () => {
    if (!user) return false;
    
    try {
      const token = await user.getIdToken();
      const response = await fetch('https://trendcollab.replit.app/api/notifications', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      
      if (response.ok) {
        const notifications = await response.json();
        // Check for recent system notifications about coins
        const now = Date.now();
        const recentNotifications = notifications.filter((n: any) => {
          const notificationTime = new Date(n.timestamp || n.created_at).getTime();
          return (now - notificationTime) < 60000 && // Within last minute
                 (n.type === 'system' || n.title?.includes('Coins') || n.message?.includes('coin'));
        });
        
        if (recentNotifications.length > 0 && recentNotifications.length > lastNotificationCheck) {
          setLastNotificationCheck(recentNotifications.length);
          console.log('💰 New wallet-related notification detected, forcing refresh');
          return true;
        }
      }
    } catch (error) {
      console.error('Error checking notifications:', error);
    }
    return false;
  }, [user, lastNotificationCheck]);

  // Navigation focus listener for smart refresh
  useFocusEffect(
    useCallback(() => {
      const performFocusRefresh = async () => {
        console.log('🔄 Screen focused, checking for updates...');
        
        // Check for wallet updates from payment service
        const walletUpdateNeeded = await PayUPaymentService.checkWalletUpdateNeeded();
        
        if (walletUpdateNeeded) {
          console.log('💰 Wallet update needed - forcing immediate refresh');
          await PayUPaymentService.clearWalletUpdateFlag();
          // Force refresh with immediate wallet update
          fetchDashboardData(true, true);
          return;
        }
        
        // Check for notification-based wallet updates
        const shouldForceRefresh = await checkForWalletUpdates();
        
        if (shouldForceRefresh) {
          // Force refresh if wallet updates detected
          fetchDashboardData(true, true);
        } else {
          // Regular smart refresh
          smartRefresh();
        }
      };

      performFocusRefresh();
    }, [checkForWalletUpdates, smartRefresh, fetchDashboardData])
  );

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user, fetchDashboardData]);

  useEffect(() => {
    if (userProfile) {
      console.log('📊 [DEBUG] UserProfile:', JSON.stringify(userProfile, null, 2));
      console.log('📊 [DEBUG] UserType check:', userProfile.userType, userProfile.user_type);
      const businessCheck = userProfile.userType === 'business';
      console.log('📊 [DEBUG] Is business user:', businessCheck);
      setIsBusinessUser(businessCheck);
    }
  }, [userProfile]);

  // Animated placeholder effect
  useEffect(() => {
    console.log('🔄 [ANIMATED-SEARCH] Starting animation effect...');
    
    const animatePlaceholder = () => {
      console.log('🔄 [ANIMATED-SEARCH] Animating placeholder, current index:', currentPlaceholderIndex);
      
      // Slide up animation
      Animated.timing(placeholderAnimation, {
        toValue: -30,
        duration: 400,
        useNativeDriver: true,
      }).start(() => {
        // Change text
        setCurrentPlaceholderIndex((prevIndex) => {
          const nextIndex = (prevIndex + 1) % placeholders.length;
          console.log('🔄 [ANIMATED-SEARCH] Changing text to:', placeholders[nextIndex]);
          return nextIndex;
        });
        
        // Reset position to bottom and slide in
        placeholderAnimation.setValue(30);
        Animated.timing(placeholderAnimation, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }).start();
      });
    };

    const interval = setInterval(animatePlaceholder, 3000); // Change every 3 seconds
    console.log('🔄 [ANIMATED-SEARCH] Animation interval set, ID:', interval);
    
    return () => {
      console.log('🔄 [ANIMATED-SEARCH] Cleaning up animation interval');
      clearInterval(interval);
    };
  }, []);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    console.log('🔄 Pull-to-refresh triggered, forcing cache refresh...');
    fetchDashboardData(false, true); // Force refresh on pull-to-refresh
  }, [fetchDashboardData]);

  // Smart refresh logic - only refresh if data is older than 30 seconds
  const shouldRefresh = useCallback(() => {
    const REFRESH_THRESHOLD = 30000; // 30 seconds
    return Date.now() - lastRefreshTime > REFRESH_THRESHOLD;
  }, [lastRefreshTime]);

  const smartRefresh = useCallback(() => {
    if (shouldRefresh()) {
      fetchDashboardData(false);
    }
  }, [shouldRefresh, fetchDashboardData]);

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: logout },
      ]
    );
  };

  // Use the state variable instead of redefining
  const isCreatorUser = userProfile?.userType === 'creator';

  if (loading) {
    return (
      <SmartLoadingIndicator 
        message="Loading your dashboard..." 
        type="initial"
        showBackground={true}
      />
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#dc2626" barStyle="light-content" />
      
      {/* Connection Health Indicator */}
      <ConnectionHealthIndicator 
        isConnected={isConnected}
        isLoading={isDataSyncing}
        lastSync={lastRefreshTime}
        showSyncTime={true}
      />
      
      {/* Notification Banner */}
      {notification && (
        <NotificationBanner
          type={notification.type}
          message={notification.message}
          visible={notification.visible}
          onDismiss={() => setNotification(null)}
          actionText={notification.actionText}
          onActionPress={notification.onActionPress}
          duration={5000}
        />
      )}
      
      {/* Top Navigation Header */}
      <View style={styles.topNav}>
        <View style={styles.topNavContent}>
          <View style={styles.userSection}>
            <Avatar.Text
              size={50}
              label={userProfile?.display_name?.charAt(0) || user?.email?.charAt(0) || 'U'}
              style={styles.profileAvatar}
            />
            <View style={styles.userInfo}>
              <Text style={styles.userName}>
                {userProfile?.display_name || user?.email?.split('@')[0] || 'User'}
              </Text>
              <Text style={styles.userType}>
                {isBusinessUser ? 'Business' : 'Creator'}
              </Text>
              {isCreatorUser && profileCompletion && (
                <View style={styles.profileScoreContainer}>
                  <Text style={styles.profileScoreText}>
                    Profile Score: {profileCompletion.score}%
                  </Text>
                  <ProgressBar 
                    progress={profileCompletion.score / 100} 
                    color="#ffffff" 
                    style={styles.progressBar}
                  />
                </View>
              )}
            </View>
          </View>
          <View style={styles.topNavActions}>
            <IconButton
              icon="account-edit"
              size={20}
              iconColor="#ffffff"
              onPress={() => navigation.navigate('Profile')}
            />
            <IconButton
              icon="logout"
              size={20}
              iconColor="#ffffff"
              onPress={handleLogout}
            />
          </View>
        </View>
        
        {/* Complete Profile Button for creators */}
        {isCreatorUser && profileCompletion && profileCompletion.score < 100 && (
          <TouchableOpacity 
            style={styles.completeProfileButton}
            onPress={() => navigation.navigate('Profile')}
          >
            <MaterialCommunityIcons name="check-circle" size={16} color="#ffffff" />
            <Text style={styles.completeProfileText}>Complete Profile</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={handleRefresh}
            colors={['#dc2626']}
            tintColor="#dc2626"
            title="Pull to refresh"
            titleColor="#6b7280"
          />
        }
      >
        {/* AI Search Section */}
        <View style={styles.searchSection}>
          <Text style={styles.searchTitle}>Search Creator</Text>
          <View style={styles.animatedSearchContainer}>
            {!searchQuery && (
              <View style={styles.animatedPlaceholderContainer}>
                <Animated.Text 
                  style={[
                    styles.animatedPlaceholder,
                    {
                      transform: [{ translateY: placeholderAnimation }]
                    }
                  ]}
                >
                  {placeholders[currentPlaceholderIndex]}
                </Animated.Text>
              </View>
            )}
            <Searchbar
              placeholder="Find UGC Creators"
              onChangeText={setSearchQuery}
              value={searchQuery}
              style={styles.searchBar}
              inputStyle={styles.searchInput}
              iconColor="#dc2626"
              onSubmitEditing={() => {
                if (searchQuery.trim()) {
                  navigation.navigate('Search', { query: searchQuery });
                }
              }}
            />
          </View>
        </View>

        {/* Wallet Section */}
        <Card style={styles.walletCard}>
          <Card.Content style={styles.walletContent}>
            <View style={styles.walletHeader}>
              <MaterialCommunityIcons name="wallet" size={28} color="#dc2626" />
              <Text style={styles.walletTitle}>Wallet</Text>
              <IconButton
                icon={isDataSyncing ? "loading" : "refresh"}
                size={18}
                iconColor="#dc2626"
                disabled={isDataSyncing}
                onPress={() => {
                  console.log('💰 Manual wallet refresh triggered');
                  fetchDashboardData(false, true);
                }}
              />
            </View>
            <Text style={styles.coinBalance}>
              ₹{stats?.totalCoins || 0} Coins
            </Text>
            <View style={styles.walletActions}>
              <Button
                mode="contained"
                onPress={() => navigation.navigate('Wallet')}
                style={[styles.walletButton, styles.buyCoinsButton]}
                labelStyle={styles.buttonLabel}
                icon="plus"
              >
                Buy Coins
              </Button>
              <Button
                mode="outlined"
                onPress={() => navigation.navigate('Wallet')}
                style={[styles.walletButton, styles.withdrawButton]}
                labelStyle={[styles.buttonLabel, styles.withdrawButtonLabel]}
                icon="bank-transfer"
              >
                Withdraw
              </Button>
            </View>
          </Card.Content>
        </Card>

        {/* Dashboard Stats */}
        <View style={styles.statsContainer}>
          <Text style={styles.sectionTitle}>Dashboard</Text>
          <View style={styles.statsGrid}>
            {console.log('📊 [DEBUG] Rendering dashboard stats with data:', JSON.stringify(stats, null, 2))}
            {console.log('📊 [DEBUG] isBusinessUser:', isBusinessUser)}
            {isBusinessUser ? (
              <>
                <StatCard
                  icon="eye-outline"
                  title="Unlocked RFPs"
                  value={stats?.rfpsUnlocked || 0}
                  color="#10b981"
                  onPress={() => navigation.navigate('UnlockedRFPs')}
                />
                <StatCard
                  icon="account-multiple"
                  title="Connections"
                  value={stats?.connectionsUsed || 0}
                  color="#3b82f6"
                />
                <StatCard
                  icon="file-document"
                  title="Campaigns"
                  value={stats?.campaignsCreated || 0}
                  color="#f59e0b"
                />
              </>
            ) : (
              <>
                <StatCard
                  icon="eye-outline"
                  title="Unlocked RFPs"
                  value={stats?.rfpsUnlocked || 0}
                  color="#10b981"
                  onPress={() => navigation.navigate('UnlockedRFPs')}
                />
                <StatCard
                  icon="message-text-outline"
                  title="Proposals"
                  value={stats?.proposalsReceived || 0}
                  color="#3b82f6"
                />
                <StatCard
                  icon="handshake-outline"
                  title="Contracts"
                  value={stats?.activeContracts || 0}
                  color="#f59e0b"
                />
              </>
            )}
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.actionsContainer}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            {isBusinessUser ? (
              <>
                <ActionCard
                  icon="magnify"
                  title="Find Creators"
                  subtitle="Search & Connect"
                  onPress={() => navigation.navigate('Search')}
                  color="#dc2626"
                />
                <ActionCard
                  icon="broadcast"
                  title="Live RFPs"
                  subtitle="Browse Campaigns"
                  onPress={() => navigation.navigate('Campaigns')}
                  color="#7c3aed"
                />
                <ActionCard
                  icon="account-group"
                  title="My Connections"
                  subtitle="Manage Creators"
                  onPress={() => navigation.navigate('Connect')}
                  color="#059669"
                />
                <ActionCard
                  icon="gift"
                  title="Referrals"
                  subtitle="Earn Rewards"
                  onPress={() => navigation.navigate('Referrals')}
                  color="#ea580c"
                />
              </>
            ) : (
              <>
                <ActionCard
                  icon="broadcast"
                  title="Live RFPs"
                  subtitle="Find Campaigns"
                  onPress={() => navigation.navigate('Campaigns')}
                  color="#dc2626"
                />
                <ActionCard
                  icon="account-group"
                  title="My Connections"
                  subtitle="Network & Collaborate"
                  onPress={() => navigation.navigate('Connect')}
                  color="#7c3aed"
                />
                <ActionCard
                  icon="file-document-outline"
                  title="Contracts"
                  subtitle="Active Projects"
                  onPress={() => navigation.navigate('Contracts')}
                  color="#059669"
                />
                <ActionCard
                  icon="gift"
                  title="Referrals"
                  subtitle="Earn Rewards"
                  onPress={() => navigation.navigate('Referrals')}
                  color="#ea580c"
                />
              </>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

interface StatCardProps {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  title: string;
  value: number;
  color: string;
  onPress?: () => void;
}

function StatCard({ icon, title, value, color, onPress }: StatCardProps) {
  console.log(`📊 [DEBUG] StatCard rendered - Title: ${title}, Value: ${value}`);
  
  const CardContent = (
    <Card style={styles.statCard}>
      <Card.Content style={styles.statContent}>
        <MaterialCommunityIcons name={icon} size={24} color={color} />
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statTitle}>{title}</Text>
      </Card.Content>
    </Card>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress}>
        {CardContent}
      </TouchableOpacity>
    );
  }

  return CardContent;
}

interface ActionCardProps {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  title: string;
  subtitle: string;
  onPress: () => void;
  color: string;
}

function ActionCard({ icon, title, subtitle, onPress, color }: ActionCardProps) {
  return (
    <TouchableOpacity onPress={onPress}>
      <Card style={styles.actionCard}>
        <Card.Content style={styles.actionContent}>
          <MaterialCommunityIcons name={icon} size={32} color={color} />
          <Text style={styles.actionTitle}>{title}</Text>
          <Text style={styles.actionSubtitle}>{subtitle}</Text>
        </Card.Content>
      </Card>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100, // Space for bottom navigation
  },
  topNav: {
    backgroundColor: '#dc2626',
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingBottom: 16,
    paddingHorizontal: 16,
  },
  topNavContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  userSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  profileAvatar: {
    backgroundColor: '#ffffff',
    marginRight: 16,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 4,
  },
  userType: {
    fontSize: 14,
    color: '#fca5a5',
    marginBottom: 8,
  },
  profileScoreContainer: {
    flex: 1,
  },
  profileScoreText: {
    fontSize: 12,
    color: '#ffffff',
    marginBottom: 4,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#991b1b',
    borderRadius: 2,
  },
  topNavActions: {
    flexDirection: 'row',
  },
  completeProfileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginTop: 12,
    alignSelf: 'flex-start',
  },
  completeProfileText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 4,
  },
  searchSection: {
    padding: 16,
  },
  searchTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  searchBar: {
    elevation: 2,
    borderRadius: 12,
  },
  searchInput: {
    fontSize: 16,
  },
  animatedSearchContainer: {
    position: 'relative',
    height: 56, // Fixed height for proper positioning
  },
  animatedPlaceholderContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    paddingLeft: 48, // Account for search icon
    paddingRight: 16,
    zIndex: 10, // Higher z-index to appear above SearchBar
    overflow: 'hidden',
    pointerEvents: 'none',
  },
  animatedPlaceholder: {
    fontSize: 16,
    color: '#9ca3af',
    fontWeight: '400',
    backgroundColor: 'transparent',
  },
  walletCard: {
    margin: 16,
    marginTop: 8,
    borderRadius: 12,
    elevation: 2,
  },
  walletContent: {
    padding: 20,
  },
  walletHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  walletTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  coinBalance: {
    fontSize: 32,
    fontWeight: '700',
    color: '#dc2626',
    textAlign: 'center',
    marginBottom: 20,
  },
  walletActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  walletButton: {
    flex: 1,
    borderRadius: 8,
  },
  buyCoinsButton: {
    backgroundColor: '#dc2626',
  },
  withdrawButton: {
    borderColor: '#dc2626',
  },
  withdrawButtonLabel: {
    color: '#dc2626',
  },
  buttonLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  statsContainer: {
    margin: 16,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  statCard: {
    flex: 1,
    borderRadius: 12,
    elevation: 2,
  },
  statContent: {
    alignItems: 'center',
    padding: 16,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginTop: 8,
    marginBottom: 4,
  },
  statTitle: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
  },
  actionsContainer: {
    margin: 16,
    marginTop: 8,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  actionCard: {
    width: '48%',
    borderRadius: 12,
    elevation: 2,
    marginBottom: 12,
  },
  actionContent: {
    alignItems: 'center',
    padding: 16,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginTop: 8,
    marginBottom: 4,
    textAlign: 'center',
  },
  actionSubtitle: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
  },
});