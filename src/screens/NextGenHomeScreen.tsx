import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  Platform,
  Dimensions,
  TouchableOpacity,
  RefreshControl,
  Animated,
  ImageBackground,
} from 'react-native';
import {
  Surface,
  Avatar,
  Button,
  ProgressBar,
  ActivityIndicator,
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { NavigationProp } from '@react-navigation/native';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface NextGenHomeScreenProps {
  navigation: NavigationProp<any>;
}

interface UserStats {
  walletBalance: number;
  totalConnections: number;
  activeContracts: number;
  profileCompletion: number;
  unlockedRfps: number;
  totalProposals: number;
  successRate: number;
}

export default function NextGenHomeScreen({ navigation }: NextGenHomeScreenProps) {
  const { user, userProfile } = useAuth();
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pulseAnim] = useState(new Animated.Value(1));
  const [slideAnim] = useState(new Animated.Value(0));

  const fetchUserStats = async () => {
    if (!user) return;

    try {
      const token = await user.getIdToken();
      const response = await fetch('https://trendcollab.replit.app/api/dashboard/stats', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchUserStats();
    
    // Continuous pulse animation
    const pulse = () => {
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ]).start(() => pulse());
    };
    pulse();

    // Slide animation
    Animated.timing(slideAnim, {
      toValue: 1,
      duration: 1000,
      useNativeDriver: true,
    }).start();
  }, [user]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchUserStats();
  };

  const NextGenStatCard = ({ 
    title, 
    value, 
    icon, 
    color, 
    bgColor,
    trend,
    onPress 
  }: {
    title: string;
    value: string;
    icon: string;
    color: string;
    bgColor: string;
    trend?: string;
    onPress?: () => void;
  }) => (
    <TouchableOpacity onPress={onPress} style={[styles.nextGenStatCard, { backgroundColor: bgColor }]}>
      <View style={styles.statCardGlow} />
      <View style={styles.statCardContent}>
        <View style={styles.statCardHeader}>
          <View style={[styles.statIconContainer, { backgroundColor: color + '20' }]}>
            <MaterialCommunityIcons name={icon as any} size={28} color={color} />
          </View>
          {trend && (
            <View style={[styles.trendBadge, { backgroundColor: trend.includes('+') ? '#10b981' : '#ef4444' }]}>
              <MaterialCommunityIcons 
                name={trend.includes('+') ? 'trending-up' : 'trending-down'} 
                size={14} 
                color="#ffffff" 
              />
              <Text style={styles.trendText}>{trend}</Text>
            </View>
          )}
        </View>
        <Text style={[styles.statValue, { color }]}>{value}</Text>
        <Text style={styles.statTitle}>{title}</Text>
        <View style={[styles.statProgress, { backgroundColor: color + '20' }]}>
          <View style={[styles.statProgressFill, { backgroundColor: color, width: '70%' }]} />
        </View>
      </View>
    </TouchableOpacity>
  );

  const NextGenActionCard = ({ 
    title, 
    subtitle, 
    icon, 
    color,
    bgColor,
    onPress 
  }: {
    title: string;
    subtitle: string;
    icon: string;
    color: string;
    bgColor: string;
    onPress: () => void;
  }) => (
    <TouchableOpacity onPress={onPress} style={[styles.nextGenActionCard, { backgroundColor: bgColor }]}>
      <View style={[styles.actionCardAccent, { backgroundColor: color }]} />
      <View style={styles.actionCardContent}>
        <View style={[styles.actionIconContainer, { backgroundColor: color }]}>
          <MaterialCommunityIcons name={icon as any} size={32} color="#ffffff" />
        </View>
        <View style={styles.actionTextContainer}>
          <Text style={styles.actionTitle}>{title}</Text>
          <Text style={styles.actionSubtitle}>{subtitle}</Text>
        </View>
        <View style={[styles.actionArrow, { backgroundColor: color + '20' }]}>
          <MaterialCommunityIcons name="arrow-right" size={24} color={color} />
        </View>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Animated.View style={[styles.loadingSpinner, { transform: [{ scale: pulseAnim }] }]}>
          <ActivityIndicator size="large" color="#dc2626" />
        </Animated.View>
        <Text style={styles.loadingText}>Loading your dashboard...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#000000" translucent barStyle="light-content" />
      
      {/* Next-Gen Header */}
      <View style={styles.nextGenHeader}>
        <View style={styles.headerBackground} />
        <View style={styles.headerGradientOverlay} />
        <View style={styles.headerPattern} />
        
        <Animated.View style={[styles.headerContent, { 
          transform: [{ 
            translateY: slideAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [50, 0],
            })
          }]
        }]}>
          <View style={styles.userSection}>
            <View style={styles.userInfoContainer}>
              <Animated.View style={[styles.avatarContainer, { transform: [{ scale: pulseAnim }] }]}>
                <Avatar.Text
                  size={64}
                  label={userProfile?.displayName?.[0] || user?.email?.[0] || 'U'}
                  style={styles.userAvatar}
                  labelStyle={styles.avatarLabel}
                />
                <View style={styles.avatarGlow} />
                <View style={styles.onlineIndicator} />
              </Animated.View>
              <View style={styles.userDetails}>
                <Text style={styles.welcomeText}>Welcome back</Text>
                <Text style={styles.userName}>
                  {userProfile?.displayName || user?.email?.split('@')[0] || 'User'}
                </Text>
                <View style={styles.userBadge}>
                  <MaterialCommunityIcons name="star" size={16} color="#fbbf24" />
                  <Text style={styles.badgeText}>Premium Creator</Text>
                </View>
              </View>
            </View>
            
            <TouchableOpacity style={styles.notificationButton} onPress={() => navigation.navigate('Notifications')}>
              <MaterialCommunityIcons name="bell" size={24} color="#ffffff" />
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>3</Text>
              </View>
              <View style={styles.notificationPulse} />
            </TouchableOpacity>
          </View>

          {/* Next-Gen Wallet Card */}
          <View style={styles.walletSection}>
            <View style={styles.walletCard}>
              <View style={styles.walletCardGlow} />
              <View style={styles.walletContent}>
                <View style={styles.walletHeader}>
                  <View style={styles.walletIconContainer}>
                    <MaterialCommunityIcons name="wallet" size={32} color="#dc2626" />
                  </View>
                  <View style={styles.walletInfo}>
                    <Text style={styles.walletLabel}>Total Balance</Text>
                    <Text style={styles.walletBalance}>
                      ₹{stats?.walletBalance?.toLocaleString() || '0'}
                    </Text>
                  </View>
                  <View style={styles.walletTrend}>
                    <MaterialCommunityIcons name="trending-up" size={20} color="#10b981" />
                    <Text style={styles.walletTrendText}>+12%</Text>
                  </View>
                </View>
                <View style={styles.walletActions}>
                  <TouchableOpacity 
                    style={[styles.walletActionButton, styles.buyCoinsButton]}
                    onPress={() => navigation.navigate('Wallet')}
                  >
                    <MaterialCommunityIcons name="plus-circle" size={20} color="#ffffff" />
                    <Text style={styles.walletActionText}>Buy Coins</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.walletActionButton, styles.withdrawButton]}
                    onPress={() => navigation.navigate('Wallet')}
                  >
                    <MaterialCommunityIcons name="bank-transfer-out" size={20} color="#dc2626" />
                    <Text style={[styles.walletActionText, { color: '#dc2626' }]}>Withdraw</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>

          {/* Profile Completion */}
          {userProfile?.userType === 'creator' && stats && (
            <View style={styles.profileSection}>
              <View style={styles.profileCard}>
                <View style={styles.profileContent}>
                  <MaterialCommunityIcons name="account-check" size={24} color="#dc2626" />
                  <View style={styles.profileInfo}>
                    <Text style={styles.profileTitle}>Profile Completion</Text>
                    <Text style={styles.profilePercentage}>{stats.profileCompletion}% Complete</Text>
                  </View>
                  <TouchableOpacity style={styles.profileButton} onPress={() => navigation.navigate('Profile')}>
                    <Text style={styles.profileButtonText}>Complete</Text>
                  </TouchableOpacity>
                </View>
                <ProgressBar
                  progress={stats.profileCompletion / 100}
                  color="#dc2626"
                  style={styles.profileProgressBar}
                />
              </View>
            </View>
          )}
        </Animated.View>
      </View>

      {/* Next-Gen Content */}
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* AI Search Section */}
        <View style={styles.searchSection}>
          <TouchableOpacity 
            style={styles.searchContainer}
            onPress={() => navigation.navigate('Search')}
          >
            <View style={styles.searchCard}>
              <View style={styles.searchIconContainer}>
                <MaterialCommunityIcons name="robot" size={28} color="#dc2626" />
                <View style={styles.aiIndicator}>
                  <Text style={styles.aiText}>AI</Text>
                </View>
              </View>
              <View style={styles.searchInputContainer}>
                <Text style={styles.searchPlaceholder}>Search creators with AI intelligence...</Text>
                <Text style={styles.searchSubtext}>Try "beauty creators in Mumbai" or "tech reviewers"</Text>
              </View>
              <MaterialCommunityIcons name="star" size={24} color="#fbbf24" />
            </View>
          </TouchableOpacity>
        </View>

        {/* Next-Gen Stats Grid */}
        <View style={styles.statsSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Performance Dashboard</Text>
            <TouchableOpacity style={styles.viewAllButton}>
              <Text style={styles.viewAllText}>View All</Text>
              <MaterialCommunityIcons name="arrow-right" size={16} color="#dc2626" />
            </TouchableOpacity>
          </View>
          <View style={styles.statsGrid}>
            <NextGenStatCard
              title="Total Connections"
              value={stats?.totalConnections?.toString() || '0'}
              icon="account-group"
              color="#3b82f6"
              bgColor="#ffffff"
              trend="+12%"
              onPress={() => navigation.navigate('Connect')}
            />
            <NextGenStatCard
              title="Active Contracts"
              value={stats?.activeContracts?.toString() || '0'}
              icon="file-document-outline"
              color="#10b981"
              bgColor="#ffffff"
              trend="+8%"
              onPress={() => navigation.navigate('Contracts')}
            />
            <NextGenStatCard
              title="Success Rate"
              value={`${stats?.successRate || 0}%`}
              icon="chart-line"
              color="#f59e0b"
              bgColor="#ffffff"
              trend="+5%"
            />
            <NextGenStatCard
              title="Total Proposals"
              value={stats?.totalProposals?.toString() || '0'}
              icon="file-multiple-outline"
              color="#8b5cf6"
              bgColor="#ffffff"
              trend="+15%"
            />
          </View>
        </View>

        {/* Next-Gen Quick Actions */}
        <View style={styles.actionsSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Quick Actions</Text>
            <View style={styles.actionIndicator}>
              <Text style={styles.actionIndicatorText}>HOT</Text>
            </View>
          </View>
          <View style={styles.actionsContainer}>
            {userProfile?.userType === 'creator' ? (
              <>
                <NextGenActionCard
                  title="Browse Campaigns"
                  subtitle="Discover high-paying opportunities"
                  icon="briefcase-search-outline"
                  color="#ec4899"
                  bgColor="#ffffff"
                  onPress={() => navigation.navigate('Campaigns')}
                />
                <NextGenActionCard
                  title="My Proposals"
                  subtitle="Track submission status"
                  icon="file-send-outline"
                  color="#06b6d4"
                  bgColor="#ffffff"
                  onPress={() => navigation.navigate('Proposals')}
                />
                <NextGenActionCard
                  title="Earnings Analytics"
                  subtitle="View detailed performance metrics"
                  icon="chart-box-outline"
                  color="#84cc16"
                  bgColor="#ffffff"
                  onPress={() => navigation.navigate('Analytics')}
                />
              </>
            ) : (
              <>
                <NextGenActionCard
                  title="Find Creators"
                  subtitle="AI-powered talent discovery"
                  icon="account-search-outline"
                  color="#ec4899"
                  bgColor="#ffffff"
                  onPress={() => navigation.navigate('Search')}
                />
                <NextGenActionCard
                  title="Post Campaign"
                  subtitle="Create new RFP instantly"
                  icon="plus-circle-outline"
                  color="#06b6d4"
                  bgColor="#ffffff"
                  onPress={() => navigation.navigate('PostRFP')}
                />
                <NextGenActionCard
                  title="Campaign Analytics"
                  subtitle="Track project performance"
                  icon="chart-timeline-variant"
                  color="#84cc16"
                  bgColor="#ffffff"
                  onPress={() => navigation.navigate('Analytics')}
                />
              </>
            )}
          </View>
        </View>

        <View style={styles.bottomSpacing} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000000',
  },
  loadingSpinner: {
    marginBottom: 20,
  },
  loadingText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  nextGenHeader: {
    height: screenHeight * 0.6,
    position: 'relative',
    overflow: 'hidden',
  },
  headerBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#000000',
  },
  headerGradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(220, 38, 38, 0.9)',
  },
  headerPattern: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.1,
    backgroundColor: 'transparent',
  },
  headerContent: {
    flex: 1,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingHorizontal: 24,
    paddingBottom: 32,
    justifyContent: 'space-between',
  },
  userSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  userInfoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 20,
  },
  userAvatar: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 4,
    borderColor: '#ffffff',
  },
  avatarLabel: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 24,
  },
  avatarGlow: {
    position: 'absolute',
    top: -8,
    left: -8,
    right: -8,
    bottom: -8,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    zIndex: -1,
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#10b981',
    borderWidth: 3,
    borderColor: '#ffffff',
  },
  userDetails: {
    flex: 1,
  },
  welcomeText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '500',
    marginBottom: 4,
  },
  userName: {
    fontSize: 28,
    color: '#ffffff',
    fontWeight: '800',
    marginBottom: 8,
  },
  userBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(251, 191, 36, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'flex-start',
    gap: 6,
  },
  badgeText: {
    color: '#fbbf24',
    fontSize: 14,
    fontWeight: '600',
  },
  notificationButton: {
    position: 'relative',
    padding: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 28,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  notificationBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#dc2626',
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#ffffff',
  },
  notificationBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  notificationPulse: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(220, 38, 38, 0.3)',
    zIndex: -1,
  },
  walletSection: {
    marginVertical: 24,
  },
  walletCard: {
    position: 'relative',
    backgroundColor: '#ffffff',
    borderRadius: 24,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  walletCardGlow: {
    position: 'absolute',
    top: -2,
    left: -2,
    right: -2,
    bottom: -2,
    borderRadius: 26,
    backgroundColor: 'rgba(220, 38, 38, 0.1)',
    zIndex: -1,
  },
  walletContent: {
    padding: 24,
  },
  walletHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  walletIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(220, 38, 38, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  walletInfo: {
    flex: 1,
  },
  walletLabel: {
    fontSize: 16,
    color: '#6b7280',
    fontWeight: '600',
    marginBottom: 4,
  },
  walletBalance: {
    fontSize: 32,
    color: '#111827',
    fontWeight: '800',
  },
  walletTrend: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    gap: 4,
  },
  walletTrendText: {
    color: '#10b981',
    fontSize: 14,
    fontWeight: '700',
  },
  walletActions: {
    flexDirection: 'row',
    gap: 12,
  },
  walletActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 20,
    gap: 8,
  },
  buyCoinsButton: {
    backgroundColor: '#dc2626',
  },
  withdrawButton: {
    backgroundColor: 'rgba(220, 38, 38, 0.1)',
    borderWidth: 2,
    borderColor: '#dc2626',
  },
  walletActionText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  profileSection: {
    marginTop: 16,
  },
  profileCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  profileContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  profileInfo: {
    flex: 1,
    marginLeft: 16,
  },
  profileTitle: {
    fontSize: 16,
    color: '#111827',
    fontWeight: '600',
    marginBottom: 4,
  },
  profilePercentage: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  profileButton: {
    backgroundColor: '#dc2626',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
  },
  profileButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  profileProgressBar: {
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(220, 38, 38, 0.1)',
  },
  content: {
    flex: 1,
    marginTop: -40,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  searchSection: {
    paddingHorizontal: 24,
    marginBottom: 32,
  },
  searchContainer: {
    borderRadius: 24,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
  },
  searchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderRadius: 24,
    gap: 16,
  },
  searchIconContainer: {
    position: 'relative',
  },
  aiIndicator: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#dc2626',
    borderRadius: 8,
    width: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  aiText: {
    color: '#ffffff',
    fontSize: 8,
    fontWeight: '700',
  },
  searchInputContainer: {
    flex: 1,
  },
  searchPlaceholder: {
    fontSize: 16,
    color: '#111827',
    fontWeight: '600',
    marginBottom: 4,
  },
  searchSubtext: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  statsSection: {
    paddingHorizontal: 24,
    marginBottom: 32,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111827',
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewAllText: {
    fontSize: 16,
    color: '#dc2626',
    fontWeight: '600',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  nextGenStatCard: {
    width: (screenWidth - 64) / 2,
    borderRadius: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    position: 'relative',
    overflow: 'hidden',
  },
  statCardGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: 'rgba(220, 38, 38, 0.3)',
  },
  statCardContent: {
    padding: 20,
  },
  statCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  trendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  trendText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  statValue: {
    fontSize: 32,
    fontWeight: '800',
    marginBottom: 8,
  },
  statTitle: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '600',
    marginBottom: 12,
  },
  statProgress: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  statProgressFill: {
    height: '100%',
    borderRadius: 2,
  },
  actionsSection: {
    paddingHorizontal: 24,
  },
  actionIndicator: {
    backgroundColor: '#dc2626',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  actionIndicatorText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  actionsContainer: {
    gap: 16,
  },
  nextGenActionCard: {
    borderRadius: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    position: 'relative',
    overflow: 'hidden',
  },
  actionCardAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: 4,
  },
  actionCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 24,
    paddingLeft: 32,
  },
  actionIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 20,
  },
  actionTextContainer: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
  },
  actionSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  actionArrow: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomSpacing: {
    height: 40,
  },
});