import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  SafeAreaView,
  TextInput,
  FlatList,
  Alert,
  Linking,
  ActivityIndicator,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Animated,
} from 'react-native';
import { Avatar } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config/api';

// Cache utilities for performance optimization
const CACHE_KEYS = {
  POPULAR_CREATORS: 'popular_creators',
  SEARCH_RESULTS: 'search_results_',
  LAST_SEARCH: 'last_search_query'
};

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes in milliseconds

const cacheUtils = {
  set: (key: string, data: any) => {
    const cacheItem = {
      data,
      timestamp: Date.now(),
      expires: Date.now() + CACHE_DURATION
    };
    // Using a simple in-memory cache for now
    (global as any).searchCache = (global as any).searchCache || {};
    (global as any).searchCache[key] = cacheItem;
  },
  
  get: (key: string) => {
    const cache = (global as any).searchCache || {};
    const item = cache[key];
    if (!item || Date.now() > item.expires) {
      return null;
    }
    return item.data;
  },
  
  clear: (keyPattern?: string) => {
    if (!keyPattern) {
      (global as any).searchCache = {};
      return;
    }
    const cache = (global as any).searchCache || {};
    Object.keys(cache).forEach(key => {
      if (key.includes(keyPattern)) {
        delete cache[key];
      }
    });
  }
};

interface Creator {
  id: number;
  displayName: string;
  niche: string;
  location: string;
  instagramFollowers: number;
  youtubeSubscribers?: number;
  engagementRate: string;
  connectionFee: number;
  profileImage: string;
  isVerified: boolean;
  bio: string;
  instagramHandle?: string;
  youtubeChannel?: string;
  contactEmail?: string;
  whatsappNumber?: string;
  isConnected?: boolean;
  isExclusive?: boolean;
  agencyName?: string;
}

const WebInspiredSearchScreen = ({ navigation }: any) => {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [creators, setCreators] = useState<Creator[]>([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(false);
  const [isDataLoaded, setIsDataLoaded] = useState(false);

  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [connections, setConnections] = useState<any[]>([]);
  const [socialAccess, setSocialAccess] = useState<{[key: number]: boolean}>({});
  const [showSocialModal, setShowSocialModal] = useState<{visible: boolean, creator: Creator | null}>({visible: false, creator: null});
  const [showSortModal, setShowSortModal] = useState(false);
  const [sortBy, setSortBy] = useState<string>('followers');
  const [sortOrder, setSortOrder] = useState<string>('desc');
  const [showCampaignModal, setShowCampaignModal] = useState(false);
  const [selectedCreator, setSelectedCreator] = useState<any>(null);
  const [campaignLists, setCampaignLists] = useState<any[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState('');
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [newCampaignName, setNewCampaignName] = useState('');
  const [userType, setUserType] = useState<string | null>(null);
  const [showConnectionModal, setShowConnectionModal] = useState(false);
  const [connectionCreator, setConnectionCreator] = useState<Creator | null>(null);
  const [connectingInProgress, setConnectingInProgress] = useState(false);



  const popularTags = [
    { name: 'UGC Creators', icon: 'camera' },
    { name: 'Trusted Creators', icon: 'shield-check' },
    { name: 'Meme Pages', icon: 'emoticon-happy' },
    { name: 'News & Publishers', icon: 'newspaper' },
    { name: 'Comedy', icon: 'theater' },
    { name: 'Tech Reviewers', icon: 'cellphone' },
    { name: 'Fitness & Health', icon: 'dumbbell' },
    { name: 'Lifestyle & Living', icon: 'home-heart' },
    { name: 'Travel & Places', icon: 'airplane' },
    { name: 'Business & Startups', icon: 'briefcase' },
    { name: 'Home & Decor', icon: 'home-variant' },
    { name: 'Gaming', icon: 'gamepad-variant' },
    { name: 'Food & Kitchen', icon: 'food' },
    { name: 'Technology', icon: 'laptop' },
    { name: 'Sports', icon: 'soccer' },
    { name: 'Finance & Investments', icon: 'currency-inr' },
    { name: 'Entertainment', icon: 'movie' },
    { name: 'Education', icon: 'school' },
    { name: 'Automotive', icon: 'car' },
    { name: 'Art & Design', icon: 'palette' },
    { name: 'Pets & Animals', icon: 'dog' },
    { name: 'Parenting & Kids', icon: 'baby' },
    { name: 'Celebs & Actors', icon: 'star' },
  ];

  useEffect(() => {
    // Only load data if not already loaded to prevent reloading on screen switch
    if (!isDataLoaded) {
      setInitialLoading(true);
      Promise.all([
        loadPopularCreators(),
        loadConnections(),
        fetchUserType()
      ]).then(() => {
        setIsDataLoaded(true);
        setInitialLoading(false);
      }).catch(error => {
        console.error('Error loading initial data:', error);
        setInitialLoading(false);
      });
    }
  }, [isDataLoaded]);



  const fetchUserType = async () => {
    try {
      const token = await user?.getIdToken();
      if (!token) return;

      const response = await fetch(`${API_BASE_URL}/api/auth/user`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const userData = await response.json();

        setUserType(userData.userType || userData.user_type);
      }
    } catch (error) {
      console.error('Error fetching user type:', error);
    }
  };

  // Load connections in background without blocking UI
  const loadConnections = async () => {
    try {
      // Check cache first
      const cachedConnections = cacheUtils.get('user_connections');
      if (cachedConnections) {
        setConnections(cachedConnections);
      }

      const token = await user?.getIdToken();
      if (!token) return;

      const response = await fetch(`${API_BASE_URL}/api/connections`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setConnections(data);
        // Cache connections for 3 minutes
        cacheUtils.set('user_connections', data);
      }
    } catch (error) {
      console.error('Error loading connections:', error);
    }
  };

  const checkSocialAccess = async (creatorId: number) => {
    try {
      const token = await user?.getIdToken();
      if (!token) return false;

      const response = await fetch(`${API_BASE_URL}/api/social-media-access/${creatorId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        return data.hasAccess || false;
      }
      return false;
    } catch (error) {
      console.error('Error checking social access:', error);
      return false;
    }
  };

  const handleSocialAccessPurchase = async (creator: Creator) => {
    try {
      const token = await user?.getIdToken();
      if (!token) return;

      Alert.alert(
        'Purchase Social Media Access',
        `Get permanent access to ${creator.displayName}'s social media profiles for 25 coins.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Pay 25 Coins', 
            onPress: async () => {
              const response = await fetch(`${API_BASE_URL}/api/social-media-access/purchase`, {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json'
                },
                body: JSON.stringify({ creatorId: creator.id })
              });

              if (response.ok) {
                setSocialAccess(prev => ({ ...prev, [creator.id]: true }));
                Alert.alert('Success!', 'You now have permanent access to this creator\'s social media profiles.');
              } else {
                const error = await response.text();
                Alert.alert('Error', error || 'Failed to purchase social media access');
              }
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error purchasing social access:', error);
      Alert.alert('Error', 'Failed to purchase social media access');
    }
  };

  // Load popular creators with caching
  const loadPopularCreators = async () => {
    try {
      // Check cache first
      const cachedCreators = cacheUtils.get(CACHE_KEYS.POPULAR_CREATORS);
      if (cachedCreators) {
        setCreators(cachedCreators);
        setInitialLoading(false);
        return cachedCreators;
      }

      const token = await user?.getIdToken();
      if (!token) return [];

      const response = await fetch(`${API_BASE_URL}/api/creators/popular`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        const newCreators = data.map((creator: any) => ({
          ...creator,
          isConnected: connections.some((conn: any) => conn.creatorId === creator.id),
        }));

        // Cache the popular creators
        cacheUtils.set(CACHE_KEYS.POPULAR_CREATORS, newCreators);
        setCreators(newCreators);
        setInitialLoading(false);
        
        // Load social access in background without blocking UI
        setTimeout(() => loadSocialAccessInBackground(newCreators), 100);
        
        return newCreators;
      }
    } catch (error) {
      console.error('Error loading popular creators:', error);
      setInitialLoading(false);
    }
    return [];
  };

  // Load social access in background without blocking UI
  const loadSocialAccessInBackground = async (creators: Creator[]) => {
    try {
      const accessMap: {[key: number]: boolean} = {};
      for (const creator of creators) {
        accessMap[creator.id] = await checkSocialAccess(creator.id);
      }
      setSocialAccess(prev => ({ ...prev, ...accessMap }));
    } catch (error) {
      console.error('Error loading social access:', error);
    }
  };

  const loadCreators = async (pageNum = 1, append = false) => {
    if (pageNum === 1) {
      setLoading(true);
      setPage(1);
      setHasMore(true);
    } else {
      setLoadingMore(true);
    }
    
    try {
      const token = await user?.getIdToken();
      if (!token) return;

      const offset = (pageNum - 1) * 10;
      const response = await fetch(`${API_BASE_URL}/api/creators?browse=true&limit=10&offset=${offset}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        const newCreators = data.map((creator: any) => {
          const isConnected = connections.some((conn: any) => conn.creatorId === creator.id);
          
          return {
            ...creator,
            isConnected,
          };
        });

        // Load social access in background without blocking UI
        setTimeout(() => {
          loadSocialAccessInBackground(newCreators);
        }, 200);

        if (append) {
          setCreators(prev => [...prev, ...newCreators]);
        } else {
          setCreators(newCreators);
        }

        // Check if we have more data
        if (newCreators.length < 10) {
          setHasMore(false);
        }
      }
    } catch (error) {
      console.error('Error loading creators:', error);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const handleSearch = async (query: string) => {
    if (!query.trim()) {
      loadPopularCreators();
      return;
    }

    // Check cache first
    const cacheKey = CACHE_KEYS.SEARCH_RESULTS + query.toLowerCase();
    const cachedResults = cacheUtils.get(cacheKey);
    if (cachedResults) {
      setCreators(cachedResults);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const token = await user?.getIdToken();
      if (!token) return;

      // Use AI-powered search endpoint matching web version
      const response = await fetch(`${API_BASE_URL}/api/creators/ai-search`, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          query: query,
          includeExternal: false
        }),
      });

      if (response.ok) {
        const data = await response.json();
        console.log('🎯 AI Search Raw Results:', data);
        
        // Map database field names to interface field names
        const mappedCreators = (data.creators || []).map((creator: any) => {
          console.log('🔍 Creator field mapping:', {
            displayName: creator.displayName,
            isExclusivelyManaged: creator.isExclusivelyManaged,
            is_exclusively_managed: creator.is_exclusively_managed,
            isExclusive: creator.isExclusive,
            final_mapped: creator.isExclusivelyManaged || creator.is_exclusively_managed || creator.isExclusive
          });
          
          return {
            ...creator,
            isExclusive: creator.isExclusivelyManaged || creator.is_exclusively_managed || creator.isExclusive
          };
        });
        
        // Cache the search results
        cacheUtils.set(cacheKey, mappedCreators);
        setCreators(mappedCreators);
        console.log('🎯 Mapped Creators:', mappedCreators);
      } else {
        console.error('AI Search Error:', response.status, response.statusText);
        Alert.alert('Search Error', 'Failed to process your search query. Please try again.');
      }
    } catch (error) {
      console.error('Error searching creators:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTagPress = (tag: { name: string; icon: string }) => {
    setSearchQuery(tag.name);
    handleSearch(tag.name);
  };

  const loadMore = () => {
    if (!loadingMore && hasMore) {
      const nextPage = page + 1;
      setPage(nextPage);
      loadCreators(nextPage, true);
    }
  };

  const handleConnect = async (creator: Creator) => {
    try {
      const token = await user?.getIdToken();
      if (!token) return;

      // Check wallet balance first
      const walletRes = await fetch(`${API_BASE_URL}/api/wallet`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (walletRes.ok) {
        const walletData = await walletRes.json();
        if (walletData.balance < creator.connectionFee) {
          Alert.alert(
            '💰 Insufficient Coins',
            `You need ${creator.connectionFee} coins to connect with ${creator.displayName}. Your current balance is ${walletData.balance} coins.`,
            [
              { text: 'Cancel', style: 'cancel' },
              { text: '💳 Buy Coins', onPress: () => navigation.navigate('Wallet') }
            ]
          );
          return;
        }

        // Open connection modal instead of alert
        setConnectionCreator(creator);
        setShowConnectionModal(true);
      }
    } catch (error) {
      console.error('Error checking wallet:', error);
      Alert.alert('Error', 'Failed to check wallet balance');
    }
  };

  const processConnection = async (creator: Creator) => {
    if (connectingInProgress) return;
    
    setConnectingInProgress(true);
    try {
      const token = await user?.getIdToken();
      if (!token) return;

      const response = await fetch(`${API_BASE_URL}/api/connections`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ creatorId: creator.id })
      });

      if (response.ok) {
        // Update creator status to connected
        setCreators(prev => prev.map(c => 
          c.id === creator.id ? { ...c, isConnected: true } : c
        ));
        
        // Close the connection modal
        setShowConnectionModal(false);
        setConnectionCreator(null);
        
        // Reload connections to get updated contact info
        loadConnections();
        
        Alert.alert(
          '✅ Connection Successful!', 
          `Connected with ${creator.displayName}! Contact details are now available on their profile card.`
        );
      } else {
        const error = await response.text();
        Alert.alert('Error', error || 'Failed to connect with creator');
      }
    } catch (error) {
      console.error('Error connecting with creator:', error);
      Alert.alert('Error', 'Failed to connect with creator');
    } finally {
      setConnectingInProgress(false);
    }
  };

  const getInitials = (name: string) => {
    return name?.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'U';
  };

  const formatFollowers = (count: number | undefined | null) => {
    if (!count || count === 0) return '0';
    if (count >= 1000000) {
      return `${(count / 1000000).toFixed(1)}M`;
    } else if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}K`;
    }
    return count.toString();
  };

  const loadCampaignLists = async () => {
    try {
      console.log('Loading campaign lists...');
      const token = await user?.getIdToken();
      if (!token) {
        console.log('No auth token available');
        return;
      }

      console.log('Making API call to:', `${API_BASE_URL}/api/campaign-lists`);
      const response = await fetch(`${API_BASE_URL}/api/campaign-lists`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      console.log('Response status:', response.status);
      if (response.ok) {
        const lists = await response.json();
        console.log('Campaign lists received:', lists);
        console.log('Setting campaign lists state...');
        setCampaignLists(lists || []);
        console.log('State should be updated with', lists.length, 'lists');
      } else {
        console.log('Failed to load campaign lists:', response.statusText);
        setCampaignLists([]);
      }
    } catch (error) {
      console.error('Error loading campaign lists:', error);
      setCampaignLists([]);
    }
  };

  const handleAddToCampaign = async (creator: any) => {
    console.log('=== CAMPAIGN MODAL OPENING ===');
    console.log('Selected creator:', creator.displayName);
    setSelectedCreator(creator);
    console.log('Loading campaign lists...');
    await loadCampaignLists();
    console.log('Current campaign lists state:', campaignLists);
    setShowCampaignModal(true);
    console.log('Modal should now be visible');
  };

  const closeCampaignModal = () => {
    setShowCampaignModal(false);
    setSelectedCreator(null);
    setSelectedCampaign('');
    setIsCreatingNew(false);
    setNewCampaignName('');
  };

  const handleSort = (sortType: string) => {
    setSortBy(sortType);
    
    const sortedCreators = [...creators].sort((a, b) => {
      switch (sortType) {
        case 'followers':
          return b.instagramFollowers - a.instagramFollowers;
        case 'location':
          return a.location.localeCompare(b.location);
        case 'connectionFee':
          return a.connectionFee - b.connectionFee;
        default:
          return 0;
      }
    });
    
    setCreators(sortedCreators);
    setShowSortModal(false);
  };

  const handleCreateCampaign = async () => {
    if (!newCampaignName.trim()) return;

    try {
      const token = await user?.getIdToken();
      if (!token) return;

      const response = await fetch(`${API_BASE_URL}/api/campaign-lists`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: newCampaignName.trim() })
      });

      if (response.ok) {
        const newCampaign = await response.json();
        // Add creator to the newly created campaign
        await addCreatorToCampaign(newCampaign.id, selectedCreator.id);
        closeCampaignModal();
        Alert.alert('Success', `${selectedCreator.displayName} added to new campaign "${newCampaign.name}"!`);
      } else {
        Alert.alert('Error', 'Failed to create campaign. Please try again.');
      }
    } catch (error) {
      console.error('Error creating campaign:', error);
      Alert.alert('Error', 'Something went wrong. Please try again.');
    }
  };

  const addCreatorToCampaign = async (campaignId: number, creatorId: number) => {
    try {
      const token = await user?.getIdToken();
      if (!token) return;

      const response = await fetch(`${API_BASE_URL}/api/campaign-lists/${campaignId}/creators`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ creatorId })
      });

      return response.ok;
    } catch (error) {
      console.error('Error adding creator to campaign:', error);
      return false;
    }
  };

  const handleAddToSelectedCampaign = async () => {
    if (!selectedCampaign || !selectedCreator) {
      Alert.alert('Error', 'Please select a campaign first');
      return;
    }

    try {
      const success = await addCreatorToCampaign(parseInt(selectedCampaign), selectedCreator.id);
      if (success) {
        const selectedCampaignName = campaignLists.find(c => c.id.toString() === selectedCampaign)?.name || 'campaign';
        closeCampaignModal();
        Alert.alert('Success', `${selectedCreator.displayName} added to "${selectedCampaignName}"!`);
      } else {
        Alert.alert('Error', 'Failed to add creator to campaign. Please try again.');
      }
    } catch (error) {
      console.error('Error adding creator to campaign:', error);
      Alert.alert('Error', 'Something went wrong. Please try again.');
    }
  };

  const handleAddToExistingCampaign = async () => {
    if (!selectedCampaign || !selectedCreator) return;

    const success = await addCreatorToCampaign(parseInt(selectedCampaign), selectedCreator.id);
    
    if (success) {
      const campaign = campaignLists.find(c => c.id === parseInt(selectedCampaign));
      Alert.alert('Success', `${selectedCreator.displayName} added to "${campaign?.name}"!`);
      setShowCampaignModal(false);
      setSelectedCampaign('');
    } else {
      Alert.alert('Error', 'Failed to add creator to campaign. Please try again.');
    }
  };

  const renderCreator = ({ item }: { item: Creator }) => (
    <TouchableOpacity style={styles.creatorCard}>
      <View style={styles.creatorHeader}>
        <View style={styles.creatorInfo}>
          {item.profileImage ? (
            <Avatar.Image size={48} source={{ uri: item.profileImage }} />
          ) : (
            <Avatar.Text
              size={48}
              label={getInitials(item.displayName)}
              style={styles.avatarText}
            />
          )}
          <View style={styles.creatorDetails}>
            <View style={styles.nameRow}>
              <Text style={styles.creatorName}>
                {String(item.displayName || 'Unknown Creator')}
                {item.isExclusive ? (
                  <Text style={styles.exclusiveBadge}> Exclusive</Text>
                ) : null}
              </Text>
              {item.isVerified ? (
                <MaterialCommunityIcons name="check-decagram" size={16} color="#059669" />
              ) : null}

            </View>
            <Text style={styles.creatorNiche}>{String(item.niche || 'No niche specified')}</Text>
            <Text style={styles.creatorLocation}>{String(item.location || 'Location not specified')}</Text>
          </View>
        </View>
        <View style={styles.rightSection}>
          <Text style={styles.connectionFee}>₹{String(item.connectionFee || 0)}</Text>
          
          {/* Social Media Access Section */}
          <View style={styles.socialAccessSection}>
            {item.instagramHandle ? (
              <View style={styles.accessRow}>
                <MaterialCommunityIcons name="instagram" size={16} color="#e1306c" />
                <TouchableOpacity 
                  style={styles.reviewButton}
                  onPress={() => socialAccess[item.id] === true ? 
                    Linking.openURL(`https://instagram.com/${item.instagramHandle}`) : 
                    handleSocialAccessPurchase(item)
                  }
                >
                  <Text style={styles.reviewText}>
                    {socialAccess[item.id] === true ? 'View' : 'Review'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}
            {item.youtubeChannel ? (
              <View style={styles.accessRow}>
                <MaterialCommunityIcons name="youtube" size={16} color="#ff0000" />
                <TouchableOpacity 
                  style={styles.reviewButton}
                  onPress={() => socialAccess[item.id] === true ? 
                    Linking.openURL(`https://youtube.com/${item.youtubeChannel}`) : 
                    handleSocialAccessPurchase(item)
                  }
                >
                  <Text style={styles.reviewText}>
                    {socialAccess[item.id] === true ? 'View' : 'Review'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </View>

        </View>
      </View>

      <Text style={styles.creatorBio} numberOfLines={2}>
        {item.bio || 'No bio available'}
      </Text>

      <View style={styles.creatorStats}>
        <TouchableOpacity 
          style={styles.campaignButtonInStats}
          onPress={() => handleAddToCampaign(item)}
        >
          <MaterialCommunityIcons name="plus" size={14} color="#dc2626" />
          <Text style={styles.campaignButtonInStatsText}>Add to Campaign</Text>
        </TouchableOpacity>
        
        <View style={styles.stat}>
          <MaterialCommunityIcons name="instagram" size={16} color="#e1306c" />
          <Text style={styles.statText}>{formatFollowers(item.instagramFollowers)}</Text>
        </View>
        {item.youtubeChannel && item.youtubeSubscribers ? (
          <View style={styles.stat}>
            <MaterialCommunityIcons name="youtube" size={16} color="#ff0000" />
            <Text style={styles.statText}>{formatFollowers(item.youtubeSubscribers)}</Text>
          </View>
        ) : null}
        <View style={styles.stat}>
          <Text style={styles.statText}>{String(item.engagementRate || '0%')}</Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        {!item.isConnected ? (
          <TouchableOpacity 
            style={styles.connectButton}
            onPress={() => handleConnect(item)}
          >
            <Text style={styles.connectButtonText}>Connect - ₹{item.connectionFee}</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.connectedSection}>
            <View style={styles.connectedBadge}>
              <MaterialCommunityIcons name="check-circle" size={16} color="#059669" />
              <Text style={styles.connectedText}>Connected</Text>
            </View>
            
            {/* Contact Buttons - Only show when connected */}
            <View style={styles.contactButtons}>
              {item.contactEmail ? (
                <TouchableOpacity 
                  style={styles.contactButton}
                  onPress={() => Linking.openURL(`mailto:${item.contactEmail}`)}
                >
                  <MaterialCommunityIcons name="email" size={18} color="#ffffff" />
                  <Text style={styles.contactButtonText}>Email</Text>
                </TouchableOpacity>
              ) : null}
              {item.whatsappNumber ? (
                <TouchableOpacity 
                  style={styles.contactButton}
                  onPress={() => Linking.openURL(`whatsapp://send?phone=${item.whatsappNumber}`)}
                >
                  <MaterialCommunityIcons name="whatsapp" size={18} color="#ffffff" />
                  <Text style={styles.contactButtonText}>WhatsApp</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        )}

      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      
      {/* Main Search Container with Back Button and Filter */}
      <View style={styles.topSearchContainer}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#111827" />
        </TouchableOpacity>
        
        <View style={styles.searchBox}>
          <MaterialCommunityIcons name="magnify" size={20} color="#6b7280" />
          <TextInput
            style={styles.searchInput}
            placeholder="Find Hindi UGC Creator"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={() => handleSearch(searchQuery)}
            returnKeyType="search"
          />
          {searchQuery.length > 0 ? (
            <TouchableOpacity onPress={() => {
              setSearchQuery('');
              loadCreators();
            }}>
              <MaterialCommunityIcons name="close" size={20} color="#6b7280" />
            </TouchableOpacity>
          ) : null}
        </View>
        
        <TouchableOpacity onPress={() => setShowSortModal(true)} style={styles.filterButton}>
          <MaterialCommunityIcons name="sort" size={24} color="#6b7280" />
        </TouchableOpacity>
      </View>

      {/* Popular Suggestions - Horizontal Slider */}
      <View style={styles.suggestionsSection}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          style={styles.suggestionsSlider}
          contentContainerStyle={styles.suggestionsContainer}
        >
          {popularTags.map((tag, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.suggestionBox,
                searchQuery === tag.name && styles.activeSuggestionBox
              ]}
              onPress={() => handleTagPress(tag)}
            >
              <MaterialCommunityIcons 
                name={tag.icon as any} 
                size={24} 
                color={searchQuery === tag.name ? '#ffffff' : '#dc2626'} 
              />
              <Text style={[
                styles.suggestionBoxText,
                searchQuery === tag.name && styles.activeSuggestionBoxText
              ]}>{tag.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Results Count */}
      <View style={styles.resultsHeader}>
        <Text style={styles.resultsCount}>
          {initialLoading ? 'Loading creators...' : `${creators.length} creators found`}
        </Text>
        {searchQuery ? (
          <Text style={styles.searchQueryText}>
            for "{searchQuery}"
          </Text>
        ) : null}
      </View>

      {/* Creators List Container */}
      <View style={styles.creatorsSection}>
        {initialLoading ? (
          // Show skeleton cards during initial load
          <ScrollView contentContainerStyle={styles.listContainer}>
            {[1, 2, 3, 4, 5].map((index) => (
              <View key={index} style={[styles.creatorCard, { opacity: 0.7 }]}>
                <View style={styles.creatorHeader}>
                  <View style={styles.creatorInfo}>
                    <View style={[styles.avatar, { backgroundColor: '#e5e7eb' }]} />
                    <View style={styles.creatorDetails}>
                      <View style={[styles.skeletonLine, { width: '70%', height: 18 }]} />
                      <View style={[styles.skeletonLine, { width: '50%', height: 14, marginTop: 4 }]} />
                      <View style={[styles.skeletonLine, { width: '60%', height: 14, marginTop: 4 }]} />
                    </View>
                  </View>
                  <View style={styles.rightSection}>
                    <View style={[styles.skeletonLine, { width: 80, height: 16, marginBottom: 8 }]} />
                    <View style={[styles.skeletonLine, { width: 60, height: 12, marginBottom: 4 }]} />
                    <View style={[styles.skeletonLine, { width: 50, height: 12 }]} />
                  </View>
                </View>
                
                {/* Stats section skeleton */}
                <View style={[styles.statsContainer, { marginTop: 12 }]}>
                  <View style={[styles.skeletonLine, { width: '45%', height: 14 }]} />
                  <View style={[styles.skeletonLine, { width: '45%', height: 14 }]} />
                </View>
                
                {/* Action button skeleton */}
                <View style={styles.actionButtons}>
                  <View style={[styles.skeletonLine, { width: '60%', height: 40, borderRadius: 8 }]} />
                </View>
              </View>
            ))}
          </ScrollView>
        ) : (
          <FlatList
            data={creators}
            renderItem={renderCreator}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
            refreshing={loading}
            onRefresh={() => loadPopularCreators()}
            onEndReached={loadMore}
            onEndReachedThreshold={0.1}
            ListFooterComponent={() => (
              loadingMore ? (
                <View style={styles.loadingMore}>
                  <ActivityIndicator size="small" color="#dc2626" />
                  <Text style={styles.loadingMoreText}>Loading more creators...</Text>
                </View>
              ) : null
            )}
          />
        )}
      </View>

      {/* Sort Modal */}
      <Modal
        visible={showSortModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowSortModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.sortModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Sort Creators</Text>
              <TouchableOpacity onPress={() => setShowSortModal(false)}>
                <MaterialCommunityIcons name="close" size={24} color="#6b7280" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.sortOptions}>
              <Text style={styles.sortLabel}>Sort by:</Text>
              
              <TouchableOpacity 
                style={[styles.sortOption, sortBy === 'followers' && styles.sortOptionActive]}
                onPress={() => handleSort('followers')}
              >
                <Text style={[styles.sortOptionText, sortBy === 'followers' && styles.sortOptionTextActive]}>
                  Followers
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.sortOption, sortBy === 'location' && styles.sortOptionActive]}
                onPress={() => handleSort('location')}
              >
                <Text style={[styles.sortOptionText, sortBy === 'location' && styles.sortOptionTextActive]}>
                  Location
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.sortOption, sortBy === 'connectionFee' && styles.sortOptionActive]}
                onPress={() => handleSort('connectionFee')}
              >
                <Text style={[styles.sortOptionText, sortBy === 'connectionFee' && styles.sortOptionTextActive]}>
                  Connection Fee
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Campaign Modal */}
      <Modal
        visible={showCampaignModal}
        transparent={true}
        animationType="slide"
        onRequestClose={closeCampaignModal}
      >
        <KeyboardAvoidingView 
          style={styles.campaignModalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 20}
        >
          <SafeAreaView style={styles.campaignModalSafeArea}>
            <View style={styles.campaignModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Add {String(selectedCreator?.displayName || 'Creator')} to Campaign
              </Text>
              <TouchableOpacity onPress={closeCampaignModal}>
                <MaterialCommunityIcons name="close" size={24} color="#6b7280" />
              </TouchableOpacity>
            </View>
            
            {campaignLists && campaignLists.length > 0 ? (
              // Show existing campaigns and create new option
              <View style={styles.campaignOptionsContainer}>
                {!isCreatingNew ? (
                  <>
                    <Text style={styles.sectionTitle}>Select Campaign:</Text>
                    
                    <ScrollView style={styles.campaignList}>
                      {campaignLists.map((campaign) => (
                        <TouchableOpacity
                          key={campaign.id}
                          style={[
                            styles.campaignOption,
                            selectedCampaign === campaign.id.toString() && styles.campaignOptionSelected
                          ]}
                          onPress={() => setSelectedCampaign(campaign.id.toString())}
                        >
                          <MaterialCommunityIcons name="folder" size={20} color="#6b7280" />
                          <Text style={styles.campaignOptionText}>{campaign.name}</Text>
                          {selectedCampaign === campaign.id.toString() ? (
                            <MaterialCommunityIcons name="check" size={20} color="#dc2626" />
                          ) : null}
                        </TouchableOpacity>
                      ))}
                      
                      {/* Create New Campaign Option */}
                      <TouchableOpacity
                        style={styles.createNewOption}
                        onPress={() => setIsCreatingNew(true)}
                      >
                        <MaterialCommunityIcons name="plus-circle" size={20} color="#dc2626" />
                        <Text style={styles.createNewOptionText}>Create New Campaign</Text>
                      </TouchableOpacity>
                    </ScrollView>
                    
                    <View style={styles.modalButtons}>
                      <TouchableOpacity 
                        style={styles.cancelButton}
                        onPress={closeCampaignModal}
                      >
                        <Text style={styles.cancelButtonText}>Cancel</Text>
                      </TouchableOpacity>
                      
                      <TouchableOpacity 
                        style={[styles.addButton, !selectedCampaign && styles.addButtonDisabled]}
                        onPress={handleAddToSelectedCampaign}
                        disabled={!selectedCampaign}
                      >
                        <Text style={styles.addButtonText}>Add to Campaign</Text>
                      </TouchableOpacity>
                    </View>
                  </>
                ) : (
                  // Create new campaign form
                  <View style={styles.createNewCampaignForm}>
                    <Text style={styles.sectionTitle}>Create New Campaign:</Text>
                    
                    <TextInput
                      style={styles.campaignNameInput}
                      placeholder="Enter campaign name"
                      value={newCampaignName}
                      onChangeText={setNewCampaignName}
                      autoFocus={true}
                    />
                    
                    <View style={styles.modalButtons}>
                      <TouchableOpacity 
                        style={styles.cancelButton}
                        onPress={() => {
                          setIsCreatingNew(false);
                          setNewCampaignName('');
                        }}
                      >
                        <Text style={styles.cancelButtonText}>Back</Text>
                      </TouchableOpacity>
                      
                      <TouchableOpacity 
                        style={[styles.addButton, !newCampaignName.trim() && styles.addButtonDisabled]}
                        onPress={handleCreateCampaign}
                        disabled={!newCampaignName.trim()}
                      >
                        <Text style={styles.addButtonText}>Create & Add</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>
            ) : (
              // No campaigns exist - show create new option
              <View style={styles.noCampaignsContainer}>
                <MaterialCommunityIcons name="plus-circle" size={48} color="#dc2626" />
                <Text style={styles.noCampaignsTitle}>No Campaigns Yet</Text>
                <Text style={styles.noCampaignsText}>Create your first campaign to organize creators</Text>
                
                <View style={styles.createCampaignContainer}>
                  <TextInput
                    style={styles.campaignNameInput}
                    placeholder="Enter campaign name"
                    value={newCampaignName}
                    onChangeText={setNewCampaignName}
                  />
                  <TouchableOpacity 
                    style={styles.createButton}
                    onPress={handleCreateCampaign}
                  >
                    <Text style={styles.createButtonText}>Create Campaign</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
            </View>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </Modal>

      {/* Custom Connection Modal */}
      <Modal
        visible={showConnectionModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowConnectionModal(false)}
      >
        <View style={styles.connectionModalOverlay}>
          <View style={styles.connectionModalContent}>
            {connectionCreator ? (
              <>
                {/* Header */}
                <View style={styles.connectionModalHeader}>
                  <Text style={styles.connectionModalTitle}>Connect with Creator</Text>
                  <TouchableOpacity onPress={() => setShowConnectionModal(false)}>
                    <MaterialCommunityIcons name="close" size={24} color="#666" />
                  </TouchableOpacity>
                </View>

                {/* Creator Info */}
                <View style={styles.creatorInfoSection}>
                  {connectionCreator.profileImage ? (
                    <Avatar.Image 
                      size={60} 
                      source={{ uri: connectionCreator.profileImage }}
                    />
                  ) : (
                    <Avatar.Text 
                      size={60} 
                      label={getInitials(connectionCreator.displayName)}
                      style={{ backgroundColor: '#dc2626' }}
                    />
                  )}
                  <View style={styles.creatorInfoText}>
                    <Text style={styles.connectionCreatorName}>{connectionCreator.displayName}</Text>
                    <Text style={styles.connectionCreatorNiche}>{connectionCreator.niche}</Text>
                    {connectionCreator.isVerified ? (
                      <View style={styles.verifiedBadge}>
                        <MaterialCommunityIcons name="check-decagram" size={16} color="#dc2626" />
                        <Text style={styles.verifiedText}>Verified</Text>
                      </View>
                    ) : null}
                  </View>
                </View>

                {/* Connection Fee */}
                <View style={styles.connectionFeeSection}>
                  <Text style={styles.connectionFeeLabel}>Connection Fee</Text>
                  <Text style={styles.connectionFeeAmount}>₹{connectionCreator.connectionFee}</Text>
                </View>

                {/* Exclusive Creator Warning */}
                {connectionCreator.isExclusive ? (
                  <View style={styles.exclusiveWarning}>
                    <MaterialCommunityIcons name="alert-circle" size={20} color="#f59e0b" />
                    <Text style={styles.exclusiveWarningText}>
                      This is an exclusive creator. After paying coins, you will connect to creator's agency who exclusively manages this creator.
                    </Text>
                  </View>
                ) : null}

                {/* Access Preview */}
                <View style={styles.accessPreviewSection}>
                  <Text style={styles.accessPreviewTitle}>After payment you will get access to:</Text>
                  <View style={styles.accessItems}>
                    {connectionCreator.whatsappNumber ? (
                      <View style={styles.accessItem}>
                        <MaterialCommunityIcons name="whatsapp" size={20} color="#25d366" />
                        <Text style={styles.accessItemText}>Creator's WhatsApp number</Text>
                      </View>
                    ) : null}
                    {connectionCreator.contactEmail ? (
                      <View style={styles.accessItem}>
                        <MaterialCommunityIcons name="email" size={20} color="#dc2626" />
                        <Text style={styles.accessItemText}>Creator's email address</Text>
                      </View>
                    ) : null}
                    {!connectionCreator.whatsappNumber && !connectionCreator.contactEmail ? (
                      <View style={styles.accessItem}>
                        <MaterialCommunityIcons name="information" size={20} color="#6b7280" />
                        <Text style={styles.accessItemText}>Contact information will be provided after connection</Text>
                      </View>
                    ) : null}
                  </View>
                </View>

                {/* Pay and Connect Button */}
                <TouchableOpacity 
                  style={[styles.payConnectButton, connectingInProgress && styles.payConnectButtonDisabled]}
                  onPress={() => processConnection(connectionCreator)}
                  disabled={connectingInProgress}
                >
                  {connectingInProgress ? (
                    <ActivityIndicator color="#ffffff" size="small" />
                  ) : (
                    <>
                      <MaterialCommunityIcons name="wallet" size={20} color="#ffffff" />
                      <Text style={styles.payConnectButtonText}>Pay {connectionCreator.connectionFee} Coins & Connect</Text>
                    </>
                  )}
                </TouchableOpacity>
                
                {/* Disclaimer Text */}
                <Text style={styles.disclaimerText}>
                  The connection fee is not the actual collaboration fee charged by creators. It is a fee users pay to access the creator's WhatsApp number or email for direct communication. If a creator has an "Exclusive" badge, you are connecting with the agency that manages the creator, not the creator directly. We recommend avoiding payments to creators who do not have a "Trusted" badge, as we cannot verify their authenticity.
                </Text>
              </>
            ) : null}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  topSearchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    gap: 12,
  },
  backButton: {
    padding: 4,
  },
  filterButton: {
    padding: 4,
  },
  searchContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    gap: 8,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#f9fafb',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
    marginLeft: 8,
  },
  searchButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#dc2626',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Suggestion section container
  suggestionsSection: {
    backgroundColor: '#ffffff',
    zIndex: 1,
    elevation: 1,
  },
  // Horizontal slider styles for square suggestion boxes
  suggestionsSlider: {
    backgroundColor: '#ffffff',
    paddingVertical: 16,
  },
  suggestionsContainer: {
    paddingHorizontal: 16,
    gap: 12,
  },
  // Creators section container
  creatorsSection: {
    flex: 1,
    backgroundColor: '#ffffff',
    marginTop: 8,
    zIndex: 0,
  },
  suggestionBox: {
    width: 80,
    height: 80,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#dc2626',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  activeSuggestionBox: {
    backgroundColor: '#dc2626',
    borderColor: '#dc2626',
  },
  suggestionBoxText: {
    fontSize: 10,
    color: '#dc2626',
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 12,
  },
  activeSuggestionBoxText: {
    color: '#ffffff',
  },
  // Legacy styles (keeping for compatibility)
  tagsContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#f8fafc',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#ffffff',
    borderRadius: 18,
    marginRight: 10,
    borderWidth: 1.5,
    borderColor: '#dc2626',
    gap: 6,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  activeTag: {
    backgroundColor: '#dc2626',
    borderColor: '#dc2626',
  },
  tagText: {
    fontSize: 13,
    color: '#dc2626',
    fontWeight: '600',
  },
  activeTagText: {
    color: '#ffffff',
  },
  resultsHeader: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#ffffff',
  },
  resultsCount: {
    fontSize: 14,
    color: '#6b7280',
  },
  searchQueryText: {
    fontSize: 12,
    color: '#9ca3af',
    fontStyle: 'italic',
    marginTop: 2,
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 100,
  },
  creatorCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginVertical: 6,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  creatorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  creatorInfo: {
    flexDirection: 'row',
    flex: 1,
  },
  avatarText: {
    backgroundColor: '#dc2626',
  },
  creatorDetails: {
    marginLeft: 12,
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  socialButtonsInline: {
    flexDirection: 'row',
    gap: 4,
    marginLeft: 6,
  },
  socialButtonSmall: {
    padding: 2,
  },
  creatorName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  exclusiveBadge: {
    fontSize: 12,
    fontWeight: '500',
    color: '#dc2626',
    fontStyle: 'italic',
  },
  creatorNiche: {
    fontSize: 14,
    color: '#dc2626',
    marginTop: 2,
  },
  creatorLocation: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  rightSection: {
    alignItems: 'flex-end',
  },
  connectionFee: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#dc2626',
    marginBottom: 8,
  },
  socialAccessSection: {
    alignItems: 'flex-end',
  },
  accessRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 6,
  },
  reviewButton: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#dc2626',
  },
  reviewText: {
    fontSize: 11,
    color: '#dc2626',
    fontWeight: '600',
  },
  campaignButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#dc2626',
    marginTop: 8,
    gap: 4,
  },
  campaignButtonText: {
    fontSize: 12,
    color: '#dc2626',
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  campaignModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  campaignModalSafeArea: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingTop: 60, // Account for status bar and navigation header
  },
  sortModal: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 20,
    maxHeight: '50%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  sortOptions: {
    gap: 12,
  },
  sortLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  sortOption: {
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#ffffff',
  },
  sortOptionActive: {
    borderColor: '#dc2626',
    backgroundColor: '#fef2f2',
  },
  sortOptionText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
  },
  sortOptionTextActive: {
    color: '#dc2626',
    fontWeight: '600',
  },
  campaignButtonInStats: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#dc2626',
    backgroundColor: '#ffffff',
    gap: 4,
  },
  campaignButtonInStatsText: {
    fontSize: 10,
    color: '#dc2626',
    fontWeight: '600',
  },
  creatorBio: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
    marginBottom: 12,
  },
  creatorStats: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
  },
  connectButton: {
    backgroundColor: '#dc2626',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  connectButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },
  // Enhanced UI styles
  actionButtons: {
    marginTop: 12,
  },
  connectedSection: {
    marginBottom: 8,
  },
  connectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0fdf4',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 8,
    gap: 4,
  },
  connectedText: {
    fontSize: 12,
    color: '#059669',
    fontWeight: '600',
  },
  contactButtons: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#059669',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 4,
    flex: 1,
  },
  contactButtonText: {
    fontSize: 12,
    color: '#ffffff',
    fontWeight: '600',
  },
  socialButtons: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
  },
  socialButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  loadingMore: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    gap: 8,
  },
  loadingMoreText: {
    fontSize: 14,
    color: '#6b7280',
  },
  campaignModal: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 30,
    maxHeight: '75%', // Reduced height for iPhone 6.1" compatibility
    minHeight: 400,   // Reduced minimum height
    marginTop: 'auto', // Push modal to bottom
  },
  noCampaignsContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  noCampaignsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginTop: 12,
    marginBottom: 8,
  },
  noCampaignsText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 20,
  },
  campaignOptionsContainer: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  campaignList: {
    maxHeight: 200,
    marginBottom: 16,
  },
  campaignOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: 8,
    backgroundColor: '#ffffff',
  },
  campaignOptionSelected: {
    borderColor: '#dc2626',
    backgroundColor: '#fef2f2',
  },
  campaignOptionText: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
    marginLeft: 8,
  },
  divider: {
    height: 1,
    backgroundColor: '#e5e7eb',
    marginVertical: 16,
  },
  createNewOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#dc2626',
    borderStyle: 'dashed',
    marginTop: 8,
    backgroundColor: '#fef2f2',
  },
  createNewOptionText: {
    flex: 1,
    fontSize: 14,
    color: '#dc2626',
    fontWeight: '600',
    marginLeft: 8,
  },
  createNewCampaignForm: {
    flex: 1,
  },
  createCampaignContainer: {
    marginTop: 12,
    gap: 12,
  },
  campaignNameInput: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 14,
    backgroundColor: '#ffffff',
  },
  createButton: {
    backgroundColor: '#dc2626',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  createButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#6b7280',
    fontSize: 14,
    fontWeight: '600',
  },
  addButton: {
    flex: 1,
    backgroundColor: '#dc2626',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  addButtonDisabled: {
    backgroundColor: '#d1d5db',
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  
  // Connection Modal Styles
  connectionModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  connectionModalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
    maxHeight: '80%',
  },
  connectionModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  connectionModalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#000000',
  },
  creatorInfoSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingVertical: 15,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    paddingHorizontal: 15,
  },
  creatorInfoText: {
    marginLeft: 15,
    flex: 1,
  },
  connectionCreatorName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000000',
    marginBottom: 4,
  },
  connectionCreatorNiche: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 6,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  verifiedText: {
    fontSize: 12,
    color: '#dc2626',
    fontWeight: '600',
  },
  connectionFeeSection: {
    backgroundColor: '#dc2626',
    borderRadius: 12,
    paddingVertical: 15,
    paddingHorizontal: 20,
    marginBottom: 20,
    alignItems: 'center',
  },
  connectionFeeLabel: {
    fontSize: 14,
    color: '#ffffff',
    marginBottom: 4,
  },
  connectionFeeAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  exclusiveWarning: {
    flexDirection: 'row',
    backgroundColor: '#fef3c7',
    padding: 15,
    borderRadius: 12,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#f59e0b',
  },
  exclusiveWarningText: {
    fontSize: 14,
    color: '#92400e',
    marginLeft: 10,
    flex: 1,
    lineHeight: 20,
  },
  accessPreviewSection: {
    marginBottom: 25,
  },
  accessPreviewTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
    marginBottom: 12,
  },
  accessItems: {
    gap: 10,
  },
  accessItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f9ff',
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#dc2626',
  },
  accessItemText: {
    fontSize: 14,
    color: '#1f2937',
    marginLeft: 10,
    fontWeight: '500',
  },
  payConnectButton: {
    backgroundColor: '#dc2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  payConnectButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  payConnectButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  disclaimerText: {
    fontSize: 12,
    color: '#6b7280',
    lineHeight: 16,
    marginTop: 16,
    paddingHorizontal: 8,
    textAlign: 'left',
  },
  
  // Skeleton loading styles
  skeletonLine: {
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    marginBottom: 4,
  },

});

export default WebInspiredSearchScreen;