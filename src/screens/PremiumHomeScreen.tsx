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
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface PremiumHomeScreenProps {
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

export default function PremiumHomeScreen({ navigation }: PremiumHomeScreenProps) {
  const { user, userProfile } = useAuth();
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(50));

  const fetchUserStats = async () => {
    if (!user) return;

    try {
      const token = await user.getIdToken();
      const response = await fetch('https://trendcollab.com/api/dashboard/stats', {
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
    
    // Entrance animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();
  }, [user]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchUserStats();
  };

  const PremiumStatCard = ({ 
    title, 
    value, 
    icon, 
    gradient, 
    trend,
    onPress 
  }: {
    title: string;
    value: string;
    icon: string;
    gradient: string[];
    trend?: string;
    onPress?: () => void;
  }) => (
    <TouchableOpacity onPress={onPress} style={styles.statCardContainer}>
      <LinearGradient colors={gradient} style={styles.statCard}>
        <BlurView intensity={20} style={styles.statCardBlur}>
          <View style={styles.statCardContent}>
            <View style={styles.statCardHeader}>
              <View style={[styles.statIconContainer, { backgroundColor: 'rgba(255, 255, 255, 0.2)' }]}>
                <MaterialCommunityIcons name={icon as any} size={24} color="#ffffff" />
              </View>
              {trend && (
                <View style={styles.trendContainer}>
                  <MaterialCommunityIcons 
                    name={trend.includes('+') ? 'trending-up' : 'trending-down'} 
                    size={16} 
                    color={trend.includes('+') ? '#10b981' : '#ef4444'} 
                  />
                  <Text style={[styles.trendText, { 
                    color: trend.includes('+') ? '#10b981' : '#ef4444' 
                  }]}>
                    {trend}
                  </Text>
                </View>
              )}
            </View>
            <Text style={styles.statValue}>{value}</Text>
            <Text style={styles.statTitle}>{title}</Text>
          </View>
        </BlurView>
      </LinearGradient>
    </TouchableOpacity>
  );

  const PremiumActionCard = ({ 
    title, 
    subtitle, 
    icon, 
    gradient, 
    onPress 
  }: {
    title: string;
    subtitle: string;
    icon: string;
    gradient: string[];
    onPress: () => void;
  }) => (
    <TouchableOpacity onPress={onPress} style={styles.actionCardContainer}>
      <LinearGradient colors={gradient} style={styles.actionCard}>
        <BlurView intensity={15} style={styles.actionCardBlur}>
          <View style={styles.actionCardContent}>
            <View style={styles.actionIconContainer}>
              <MaterialCommunityIcons name={icon as any} size={28} color="#ffffff" />
            </View>
            <View style={styles.actionTextContainer}>
              <Text style={styles.actionTitle}>{title}</Text>
              <Text style={styles.actionSubtitle}>{subtitle}</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={24} color="rgba(255, 255, 255, 0.7)" />
          </View>
        </BlurView>
      </LinearGradient>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#dc2626" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="transparent" translucent barStyle="light-content" />
      
      {/* Premium Header with Glass Morphism */}
      <ImageBackground
        source={{ uri: 'https://images.unsplash.com/photo-1557804506-669a67965ba0?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80' }}
        style={styles.headerBackground}
      >
        <LinearGradient
          colors={['rgba(220, 38, 38, 0.9)', 'rgba(239, 68, 68, 0.8)', 'rgba(248, 113, 113, 0.7)']}
          style={styles.headerGradient}
        >
          <BlurView intensity={30} style={styles.headerBlur}>
            <Animated.View style={[styles.headerContent, { 
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }]
            }]}>
              <View style={styles.userSection}>
                <View style={styles.userInfoContainer}>
                  <Avatar.Text
                    size={56}
                    label={userProfile?.displayName?.[0] || user?.email?.[0] || 'U'}
                    style={styles.userAvatar}
                    labelStyle={styles.avatarLabel}
                  />
                  <View style={styles.userDetails}>
                    <Text style={styles.welcomeText}>Welcome back,</Text>
                    <Text style={styles.userName}>
                      {userProfile?.displayName || user?.email?.split('@')[0] || 'User'}
                    </Text>
                    {userProfile?.userType === 'creator' && stats && (
                      <View style={styles.profileCompletionContainer}>
                        <Text style={styles.completionText}>
                          Profile {stats.profileCompletion}% complete
                        </Text>
                        <ProgressBar
                          progress={stats.profileCompletion / 100}
                          color="#fbbf24"
                          style={styles.progressBar}
                        />
                      </View>
                    )}
                  </View>
                </View>
                
                <TouchableOpacity style={styles.notificationButton}>
                  <MaterialCommunityIcons name="bell" size={24} color="#ffffff" />
                  <View style={styles.notificationBadge}>
                    <Text style={styles.badgeText}>3</Text>
                  </View>
                </TouchableOpacity>
              </View>

              {/* Premium Wallet Card */}
              <View style={styles.walletCardContainer}>
                <LinearGradient
                  colors={['rgba(255, 255, 255, 0.25)', 'rgba(255, 255, 255, 0.15)']}
                  style={styles.walletCard}
                >
                  <BlurView intensity={40} style={styles.walletBlur}>
                    <View style={styles.walletContent}>
                      <View style={styles.walletHeader}>
                        <MaterialCommunityIcons name="wallet" size={28} color="#ffffff" />
                        <Text style={styles.walletTitle}>Wallet Balance</Text>
                      </View>
                      <Text style={styles.walletBalance}>
                        ₹{stats?.walletBalance?.toLocaleString() || '0'}
                      </Text>
                      <View style={styles.walletActions}>
                        <TouchableOpacity 
                          style={styles.walletActionButton}
                          onPress={() => navigation.navigate('Wallet')}
                        >
                          <MaterialCommunityIcons name="plus" size={20} color="#ffffff" />
                          <Text style={styles.walletActionText}>Buy Coins</Text>
                        </TouchableOpacity>
                        <TouchableOpacity 
                          style={[styles.walletActionButton, styles.withdrawButton]}
                          onPress={() => navigation.navigate('Wallet')}
                        >
                          <MaterialCommunityIcons name="bank-transfer" size={20} color="#ffffff" />
                          <Text style={styles.walletActionText}>Withdraw</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </BlurView>
                </LinearGradient>
              </View>
            </Animated.View>
          </BlurView>
        </LinearGradient>
      </ImageBackground>

      {/* Premium Content */}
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
            <LinearGradient
              colors={['#ffffff', '#f8fafc']}
              style={styles.searchCard}
            >
              <MaterialCommunityIcons name="magnify" size={24} color="#9ca3af" />
              <Text style={styles.searchPlaceholder}>
                Search creators with AI...
              </Text>
              <MaterialCommunityIcons name="sparkles" size={20} color="#dc2626" />
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Premium Stats Grid */}
        <View style={styles.statsSection}>
          <Text style={styles.sectionTitle}>Dashboard Overview</Text>
          <View style={styles.statsGrid}>
            <PremiumStatCard
              title="Total Connections"
              value={stats?.totalConnections?.toString() || '0'}
              icon="account-group"
              gradient={['#3b82f6', '#1d4ed8']}
              trend="+12%"
              onPress={() => navigation.navigate('Connect')}
            />
            <PremiumStatCard
              title="Active Contracts"
              value={stats?.activeContracts?.toString() || '0'}
              icon="file-document"
              gradient={['#10b981', '#059669']}
              trend="+8%"
              onPress={() => navigation.navigate('Contracts')}
            />
            <PremiumStatCard
              title="Success Rate"
              value={`${stats?.successRate || 0}%`}
              icon="chart-line"
              gradient={['#f59e0b', '#d97706']}
              trend="+5%"
            />
            <PremiumStatCard
              title="Total Proposals"
              value={stats?.totalProposals?.toString() || '0'}
              icon="file-multiple"
              gradient={['#8b5cf6', '#7c3aed']}
              trend="+15%"
            />
          </View>
        </View>

        {/* Premium Quick Actions */}
        <View style={styles.actionsSection}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsContainer}>
            {userProfile?.userType === 'creator' ? (
              <>
                <PremiumActionCard
                  title="Browse Campaigns"
                  subtitle="Discover new opportunities"
                  icon="briefcase-search"
                  gradient={['#ec4899', '#be185d']}
                  onPress={() => navigation.navigate('Campaigns')}
                />
                <PremiumActionCard
                  title="My Proposals"
                  subtitle="Track your submissions"
                  icon="file-send"
                  gradient={['#06b6d4', '#0891b2']}
                  onPress={() => navigation.navigate('Proposals')}
                />
                <PremiumActionCard
                  title="Profile Settings"
                  subtitle="Complete your profile"
                  icon="account-cog"
                  gradient={['#84cc16', '#65a30d']}
                  onPress={() => navigation.navigate('Profile')}
                />
              </>
            ) : (
              <>
                <PremiumActionCard
                  title="Find Creators"
                  subtitle="Discover talent with AI"
                  icon="account-search"
                  gradient={['#ec4899', '#be185d']}
                  onPress={() => navigation.navigate('Search')}
                />
                <PremiumActionCard
                  title="Post Campaign"
                  subtitle="Create new RFP"
                  icon="plus-circle"
                  gradient={['#06b6d4', '#0891b2']}
                  onPress={() => navigation.navigate('PostRFP')}
                />
                <PremiumActionCard
                  title="Manage Campaigns"
                  subtitle="Track your projects"
                  icon="folder-multiple"
                  gradient={['#84cc16', '#65a30d']}
                  onPress={() => navigation.navigate('Campaigns')}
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
    backgroundColor: '#f8fafc',
  },
  headerBackground: {
    height: screenHeight * 0.55,
    width: '100%',
  },
  headerGradient: {
    flex: 1,
  },
  headerBlur: {
    flex: 1,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerContent: {
    flex: 1,
    justifyContent: 'space-between',
  },
  userSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  userInfoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  userAvatar: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 3,
    borderColor: '#ffffff',
  },
  avatarLabel: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 20,
  },
  userDetails: {
    marginLeft: 16,
    flex: 1,
  },
  welcomeText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '500',
  },
  userName: {
    fontSize: 24,
    color: '#ffffff',
    fontWeight: '700',
    marginBottom: 8,
  },
  profileCompletionContainer: {
    marginTop: 4,
  },
  completionText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 6,
    fontWeight: '600',
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  notificationButton: {
    position: 'relative',
    padding: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  notificationBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#fbbf24',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  walletCardContainer: {
    marginTop: 20,
  },
  walletCard: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  walletBlur: {
    borderRadius: 24,
    overflow: 'hidden',
  },
  walletContent: {
    padding: 24,
  },
  walletHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  walletTitle: {
    fontSize: 18,
    color: '#ffffff',
    fontWeight: '600',
    marginLeft: 12,
  },
  walletBalance: {
    fontSize: 32,
    color: '#ffffff',
    fontWeight: '800',
    marginBottom: 20,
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
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    gap: 8,
  },
  withdrawButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  walletActionText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    marginTop: -40,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  searchSection: {
    paddingHorizontal: 20,
    marginBottom: 32,
  },
  searchContainer: {
    borderRadius: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  searchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 20,
    gap: 12,
  },
  searchPlaceholder: {
    flex: 1,
    fontSize: 16,
    color: '#6b7280',
    fontWeight: '500',
  },
  statsSection: {
    paddingHorizontal: 20,
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  statCardContainer: {
    width: (screenWidth - 52) / 2,
    borderRadius: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  statCard: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  statCardBlur: {
    borderRadius: 20,
    overflow: 'hidden',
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
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  trendContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  trendText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statValue: {
    fontSize: 28,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 4,
  },
  statTitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '500',
  },
  actionsSection: {
    paddingHorizontal: 20,
  },
  actionsContainer: {
    gap: 16,
  },
  actionCardContainer: {
    borderRadius: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  actionCard: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  actionCardBlur: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  actionCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
  },
  actionIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  actionTextContainer: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 4,
  },
  actionSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '500',
  },
  bottomSpacing: {
    height: 40,
  },
});