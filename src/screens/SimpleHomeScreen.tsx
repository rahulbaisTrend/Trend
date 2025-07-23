import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Avatar, Card, Button, Searchbar, Chip } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';

const API_BASE = 'https://trendcollab.replit.app';

export default function SimpleHomeScreen({ navigation }: any) {
  const { user, userProfile, logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);
  const [stats, setStats] = useState({
    unlockedRfps: 0,
    proposals: 0,
    contracts: 0
  });

  const loadData = async () => {
    if (!user) return;
    
    try {
      const token = await user.getIdToken();
      
      // Load wallet balance
      try {
        const walletRes = await fetch(`${API_BASE}/api/wallet`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (walletRes.ok) {
          const walletData = await walletRes.json();
          setWalletBalance(walletData.balance || 0);
        }
      } catch (error) {
        console.log('Wallet not available yet');
      }

      // Load basic stats if creator profile exists
      if (userProfile?.userType === 'creator') {
        try {
          const rfpRes = await fetch(`${API_BASE}/api/creator/campaign-list-count`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (rfpRes.ok) {
            const rfpData = await rfpRes.json();
            setStats(prev => ({ ...prev, unlockedRfps: rfpData.count || 0 }));
          }
        } catch (error) {
          console.log('RFP stats not available');
        }
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user, userProfile]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadData();
  };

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

  const getDisplayName = () => {
    return userProfile?.displayName || 
           userProfile?.firstName || 
           user?.displayName || 
           user?.email?.split('@')[0] || 
           'User';
  };

  const getProfileScore = () => {
    if (!userProfile) return 0;
    
    const fields = [
      userProfile.displayName,
      userProfile.bio,
      userProfile.location,
      userProfile.niche,
      userProfile.contactEmail,
      userProfile.connectionFee
    ];
    
    const completedFields = fields.filter(field => field && field.toString().trim() !== '').length;
    return Math.round((completedFields / fields.length) * 100);
  };

  const isIncomplete = getProfileScore() < 80;

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.logo}>TrendCollab</Text>
        <View style={styles.headerRight}>
          <View style={styles.walletBadge}>
            <MaterialCommunityIcons name="wallet" size={16} color="#dc2626" />
            <Text style={styles.walletText}>{walletBalance}</Text>
          </View>
        </View>
      </View>

      {/* User Section */}
      <Card style={styles.userCard}>
        <Card.Content style={styles.userContent}>
          <Avatar.Text 
            size={40} 
            label={getDisplayName().charAt(0).toUpperCase()}
            style={styles.avatar}
          />
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{getDisplayName()}</Text>
            <View style={styles.progressContainer}>
              <View style={styles.progressBar}>
                <View 
                  style={[
                    styles.progressFill, 
                    { width: `${getProfileScore()}%` },
                    { backgroundColor: getProfileScore() >= 80 ? '#22c55e' : '#f59e0b' }
                  ]} 
                />
              </View>
              <Text style={styles.progressText}>{getProfileScore()}%</Text>
            </View>
          </View>
          {isIncomplete && (
            <Button 
              mode="outlined" 
              style={styles.completeButton}
              labelStyle={styles.completeButtonText}
              onPress={() => navigation.navigate('Profile')}
            >
              Complete
            </Button>
          )}
        </Card.Content>
      </Card>

      {/* Search Box */}
      <Searchbar
        placeholder="Search creators with AI..."
        value=""
        style={styles.searchBox}
        onFocus={() => navigation.navigate('Search')}
        editable={false}
      />

      {/* Popular Tags */}
      <View style={styles.tagsContainer}>
        <Text style={styles.tagsTitle}>Popular</Text>
        <View style={styles.tagsRow}>
          {['Beauty influencers', 'Food vloggers', 'Tech reviewers'].map((tag) => (
            <Chip 
              key={tag} 
              style={styles.tag}
              textStyle={styles.tagText}
              onPress={() => navigation.navigate('Search', { query: tag })}
            >
              {tag}
            </Chip>
          ))}
        </View>
      </View>

      {/* Wallet Section */}
      <Card style={styles.walletCard}>
        <Card.Content>
          <Text style={styles.sectionTitle}>Wallet</Text>
          <View style={styles.walletActions}>
            <Button 
              mode="contained" 
              style={[styles.walletButton, styles.buyButton]}
              labelStyle={styles.walletButtonText}
              onPress={() => navigation.navigate('Wallet')}
            >
              Buy Coins
            </Button>
            <Button 
              mode="outlined" 
              style={styles.walletButton}
              labelStyle={styles.walletButtonTextOutlined}
              onPress={() => navigation.navigate('Wallet')}
            >
              Withdraw
            </Button>
          </View>
        </Card.Content>
      </Card>

      {/* Dashboard Stats */}
      <Card style={styles.statsCard}>
        <Card.Content>
          <Text style={styles.sectionTitle}>Dashboard</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <MaterialCommunityIcons name="file-document" size={24} color="#3b82f6" />
              <Text style={styles.statNumber}>{stats.unlockedRfps}</Text>
              <Text style={styles.statLabel}>Unlocked RFPs</Text>
            </View>
            <View style={styles.statItem}>
              <MaterialCommunityIcons name="send" size={24} color="#10b981" />
              <Text style={styles.statNumber}>{stats.proposals}</Text>
              <Text style={styles.statLabel}>Proposals</Text>
            </View>
            <View style={styles.statItem}>
              <MaterialCommunityIcons name="handshake" size={24} color="#f59e0b" />
              <Text style={styles.statNumber}>{stats.contracts}</Text>
              <Text style={styles.statLabel}>Contracts</Text>
            </View>
          </View>
        </Card.Content>
      </Card>

      {/* Quick Actions */}
      <Card style={styles.actionsCard}>
        <Card.Content>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <TouchableOpacity 
            style={styles.actionItem}
            onPress={() => navigation.navigate('Search')}
          >
            <MaterialCommunityIcons name="magnify" size={20} color="#6b7280" />
            <Text style={styles.actionText}>Find Creators</Text>
            <MaterialCommunityIcons name="chevron-right" size={20} color="#6b7280" />
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.actionItem}
            onPress={() => navigation.navigate('Campaigns')}
          >
            <MaterialCommunityIcons name="bullhorn" size={20} color="#6b7280" />
            <Text style={styles.actionText}>Browse Campaigns</Text>
            <MaterialCommunityIcons name="chevron-right" size={20} color="#6b7280" />
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.actionItem}
            onPress={() => navigation.navigate('Connections')}
          >
            <MaterialCommunityIcons name="account-group" size={20} color="#6b7280" />
            <Text style={styles.actionText}>My Connections</Text>
            <MaterialCommunityIcons name="chevron-right" size={20} color="#6b7280" />
          </TouchableOpacity>
        </Card.Content>
      </Card>

      {/* Logout Button */}
      <Button 
        mode="outlined" 
        style={styles.logoutButton}
        onPress={handleLogout}
      >
        Sign Out
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#dc2626',
    paddingTop: 50,
  },
  logo: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  walletBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  walletText: {
    marginLeft: 4,
    fontWeight: '600',
    color: '#dc2626',
  },
  userCard: {
    margin: 16,
    marginBottom: 8,
  },
  userContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    backgroundColor: '#dc2626',
  },
  userInfo: {
    flex: 1,
    marginLeft: 12,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  progressBar: {
    flex: 1,
    height: 6,
    backgroundColor: '#e5e7eb',
    borderRadius: 3,
    marginRight: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
  },
  completeButton: {
    borderColor: '#dc2626',
  },
  completeButtonText: {
    color: '#dc2626',
    fontSize: 12,
  },
  searchBox: {
    marginHorizontal: 16,
    marginBottom: 8,
  },
  tagsContainer: {
    marginHorizontal: 16,
    marginBottom: 16,
  },
  tagsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  tag: {
    marginRight: 8,
    marginBottom: 4,
    backgroundColor: '#f3f4f6',
  },
  tagText: {
    fontSize: 12,
    color: '#6b7280',
  },
  walletCard: {
    marginHorizontal: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  walletActions: {
    flexDirection: 'row',
    gap: 12,
  },
  walletButton: {
    flex: 1,
  },
  buyButton: {
    backgroundColor: '#dc2626',
  },
  walletButtonText: {
    color: '#ffffff',
  },
  walletButtonTextOutlined: {
    color: '#dc2626',
  },
  statsCard: {
    marginHorizontal: 16,
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginTop: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 2,
  },
  actionsCard: {
    marginHorizontal: 16,
    marginBottom: 16,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  actionText: {
    flex: 1,
    fontSize: 16,
    color: '#374151',
    marginLeft: 12,
  },
  logoutButton: {
    marginHorizontal: 16,
    marginBottom: 32,
    borderColor: '#dc2626',
  },
});