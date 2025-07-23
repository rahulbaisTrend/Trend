import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  Platform,
  TouchableOpacity,
  FlatList,
  Dimensions,
} from 'react-native';
import {
  Searchbar,
  Card,
  Button,
  Avatar,
  Chip,
  Surface,
  ActivityIndicator,
  Badge,
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { NavigationProp } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';

const { width } = Dimensions.get('window');

interface UltraModernSearchScreenProps {
  navigation: NavigationProp<any>;
  route?: {
    params?: {
      query?: string;
    };
  };
}

interface Creator {
  id: number;
  displayName: string;
  profileImage?: string;
  bio: string;
  niche: string;
  location: string;
  instagramFollowers: number;
  engagementRate: string;
  connectionFee: number;
  isVerified: boolean;
}

export default function UltraModernSearchScreen({ navigation, route }: UltraModernSearchScreenProps) {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState(route?.params?.query || '');
  const [creators, setCreators] = useState<Creator[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const popularTags = [
    { name: 'Beauty creators', icon: 'account-heart', color: '#ec4899' },
    { name: 'Food influencers', icon: 'food-apple', color: '#f59e0b' },
    { name: 'Tech reviewers', icon: 'monitor-dashboard', color: '#3b82f6' },
    { name: 'UGC specialists', icon: 'camera-outline', color: '#10b981' },
    { name: 'Fashion icons', icon: 'tshirt-crew-outline', color: '#8b5cf6' },
    { name: 'Travel bloggers', icon: 'airplane-takeoff', color: '#06b6d4' },
  ];

  useEffect(() => {
    if (route?.params?.query) {
      handleSearch();
    }
  }, [route?.params?.query]);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    
    setLoading(true);
    setHasSearched(true);

    try {
      const token = await user?.getIdToken();
      const response = await fetch(`https://trendcollab.replit.app/api/creators/search?q=${encodeURIComponent(searchQuery)}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setCreators(data.creators || []);
      }
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = async (creatorId: number) => {
    try {
      const token = await user?.getIdToken();
      const response = await fetch('https://trendcollab.replit.app/api/connections', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ creatorId }),
      });

      if (response.ok) {
        // Show success message or navigate
      }
    } catch (error) {
      console.error('Connection error:', error);
    }
  };

  const CreatorCard = ({ creator }: { creator: Creator }) => (
    <Surface style={styles.creatorCard}>
      <View style={styles.creatorHeader}>
        <View style={styles.creatorBasicInfo}>
          <View style={styles.avatarContainer}>
            <Avatar.Text
              size={64}
              label={creator.displayName[0]}
              style={styles.creatorAvatar}
              labelStyle={styles.avatarText}
            />
            {creator.isVerified && (
              <View style={styles.verifiedBadge}>
                <MaterialCommunityIcons name="check" size={12} color="#ffffff" />
              </View>
            )}
          </View>
          <View style={styles.creatorInfo}>
            <Text style={styles.creatorName}>{creator.displayName}</Text>
            <View style={styles.creatorMeta}>
              <MaterialCommunityIcons name="map-marker" size={14} color="#6b7280" />
              <Text style={styles.metaText}>{creator.location}</Text>
            </View>
            <View style={styles.nicheContainer}>
              <Chip mode="outlined" style={styles.nicheChip} textStyle={styles.nicheText}>
                {creator.niche}
              </Chip>
            </View>
          </View>
        </View>
      </View>

      <Text style={styles.creatorBio} numberOfLines={2}>
        {creator.bio}
      </Text>

      <View style={styles.statsSection}>
        <View style={styles.statItem}>
          <MaterialCommunityIcons name="instagram" size={20} color="#e91e63" />
          <Text style={styles.statValue}>
            {creator.instagramFollowers >= 1000 
              ? `${(creator.instagramFollowers / 1000).toFixed(1)}K` 
              : creator.instagramFollowers}
          </Text>
          <Text style={styles.statLabel}>Followers</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <MaterialCommunityIcons name="heart" size={20} color="#dc2626" />
          <Text style={styles.statValue}>{creator.engagementRate}</Text>
          <Text style={styles.statLabel}>Engagement</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <MaterialCommunityIcons name="currency-inr" size={20} color="#10b981" />
          <Text style={styles.statValue}>₹{creator.connectionFee}</Text>
          <Text style={styles.statLabel}>Connect Fee</Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.connectButton}
        onPress={() => handleConnect(creator.id)}
      >
        <MaterialCommunityIcons name="account-plus" size={20} color="#ffffff" />
        <Text style={styles.connectButtonText}>Connect Now</Text>
      </TouchableOpacity>
    </Surface>
  );

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#dc2626" translucent barStyle="light-content" />
      
      {/* Modern Header */}
      <View style={styles.modernHeader}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color="#ffffff" />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>AI Creator Search</Text>
          <Text style={styles.headerSubtitle}>Discover talent with intelligence</Text>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Search Section */}
        <View style={styles.searchSection}>
          <Searchbar
            placeholder="Search creators with AI..."
            onChangeText={setSearchQuery}
            value={searchQuery}
            style={styles.modernSearchBar}
            inputStyle={styles.searchInput}
            iconColor="#dc2626"
            onSubmitEditing={handleSearch}
          />
          
          <TouchableOpacity style={styles.searchButton} onPress={handleSearch}>
            <MaterialCommunityIcons name="magnify" size={20} color="#ffffff" />
            <Text style={styles.searchButtonText}>Search</Text>
          </TouchableOpacity>
        </View>

        {/* Popular Tags */}
        {!hasSearched && (
          <View style={styles.tagsSection}>
            <Text style={styles.tagsTitle}>Popular Searches</Text>
            <View style={styles.tagsGrid}>
              {popularTags.map((tag) => (
                <TouchableOpacity
                  key={tag.name}
                  style={[styles.popularTag, { borderColor: tag.color + '40' }]}
                  onPress={() => {
                    setSearchQuery(tag.name);
                    handleSearch();
                  }}
                >
                  <MaterialCommunityIcons name={tag.icon as any} size={24} color={tag.color} />
                  <Text style={[styles.popularTagText, { color: tag.color }]}>
                    {tag.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Search Results */}
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#dc2626" />
            <Text style={styles.loadingText}>Searching creators...</Text>
          </View>
        )}

        {!loading && hasSearched && creators.length > 0 && (
          <View style={styles.resultsSection}>
            <Text style={styles.resultsTitle}>
              Found {creators.length} creator{creators.length !== 1 ? 's' : ''}
            </Text>
            {creators.map((creator) => (
              <CreatorCard key={creator.id} creator={creator} />
            ))}
          </View>
        )}

        {!loading && hasSearched && creators.length === 0 && (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="account-search" size={80} color="#d1d5db" />
            <Text style={styles.emptyTitle}>No creators found</Text>
            <Text style={styles.emptySubtitle}>
              Try adjusting your search terms or browse popular categories
            </Text>
          </View>
        )}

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
  modernHeader: {
    backgroundColor: '#dc2626',
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingBottom: 24,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  backButton: {
    padding: 8,
    marginRight: 16,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#fca5a5',
    fontWeight: '500',
  },
  content: {
    flex: 1,
    marginTop: -12,
  },
  searchSection: {
    flexDirection: 'row',
    padding: 20,
    backgroundColor: '#ffffff',
    margin: 20,
    marginTop: 32,
    borderRadius: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    gap: 12,
  },
  modernSearchBar: {
    flex: 1,
    elevation: 0,
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#f3f4f6',
  },
  searchInput: {
    fontSize: 16,
  },
  searchButton: {
    backgroundColor: '#dc2626',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  tagsSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  tagsTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  tagsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  popularTag: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    width: (width - 64) / 2,
    borderWidth: 2,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  popularTagText: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'center',
  },
  loadingContainer: {
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: 16,
    fontWeight: '500',
  },
  resultsSection: {
    paddingHorizontal: 20,
  },
  resultsTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 20,
  },
  creatorCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  creatorHeader: {
    marginBottom: 16,
  },
  creatorBasicInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 16,
  },
  creatorAvatar: {
    backgroundColor: '#dc2626',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '700',
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: '#10b981',
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  creatorInfo: {
    flex: 1,
  },
  creatorName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
  },
  creatorMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  metaText: {
    fontSize: 14,
    color: '#6b7280',
    marginLeft: 4,
    fontWeight: '500',
  },
  nicheContainer: {
    marginTop: 4,
  },
  nicheChip: {
    backgroundColor: '#f3f4f6',
    borderColor: '#d1d5db',
    alignSelf: 'flex-start',
  },
  nicheText: {
    fontSize: 12,
    color: '#374151',
    fontWeight: '600',
  },
  creatorBio: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
    marginBottom: 16,
  },
  statsSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginTop: 4,
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#e5e7eb',
    marginHorizontal: 8,
  },
  connectButton: {
    backgroundColor: '#dc2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  connectButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    padding: 64,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#6b7280',
    marginTop: 20,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#9ca3af',
    textAlign: 'center',
    lineHeight: 24,
  },
  bottomSpacing: {
    height: 120,
  },
});