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
  TextInput,
  FlatList,
  Animated,
} from 'react-native';
import {
  Surface,
  Avatar,
  ActivityIndicator,
  Chip,
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { NavigationProp } from '@react-navigation/native';

const { width: screenWidth } = Dimensions.get('window');

interface NextGenSearchScreenProps {
  navigation: NavigationProp<any>;
}

interface Creator {
  id: number;
  displayName: string;
  bio: string;
  niche: string;
  location: string;
  instagramFollowers: number;
  connectionFee: number;
  engagementRate: string;
  isVerified: boolean;
  profileImage?: string;
}

export default function NextGenSearchScreen({ navigation }: NextGenSearchScreenProps) {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [creators, setCreators] = useState<Creator[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedFilters, setSelectedFilters] = useState<string[]>([]);
  const [fadeAnim] = useState(new Animated.Value(0));

  // 🚨 CRITICAL UPDATE - JANUARY 29, 2025 - ALL 23 NICHE CATEGORIES IN USER REQUESTED ORDER
  // If you still see old categories, force close Expo Go app and restart
  const popularSearches = [
    { name: 'UGC Creators', icon: 'camera', color: '#06b6d4', category: 'ugc' },
    { name: 'Trusted Creators', icon: 'shield-check', color: '#84cc16', category: 'verified' },
    { name: 'Meme Pages', icon: 'emoticon-happy', color: '#f59e0b', category: 'meme' },
    { name: 'News & Publishers', icon: 'newspaper', color: '#ef4444', category: 'news' },
    { name: 'Comedy', icon: 'theater', color: '#f97316', category: 'comedy' },
    { name: 'Tech Reviewers', icon: 'cellphone', color: '#3b82f6', category: 'tech' },
    { name: 'Fitness & Health', icon: 'dumbbell', color: '#ef4444', category: 'fitness' },
    { name: 'Lifestyle & Living', icon: 'home-heart', color: '#ec4899', category: 'lifestyle' },
    { name: 'Travel & Places', icon: 'airplane', color: '#10b981', category: 'travel' },
    { name: 'Business & Startups', icon: 'briefcase', color: '#6366f1', category: 'business' },
    { name: 'Home & Decor', icon: 'home-variant', color: '#8b5cf6', category: 'home' },
    { name: 'Gaming', icon: 'gamepad-variant', color: '#06b6d4', category: 'gaming' },
    { name: 'Food & Kitchen', icon: 'food', color: '#f59e0b', category: 'food' },
    { name: 'Technology', icon: 'laptop', color: '#3b82f6', category: 'technology' },
    { name: 'Sports', icon: 'soccer', color: '#22c55e', category: 'sports' },
    { name: 'Finance & Investments', icon: 'currency-inr', color: '#059669', category: 'finance' },
    { name: 'Entertainment', icon: 'movie', color: '#dc2626', category: 'entertainment' },
    { name: 'Education', icon: 'school', color: '#7c3aed', category: 'education' },
    { name: 'Automotive', icon: 'car', color: '#374151', category: 'automotive' },
    { name: 'Art & Design', icon: 'palette', color: '#ec4899', category: 'art' },
    { name: 'Pets & Animals', icon: 'dog', color: '#f97316', category: 'pets' },
    { name: 'Parenting & Kids', icon: 'baby', color: '#8b5cf6', category: 'parenting' },
    { name: 'Celebs & Actors', icon: 'star', color: '#fbbf24', category: 'celebs' },
  ];

  const filterOptions = [
    { label: 'Verified', value: 'verified', icon: 'check-decagram' },
    { label: 'Mumbai', value: 'mumbai', icon: 'map-marker' },
    { label: 'Delhi', value: 'delhi', icon: 'map-marker' },
    { label: 'High Engagement', value: 'high-engagement', icon: 'trending-up' },
    { label: 'Budget Friendly', value: 'budget', icon: 'currency-inr' },
  ];

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleSearch = async () => {
    if (!searchQuery.trim() && selectedFilters.length === 0) return;

    setLoading(true);
    try {
      const token = await user?.getIdToken();
      const response = await fetch('https://trendcollab.com/api/search', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: searchQuery,
          filters: selectedFilters,
        }),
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

  const toggleFilter = (filter: string) => {
    setSelectedFilters(prev => 
      prev.includes(filter) 
        ? prev.filter(f => f !== filter)
        : [...prev, filter]
    );
  };

  const handlePopularSearch = (searchText: string) => {
    setSearchQuery(searchText);
    handleSearch();
  };

  const NextGenCreatorCard = ({ creator }: { creator: Creator }) => (
    <TouchableOpacity style={styles.nextGenCreatorCard}>
      <View style={styles.creatorCardGlow} />
      <View style={styles.creatorCardContent}>
        <View style={styles.creatorHeader}>
          <View style={styles.creatorAvatarContainer}>
            <Avatar.Text
              size={64}
              label={creator.displayName[0]}
              style={styles.creatorAvatar}
              labelStyle={styles.creatorAvatarLabel}
            />
            {creator.isVerified && (
              <View style={styles.verifiedBadge}>
                <MaterialCommunityIcons name="check" size={14} color="#ffffff" />
              </View>
            )}
            <View style={styles.onlineStatus} />
          </View>
          <View style={styles.creatorInfo}>
            <Text style={styles.creatorName}>{creator.displayName}</Text>
            <View style={styles.creatorMetaRow}>
              <MaterialCommunityIcons name="map-marker" size={16} color="#6b7280" />
              <Text style={styles.creatorLocation}>{creator.location}</Text>
            </View>
            <View style={styles.creatorNiche}>
              <Text style={styles.nicheText}>{creator.niche}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.favoriteButton}>
            <MaterialCommunityIcons name="heart-outline" size={24} color="#dc2626" />
          </TouchableOpacity>
        </View>

        <Text style={styles.creatorBio} numberOfLines={2}>
          {creator.bio}
        </Text>

        <View style={styles.creatorStats}>
          <View style={styles.statItem}>
            <MaterialCommunityIcons name="account-group" size={20} color="#3b82f6" />
            <Text style={styles.statValue}>
              {creator.instagramFollowers >= 1000 
                ? `${(creator.instagramFollowers / 1000).toFixed(1)}K`
                : creator.instagramFollowers}
            </Text>
            <Text style={styles.statLabel}>Followers</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <MaterialCommunityIcons name="chart-line" size={20} color="#10b981" />
            <Text style={styles.statValue}>{creator.engagementRate}</Text>
            <Text style={styles.statLabel}>Engagement</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <MaterialCommunityIcons name="currency-inr" size={20} color="#f59e0b" />
            <Text style={styles.statValue}>₹{creator.connectionFee}</Text>
            <Text style={styles.statLabel}>Connect Fee</Text>
          </View>
        </View>

        <View style={styles.creatorActions}>
          <TouchableOpacity style={styles.viewProfileButton}>
            <MaterialCommunityIcons name="account" size={20} color="#6b7280" />
            <Text style={styles.viewProfileText}>View Profile</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.connectButton}>
            <MaterialCommunityIcons name="account-plus" size={20} color="#ffffff" />
            <Text style={styles.connectButtonText}>Connect</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#dc2626" translucent barStyle="light-content" />
      
      {/* Next-Gen Header */}
      <View style={styles.nextGenHeader}>
        <View style={styles.headerContent}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <MaterialCommunityIcons name="arrow-left" size={24} color="#ffffff" />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Discover Creators</Text>
            <Text style={styles.headerSubtitle}>AI-powered talent search</Text>
          </View>
          <TouchableOpacity style={styles.filterButton}>
            <MaterialCommunityIcons name="tune" size={24} color="#ffffff" />
            {selectedFilters.length > 0 && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{selectedFilters.length}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        style={styles.content} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Next-Gen Search Section */}
        <Animated.View style={[styles.searchSection, { opacity: fadeAnim }]}>
          <View style={styles.searchContainer}>
            <View style={styles.searchInputContainer}>
              <MaterialCommunityIcons name="robot" size={24} color="#dc2626" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search with AI intelligence..."
                placeholderTextColor="#9ca3af"
                value={searchQuery}
                onChangeText={setSearchQuery}
                onSubmitEditing={handleSearch}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <MaterialCommunityIcons name="close-circle" size={20} color="#9ca3af" />
                </TouchableOpacity>
              )}
            </View>
            <TouchableOpacity style={styles.searchButton} onPress={handleSearch}>
              {loading ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <MaterialCommunityIcons name="magnify" size={24} color="#ffffff" />
              )}
            </TouchableOpacity>
          </View>

          <Text style={styles.searchHint}>
            Try "beauty creators in Mumbai" or "tech reviewers with high engagement"
          </Text>
        </Animated.View>

        {/* Filters Section */}
        <View style={styles.filtersSection}>
          <Text style={styles.filtersTitle}>Quick Filters</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filtersScroll}>
            {filterOptions.map((filter) => (
              <TouchableOpacity
                key={filter.value}
                style={[
                  styles.filterChip,
                  selectedFilters.includes(filter.value) && styles.filterChipSelected
                ]}
                onPress={() => toggleFilter(filter.value)}
              >
                <MaterialCommunityIcons 
                  name={filter.icon as any} 
                  size={18} 
                  color={selectedFilters.includes(filter.value) ? '#ffffff' : '#6b7280'} 
                />
                <Text style={[
                  styles.filterChipText,
                  selectedFilters.includes(filter.value) && styles.filterChipTextSelected
                ]}>
                  {filter.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Popular Searches */}
        {creators.length === 0 && !loading && (
          <View style={styles.popularSection}>
            <Text style={styles.popularTitle}>Popular Searches</Text>
            <Text style={styles.popularSubtitle}>Discover trending creator categories</Text>
            <Text style={styles.itemCountDebug}>🚨 JAN 29 UPDATE: Total items: {popularSearches.length} - Timestamp: {Date.now()}</Text>
            <ScrollView 
              style={styles.popularScrollContainer}
              showsVerticalScrollIndicator={true}
              nestedScrollEnabled={true}
            >
              {popularSearches.map((search, index) => (
                <View key={`${search.name}-${index}`} style={{ marginBottom: 12 }}>
                  <TouchableOpacity
                    style={[styles.popularCard, { borderLeftColor: search.color }]}
                    onPress={() => handlePopularSearch(search.name)}
                  >
                    <View style={[styles.popularIcon, { backgroundColor: search.color + '20' }]}>
                      <MaterialCommunityIcons name={search.icon as any} size={28} color={search.color} />
                    </View>
                    <Text style={styles.popularText}>{search.name}</Text>
                    <MaterialCommunityIcons name="chevron-right" size={20} color="#9ca3af" />
                  </TouchableOpacity>
                  <Text style={styles.debugItemText}>Item {index + 1}: {search.name} (Icon: {search.icon})</Text>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Search Results */}
        {creators.length > 0 && (
          <View style={styles.resultsSection}>
            <View style={styles.resultsHeader}>
              <Text style={styles.resultsTitle}>Search Results</Text>
              <Text style={styles.resultsCount}>{creators.length} creators found</Text>
            </View>
            
            {creators.map((creator) => (
              <NextGenCreatorCard key={creator.id} creator={creator} />
            ))}
          </View>
        )}

        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#dc2626" />
            <Text style={styles.loadingText}>Searching creators...</Text>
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
  nextGenHeader: {
    backgroundColor: '#dc2626',
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingBottom: 24,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  backButton: {
    padding: 8,
    marginRight: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 20,
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#ffffff',
  },
  headerSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '500',
    marginTop: 2,
  },
  filterButton: {
    position: 'relative',
    padding: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 20,
  },
  filterBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#fbbf24',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    marginTop: -12,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  searchSection: {
    padding: 20,
    paddingTop: 32,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    marginBottom: 12,
    gap: 12,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#111827',
    fontWeight: '500',
  },
  searchButton: {
    backgroundColor: '#dc2626',
    padding: 16,
    borderRadius: 20,
    marginRight: 4,
  },
  searchHint: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    fontWeight: '500',
  },
  filtersSection: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  filtersTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  filtersScroll: {
    flexDirection: 'row',
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 12,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    gap: 8,
  },
  filterChipSelected: {
    backgroundColor: '#dc2626',
    borderColor: '#dc2626',
  },
  filterChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  filterChipTextSelected: {
    color: '#ffffff',
  },
  popularSection: {
    paddingHorizontal: 20,
    marginBottom: 32,
  },
  popularTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 8,
  },
  popularSubtitle: {
    fontSize: 16,
    color: '#6b7280',
    fontWeight: '500',
    marginBottom: 24,
  },
  popularScrollContainer: {
    maxHeight: 600,
  },
  itemCountDebug: {
    fontSize: 14,
    color: '#dc2626',
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  debugItemText: {
    fontSize: 12,
    color: '#6b7280',
    fontStyle: 'italic',
    marginTop: 4,
    paddingLeft: 20,
  },
  popularGrid: {
    gap: 12,
  },
  popularCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 16,
    borderLeftWidth: 4,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  popularIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  popularText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  resultsSection: {
    paddingHorizontal: 20,
  },
  resultsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  resultsTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111827',
  },
  resultsCount: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '600',
  },
  nextGenCreatorCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    marginBottom: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    position: 'relative',
    overflow: 'hidden',
  },
  creatorCardGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: '#dc2626',
  },
  creatorCardContent: {
    padding: 20,
  },
  creatorHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  creatorAvatarContainer: {
    position: 'relative',
    marginRight: 16,
  },
  creatorAvatar: {
    backgroundColor: '#dc2626',
  },
  creatorAvatarLabel: {
    color: '#ffffff',
    fontWeight: '700',
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: '#10b981',
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#ffffff',
  },
  onlineStatus: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#10b981',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  creatorInfo: {
    flex: 1,
  },
  creatorName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
  },
  creatorMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 4,
  },
  creatorLocation: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  creatorNiche: {
    backgroundColor: 'rgba(220, 38, 38, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  nicheText: {
    fontSize: 12,
    color: '#dc2626',
    fontWeight: '600',
  },
  favoriteButton: {
    padding: 8,
    backgroundColor: 'rgba(220, 38, 38, 0.1)',
    borderRadius: 16,
  },
  creatorBio: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
    marginBottom: 16,
  },
  creatorStats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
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
  creatorActions: {
    flexDirection: 'row',
    gap: 12,
  },
  viewProfileButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8fafc',
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    gap: 8,
  },
  viewProfileText: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '600',
  },
  connectButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#dc2626',
    paddingVertical: 12,
    borderRadius: 16,
    gap: 8,
  },
  connectButtonText: {
    fontSize: 14,
    color: '#ffffff',
    fontWeight: '600',
  },
  loadingContainer: {
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    fontSize: 16,
    color: '#6b7280',
    fontWeight: '600',
    marginTop: 16,
  },
  bottomSpacing: {
    height: 40,
  },
});