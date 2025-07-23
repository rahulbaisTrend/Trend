import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  Platform,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import {
  Avatar,
  ProgressBar,
  Surface,
  Searchbar,
  Chip,
  ActivityIndicator,
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { NavigationProp } from '@react-navigation/native';

const { width, height } = Dimensions.get('window');

interface UltraModernHomeScreenProps {
  navigation: NavigationProp<any>;
}

interface UserProfile {
  displayName?: string;
  profileImage?: string;
  userType?: 'creator' | 'business';
  profileCompletionScore?: number;
  coins?: number;
}

interface DashboardStats {
  unlockedRfps?: number;
  proposals?: number;
  contracts?: number;
  connections?: number;
  campaigns?: number;
}

export default function UltraModernHomeScreen({ navigation }: UltraModernHomeScreenProps) {
  const { user, logout } = useAuth();
  const [profile, setProfile] = useState<UserProfile>({});
  const [stats, setStats] = useState<DashboardStats>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUserData();
  }, [user]);

  const fetchUserData = async () => {
    if (!user) return;

    try {
      const token = await user.getIdToken();
      
      // Fetch profile
      const profileResponse = await fetch('https://trendcollab.replit.app/api/auth/user', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (profileResponse.ok) {
        const profileData = await profileResponse.json();
        setProfile(profileData);
      }

      // Fetch stats
      const statsResponse = await fetch('https://trendcollab.replit.app/api/dashboard/stats', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (statsResponse.ok) {
        const statsData = await statsResponse.json();
        setStats(statsData);
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
  };

  const ModernStatCard = ({ icon, value, label, color, onPress }: any) => (
    <TouchableOpacity onPress={onPress} style={[styles.modernStatCard, { borderColor: color + '30' }]}>
      <View style={styles.modernStatContent}>
        <View style={[styles.modernStatIcon, { backgroundColor: color + '15' }]}>
          <MaterialCommunityIcons name={icon} size={28} color={color} />
        </View>
        <View style={styles.modernStatText}>
          <Text style={[styles.modernStatValue, { color }]}>{value || '0'}</Text>
          <Text style={styles.modernStatLabel}>{label}</Text>
        </View>
      </View>
      <MaterialCommunityIcons name="arrow-top-right" size={20} color={color + '80'} />
    </TouchableOpacity>
  );

  const PremiumActionCard = ({ icon, title, subtitle, color, onPress }: any) => (
    <TouchableOpacity onPress={onPress} style={styles.premiumActionCard}>
      <View style={[styles.premiumActionIcon, { backgroundColor: color }]}>
        <MaterialCommunityIcons name={icon} size={24} color="#ffffff" />
      </View>
      <View style={styles.premiumActionContent}>
        <Text style={styles.premiumActionTitle}>{title}</Text>
        <Text style={styles.premiumActionSubtitle}>{subtitle}</Text>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={24} color="#d1d5db" />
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
      <StatusBar backgroundColor="#dc2626" translucent barStyle="light-content" />
      
      {/* Ultra Modern Header */}
      <View style={styles.ultraHeader}>
        <View style={styles.headerGradient}>
          <View style={styles.headerContent}>
            <View style={styles.userSection}>
              <Avatar.Text
                size={56}
                label={(profile.displayName || user?.displayName || 'U')[0]}
                style={styles.modernAvatar}
                labelStyle={styles.avatarLabel}
              />
              <View style={styles.userInfo}>
                <Text style={styles.modernGreeting}>Good day</Text>
                <Text style={styles.modernUserName}>
                  {profile.displayName || user?.displayName || 'User'}
                </Text>
                {profile.userType === 'creator' && (
                  <View style={styles.modernProfileScore}>
                    <Text style={styles.modernScoreText}>
                      {Math.round((profile.profileCompletionScore || 0) * 100)}% Complete
                    </Text>
                    <ProgressBar
                      progress={profile.profileCompletionScore || 0}
                      color="#fbbf24"
                      style={styles.modernProgressBar}
                    />
                  </View>
                )}
              </View>
            </View>
            <TouchableOpacity onPress={handleLogout} style={styles.modernLogoutButton}>
              <MaterialCommunityIcons name="power" size={22} color="#ffffff" />
            </TouchableOpacity>
          </View>

          {/* Ultra Modern Wallet */}
          <Surface style={styles.ultraWalletCard}>
            <View style={styles.walletRow}>
              <View style={styles.walletInfo}>
                <View style={styles.walletIconContainer}>
                  <MaterialCommunityIcons name="wallet-outline" size={32} color="#dc2626" />
                </View>
                <View style={styles.walletDetails}>
                  <Text style={styles.walletBalance}>₹{profile.coins || 0}</Text>
                  <Text style={styles.walletLabel}>Available Balance</Text>
                </View>
              </View>
              <View style={styles.walletButtons}>
                <TouchableOpacity
                  style={styles.primaryWalletButton}
                  onPress={() => navigation.navigate('Wallet')}
                >
                  <MaterialCommunityIcons name="plus-thick" size={18} color="#ffffff" />
                  <Text style={styles.primaryButtonText}>Buy</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.secondaryWalletButton}
                  onPress={() => navigation.navigate('Wallet')}
                >
                  <MaterialCommunityIcons name="arrow-up" size={18} color="#dc2626" />
                  <Text style={styles.secondaryButtonText}>Withdraw</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Surface>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* AI Search Section */}
        <View style={styles.searchSection}>
          <View style={styles.searchHeader}>
            <MaterialCommunityIcons name="robot-excited" size={24} color="#dc2626" />
            <Text style={styles.searchTitle}>AI Creator Discovery</Text>
          </View>
          <Searchbar
            placeholder="Search creators with AI intelligence..."
            onChangeText={setSearchQuery}
            value={searchQuery}
            style={styles.modernSearchBar}
            inputStyle={styles.modernSearchInput}
            iconColor="#dc2626"
            onSubmitEditing={() => navigation.navigate('Search', { query: searchQuery })}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tagScroll}>
            {['Beauty creators', 'Food influencers', 'Tech reviewers', 'UGC specialists', 'Fashion icons'].map((tag) => (
              <Chip
                key={tag}
                mode="flat"
                onPress={() => {
                  setSearchQuery(tag);
                  navigation.navigate('Search', { query: tag });
                }}
                style={styles.modernChip}
                textStyle={styles.modernChipText}
              >
                {tag}
              </Chip>
            ))}
          </ScrollView>
        </View>

        {/* Dashboard Overview */}
        <View style={styles.dashboardSection}>
          <Text style={styles.dashboardTitle}>Performance Overview</Text>
          <View style={styles.statsContainer}>
            {profile.userType === 'creator' ? (
              <>
                <ModernStatCard
                  icon="file-document-multiple"
                  value={stats.unlockedRfps}
                  label="Unlocked Campaigns"
                  color="#3b82f6"
                  onPress={() => navigation.navigate('Campaigns')}
                />
                <ModernStatCard
                  icon="email-fast"
                  value={stats.proposals}
                  label="Active Proposals"
                  color="#10b981"
                  onPress={() => navigation.navigate('Campaigns')}
                />
                <ModernStatCard
                  icon="handshake"
                  value={stats.contracts}
                  label="Live Contracts"
                  color="#f59e0b"
                  onPress={() => navigation.navigate('Contracts')}
                />
              </>
            ) : (
              <>
                <ModernStatCard
                  icon="account-group"
                  value={stats.connections}
                  label="Creator Network"
                  color="#8b5cf6"
                  onPress={() => navigation.navigate('Connect')}
                />
                <ModernStatCard
                  icon="bullhorn"
                  value={stats.campaigns}
                  label="Active Campaigns"
                  color="#06b6d4"
                  onPress={() => navigation.navigate('Campaigns')}
                />
                <ModernStatCard
                  icon="handshake"
                  value={stats.contracts}
                  label="Running Projects"
                  color="#f59e0b"
                  onPress={() => navigation.navigate('Contracts')}
                />
              </>
            )}
          </View>
        </View>

        {/* Premium Actions */}
        <View style={styles.actionsSection}>
          <Text style={styles.actionsTitle}>Quick Actions</Text>
          {profile.userType === 'creator' ? (
            <>
              <PremiumActionCard
                icon="rocket-launch"
                title="Explore Campaigns"
                subtitle="Discover new collaboration opportunities"
                color="#3b82f6"
                onPress={() => navigation.navigate('Campaigns')}
              />
              <PremiumActionCard
                icon="file-edit"
                title="Submit Proposals"
                subtitle="Apply to exciting brand partnerships"
                color="#10b981"
                onPress={() => navigation.navigate('Campaigns')}
              />
              <PremiumActionCard
                icon="account-star"
                title="Optimize Profile"
                subtitle="Boost your creator visibility"
                color="#f59e0b"
                onPress={() => navigation.navigate('Profile')}
              />
            </>
          ) : (
            <>
              <PremiumActionCard
                icon="account-search"
                title="Discover Creators"
                subtitle="Find the perfect talent for your brand"
                color="#8b5cf6"
                onPress={() => navigation.navigate('Search')}
              />
              <PremiumActionCard
                icon="plus-circle"
                title="Launch Campaign"
                subtitle="Create your next successful campaign"
                color="#06b6d4"
                onPress={() => navigation.navigate('Campaigns')}
              />
              <PremiumActionCard
                icon="chart-timeline-variant"
                title="Campaign Analytics"
                subtitle="Track performance and ROI"
                color="#f59e0b"
                onPress={() => navigation.navigate('Campaigns')}
              />
            </>
          )}
        </View>

        <View style={styles.bottomSpacer} />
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
  ultraHeader: {
    backgroundColor: '#dc2626',
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingBottom: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerGradient: {
    paddingHorizontal: 24,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  userSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  modernAvatar: {
    backgroundColor: '#ffffff',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  avatarLabel: {
    color: '#dc2626',
    fontSize: 20,
    fontWeight: '700',
  },
  userInfo: {
    marginLeft: 16,
    flex: 1,
  },
  modernGreeting: {
    fontSize: 14,
    color: '#fca5a5',
    marginBottom: 2,
    fontWeight: '500',
  },
  modernUserName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 8,
  },
  modernProfileScore: {
    marginTop: 4,
  },
  modernScoreText: {
    fontSize: 12,
    color: '#fbbf24',
    marginBottom: 6,
    fontWeight: '600',
  },
  modernProgressBar: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#7f1d1d',
  },
  modernLogoutButton: {
    padding: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 24,
    elevation: 2,
  },
  ultraWalletCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 24,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  walletRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  walletInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  walletIconContainer: {
    marginRight: 16,
  },
  walletDetails: {
    flex: 1,
  },
  walletBalance: {
    fontSize: 28,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 2,
  },
  walletLabel: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  walletButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  primaryWalletButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#dc2626',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
    gap: 8,
    elevation: 4,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryWalletButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef2f2',
    borderWidth: 2,
    borderColor: '#fecaca',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
    gap: 8,
  },
  secondaryButtonText: {
    color: '#dc2626',
    fontSize: 16,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    marginTop: -16,
  },
  searchSection: {
    backgroundColor: '#ffffff',
    margin: 24,
    marginTop: 32,
    padding: 24,
    borderRadius: 24,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  searchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  searchTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginLeft: 12,
  },
  modernSearchBar: {
    elevation: 0,
    backgroundColor: '#f9fafb',
    borderRadius: 16,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#f3f4f6',
  },
  modernSearchInput: {
    fontSize: 16,
    color: '#111827',
  },
  tagScroll: {
    marginTop: 8,
  },
  modernChip: {
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: '#dc2626',
    marginRight: 12,
    elevation: 2,
  },
  modernChipText: {
    color: '#dc2626',
    fontSize: 14,
    fontWeight: '600',
  },
  dashboardSection: {
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  dashboardTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 20,
  },
  statsContainer: {
    gap: 16,
  },
  modernStatCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    borderWidth: 2,
  },
  modernStatContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  modernStatIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  modernStatText: {
    flex: 1,
  },
  modernStatValue: {
    fontSize: 32,
    fontWeight: '800',
    marginBottom: 4,
  },
  modernStatLabel: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '600',
  },
  actionsSection: {
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  actionsTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 20,
  },
  premiumActionCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  premiumActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  premiumActionContent: {
    flex: 1,
  },
  premiumActionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  premiumActionSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  bottomSpacer: {
    height: 120,
  },
});