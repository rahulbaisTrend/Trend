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
  ImageBackground,
} from 'react-native';
import {
  Avatar,
  ProgressBar,
  Surface,
  Searchbar,
  Chip,
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
// import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../contexts/AuthContext';
import { NavigationProp } from '@react-navigation/native';

const { width } = Dimensions.get('window');

interface ModernHomeScreenProps {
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

export default function ModernHomeScreen({ navigation }: ModernHomeScreenProps) {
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
      const profileResponse = await fetch('https://trendcollab.com/api/auth/user', {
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
      const statsResponse = await fetch('https://trendcollab.com/api/dashboard/stats', {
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

  const StatCard = ({ icon, value, label, color, onPress }: any) => (
    <TouchableOpacity onPress={onPress} style={styles.statCard}>
      <View style={[styles.statGradient, { backgroundColor: color + '20' }]}>
        <View style={styles.statIconContainer}>
          <MaterialCommunityIcons name={icon} size={24} color={color} />
        </View>
        <Text style={styles.statValue}>{value || '0'}</Text>
        <Text style={styles.statLabel}>{label}</Text>
      </View>
    </TouchableOpacity>
  );

  const ActionButton = ({ icon, title, subtitle, color, onPress }: any) => (
    <TouchableOpacity onPress={onPress} style={styles.actionButton}>
      <Surface style={[styles.actionSurface, { backgroundColor: color + '15' }]}>
        <View style={styles.actionContent}>
          <View style={[styles.actionIcon, { backgroundColor: color }]}>
            <MaterialCommunityIcons name={icon} size={20} color="#ffffff" />
          </View>
          <View style={styles.actionText}>
            <Text style={styles.actionTitle}>{title}</Text>
            <Text style={styles.actionSubtitle}>{subtitle}</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={20} color="#9ca3af" />
        </View>
      </Surface>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="transparent" translucent barStyle="light-content" />
      
      {/* Hero Header */}
      <LinearGradient
        colors={['#dc2626', '#b91c1c', '#991b1b']}
        style={styles.heroHeader}
      >
        <View style={styles.headerTop}>
          <View style={styles.userInfo}>
            <Avatar.Image
              size={50}
              source={profile.profileImage ? { uri: profile.profileImage } : undefined}
              style={styles.avatar}
            />
            <View style={styles.userDetails}>
              <Text style={styles.greeting}>Good Morning ✨</Text>
              <Text style={styles.userName}>
                {profile.displayName || user?.displayName || 'User'}
              </Text>
              {profile.userType === 'creator' && (
                <View style={styles.profileScore}>
                  <Text style={styles.scoreText}>
                    Profile {Math.round((profile.profileCompletionScore || 0) * 100)}%
                  </Text>
                  <ProgressBar
                    progress={profile.profileCompletionScore || 0}
                    color="#fbbf24"
                    style={styles.progressBar}
                  />
                </View>
              )}
            </View>
          </View>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
            <MaterialCommunityIcons name="logout" size={20} color="#ffffff" />
          </TouchableOpacity>
        </View>

        {/* Wallet Section */}
        <Surface style={styles.walletCard}>
          <View style={styles.walletContent}>
            <View style={styles.walletInfo}>
              <MaterialCommunityIcons name="wallet" size={24} color="#dc2626" />
              <View style={styles.walletText}>
                <Text style={styles.walletLabel}>Wallet Balance</Text>
                <Text style={styles.walletAmount}>₹{profile.coins || 0}</Text>
              </View>
            </View>
            <View style={styles.walletActions}>
              <TouchableOpacity
                style={[styles.walletButton, styles.buyButton]}
                onPress={() => navigation.navigate('Wallet')}
              >
                <MaterialCommunityIcons name="plus" size={16} color="#ffffff" />
                <Text style={styles.buyButtonText}>Buy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.walletButton, styles.withdrawButton]}
                onPress={() => navigation.navigate('Wallet')}
              >
                <MaterialCommunityIcons name="arrow-up" size={16} color="#dc2626" />
                <Text style={styles.withdrawButtonText}>Withdraw</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Surface>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* AI Search */}
        <View style={styles.searchSection}>
          <Text style={styles.sectionTitle}>Discover with AI 🤖</Text>
          <Searchbar
            placeholder="Search creators with AI..."
            onChangeText={setSearchQuery}
            value={searchQuery}
            style={styles.searchBar}
            inputStyle={styles.searchInput}
            iconColor="#dc2626"
            onSubmitEditing={() => navigation.navigate('Search', { query: searchQuery })}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipContainer}>
            {['Beauty influencers', 'Food vloggers', 'Tech reviewers', 'UGC creators'].map((tag) => (
              <Chip
                key={tag}
                mode="outlined"
                onPress={() => {
                  setSearchQuery(tag);
                  navigation.navigate('Search', { query: tag });
                }}
                style={styles.searchChip}
                textStyle={styles.chipText}
              >
                {tag}
              </Chip>
            ))}
          </ScrollView>
        </View>

        {/* Dashboard Stats */}
        <View style={styles.statsSection}>
          <Text style={styles.sectionTitle}>Dashboard Overview</Text>
          <View style={styles.statsGrid}>
            {profile.userType === 'creator' ? (
              <>
                <StatCard
                  icon="file-document-outline"
                  value={stats.unlockedRfps}
                  label="Unlocked RFPs"
                  color="#3b82f6"
                  onPress={() => navigation.navigate('Campaigns')}
                />
                <StatCard
                  icon="email-send"
                  value={stats.proposals}
                  label="Proposals"
                  color="#10b981"
                  onPress={() => navigation.navigate('Campaigns')}
                />
                <StatCard
                  icon="handshake"
                  value={stats.contracts}
                  label="Contracts"
                  color="#f59e0b"
                  onPress={() => navigation.navigate('Contracts')}
                />
              </>
            ) : (
              <>
                <StatCard
                  icon="account-group"
                  value={stats.connections}
                  label="Connections"
                  color="#8b5cf6"
                  onPress={() => navigation.navigate('Connect')}
                />
                <StatCard
                  icon="bullhorn"
                  value={stats.campaigns}
                  label="Campaigns"
                  color="#06b6d4"
                  onPress={() => navigation.navigate('Campaigns')}
                />
                <StatCard
                  icon="handshake"
                  value={stats.contracts}
                  label="Contracts"
                  color="#f59e0b"
                  onPress={() => navigation.navigate('Contracts')}
                />
              </>
            )}
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.actionsSection}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          {profile.userType === 'creator' ? (
            <>
              <ActionButton
                icon="magnify"
                title="Browse Campaigns"
                subtitle="Find new opportunities"
                color="#3b82f6"
                onPress={() => navigation.navigate('Campaigns')}
              />
              <ActionButton
                icon="file-document-plus"
                title="Submit Proposals"
                subtitle="Apply to campaigns"
                color="#10b981"
                onPress={() => navigation.navigate('Campaigns')}
              />
              <ActionButton
                icon="account-edit"
                title="Complete Profile"
                subtitle="Boost your visibility"
                color="#f59e0b"
                onPress={() => navigation.navigate('Profile')}
              />
            </>
          ) : (
            <>
              <ActionButton
                icon="account-search"
                title="Find Creators"
                subtitle="Discover talent"
                color="#8b5cf6"
                onPress={() => navigation.navigate('Search')}
              />
              <ActionButton
                icon="plus-circle"
                title="Post Campaign"
                subtitle="Create new RFP"
                color="#06b6d4"
                onPress={() => navigation.navigate('Campaigns')}
              />
              <ActionButton
                icon="chart-line"
                title="Analytics"
                subtitle="Track performance"
                color="#f59e0b"
                onPress={() => navigation.navigate('Campaigns')}
              />
            </>
          )}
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
  heroHeader: {
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    marginRight: 16,
    elevation: 4,
  },
  userDetails: {
    flex: 1,
  },
  greeting: {
    fontSize: 14,
    color: '#fca5a5',
    marginBottom: 2,
  },
  userName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 8,
  },
  profileScore: {
    marginTop: 4,
  },
  scoreText: {
    fontSize: 12,
    color: '#fbbf24',
    marginBottom: 4,
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#7f1d1d',
  },
  logoutButton: {
    padding: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
  },
  walletCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  walletContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  walletInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  walletText: {
    marginLeft: 12,
  },
  walletLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 2,
  },
  walletAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  walletActions: {
    flexDirection: 'row',
    gap: 8,
  },
  walletButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 4,
  },
  buyButton: {
    backgroundColor: '#dc2626',
  },
  buyButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  withdrawButton: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  withdrawButtonText: {
    color: '#dc2626',
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    marginTop: -10,
  },
  searchSection: {
    padding: 20,
    backgroundColor: '#ffffff',
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  searchBar: {
    elevation: 0,
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    marginBottom: 16,
  },
  searchInput: {
    fontSize: 16,
  },
  chipContainer: {
    marginTop: 8,
  },
  searchChip: {
    backgroundColor: '#ffffff',
    borderColor: '#dc2626',
    marginRight: 8,
  },
  chipText: {
    color: '#dc2626',
    fontSize: 12,
  },
  statsSection: {
    padding: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  statCard: {
    flex: 1,
  },
  statGradient: {
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    minHeight: 120,
    justifyContent: 'center',
  },
  statIconContainer: {
    marginBottom: 12,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
  },
  actionsSection: {
    padding: 20,
    paddingTop: 0,
  },
  actionButton: {
    marginBottom: 12,
  },
  actionSurface: {
    borderRadius: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  actionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
  },
  actionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  actionText: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  actionSubtitle: {
    fontSize: 14,
    color: '#6b7280',
  },
  bottomSpacing: {
    height: 100,
  },
});