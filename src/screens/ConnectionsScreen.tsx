import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Linking,
  Image,
  ActivityIndicator,
  Modal,
  TextInput,
  ScrollView,
  Animated,
  SafeAreaView,
  StatusBar
} from 'react-native';
import { MaterialIcons, AntDesign, FontAwesome } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config/api';

interface Connection {
  id: number;
  businessId: number;
  creatorId: number;
  status: string;
  createdAt: string;
  creator?: {
    id: number;
    displayName: string;
    contactEmail?: string;
    whatsappNumber?: string;
    instagramHandle?: string;
    youtubeChannel?: string;
    profileImage?: string;
    bio?: string;
    niche?: string;
    location?: string;
    engagementRate?: string;
    instagramFollowers?: number;
    youtubeSubscribers?: number;
  };
  business?: {
    id: number;
    businessName: string;
    contactEmail?: string;
    whatsappNumber?: string;
    logo?: string;
    website?: string;
    description?: string;
  };
}

// Skeleton Loading Component for Connections Screen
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
    <SafeAreaView style={skeletonStyles.container}>
      <StatusBar backgroundColor="#dc2626" barStyle="light-content" />
      
      {/* Header Skeleton */}
      <View style={skeletonStyles.header}>
        <SkeletonBox width={24} height={24} style={{ borderRadius: 12 }} />
        <SkeletonBox width={120} height={24} />
        <View style={{ width: 24 }} />
      </View>

      {/* Search and Filter Skeleton */}
      <View style={skeletonStyles.searchContainer}>
        <SkeletonBox width="100%" height={44} style={{ borderRadius: 22, marginBottom: 12 }} />
        <View style={skeletonStyles.filterRow}>
          {[1, 2, 3, 4].map((index) => (
            <SkeletonBox 
              key={index}
              width={index === 1 ? 70 : index === 2 ? 80 : index === 3 ? 90 : 60} 
              height={32} 
              style={{ borderRadius: 16, marginRight: 8 }} 
            />
          ))}
        </View>
      </View>

      {/* Connection Cards Skeleton */}
      <View style={skeletonStyles.listContainer}>
        {[1, 2, 3, 4, 5, 6].map((index) => (
          <View key={index} style={skeletonStyles.connectionCard}>
            <View style={skeletonStyles.connectionHeader}>
              {/* Profile Image Skeleton */}
              <SkeletonBox width={60} height={60} style={{ borderRadius: 30 }} />
              
              {/* Connection Info Skeleton */}
              <View style={skeletonStyles.connectionInfo}>
                <SkeletonBox width="85%" height={18} style={{ marginBottom: 6 }} />
                <SkeletonBox width="70%" height={14} style={{ marginBottom: 4 }} />
                <SkeletonBox width="60%" height={14} />
              </View>
            </View>
            
            {/* Action Buttons Skeleton */}
            <View style={skeletonStyles.actionsRow}>
              <SkeletonBox width={60} height={36} style={{ borderRadius: 18, marginRight: 8 }} />
              <SkeletonBox width={60} height={36} style={{ borderRadius: 18, marginRight: 8 }} />
              <SkeletonBox width={80} height={36} style={{ borderRadius: 18 }} />
            </View>
          </View>
        ))}
      </View>
    </SafeAreaView>
  );
};

const ConnectionsScreen: React.FC = () => {
  const [connections, setConnections] = useState<Connection[]>([]);
  const [displayedConnections, setDisplayedConnections] = useState<Connection[]>([]);
  const [filteredConnections, setFilteredConnections] = useState<Connection[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const ITEMS_PER_PAGE = 10;
  
  // Search and filtering states
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('all');
  const [showFilters, setShowFilters] = useState(false);
  
  // Campaign functionality states
  const [showCampaignModal, setShowCampaignModal] = useState(false);
  const [selectedCreator, setSelectedCreator] = useState<any>(null);
  const [campaignLists, setCampaignLists] = useState<any[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState('');
  const [modalMode, setModalMode] = useState<'select' | 'create'>('select');
  const [newCampaignName, setNewCampaignName] = useState('');
  const [userType, setUserType] = useState<string>('');
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchUserType();
      fetchConnections();
    }
  }, [user]);

  const fetchUserType = async () => {
    try {
      const token = await user?.getIdToken();
      if (!token) return;

      const response = await fetch(`${API_BASE_URL}/api/auth/user`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const userData = await response.json();
        setUserType(userData.userType || userData.user_type || '');
      }
    } catch (error) {
      console.error('Error fetching user type:', error);
    }
  };

  const fetchConnections = async () => {
    try {
      const token = await user?.getIdToken();
      if (!token) return;

      console.log('Fetching connections...');
      const response = await fetch(`${API_BASE_URL}/api/connections`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Connections fetched:', data.length, 'connections');
        setConnections(data);
        applyFilters(data, searchQuery, dateFilter);
      } else {
        console.error('Failed to fetch connections:', response.status);
      }
    } catch (error) {
      console.error('Error fetching connections:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Apply search and date filters
  const applyFilters = (connectionsData: Connection[], search: string, dateFilter: string) => {
    let filtered = [...connectionsData];

    // Apply search filter
    if (search.trim()) {
      const searchLower = search.toLowerCase();
      filtered = filtered.filter(connection => {
        const isBusinessUser = userType === 'business';
        const contactPerson = isBusinessUser ? connection.creator : connection.business;
        const name = isBusinessUser ? contactPerson?.displayName : contactPerson?.businessName;
        const niche = parseNiche(contactPerson?.niche);
        const location = contactPerson?.location;
        
        return (
          name?.toLowerCase().includes(searchLower) ||
          niche?.toLowerCase().includes(searchLower) ||
          location?.toLowerCase().includes(searchLower)
        );
      });
    }

    // Apply date filter
    if (dateFilter !== 'all') {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
      const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
      const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

      filtered = filtered.filter(connection => {
        const connectionDate = new Date(connection.createdAt);
        switch (dateFilter) {
          case 'today':
            return connectionDate >= today;
          case 'yesterday':
            return connectionDate >= yesterday && connectionDate < today;
          case 'week':
            return connectionDate >= weekAgo;
          case 'month':
            return connectionDate >= monthAgo;
          default:
            return true;
        }
      });
    }

    setFilteredConnections(filtered);
    setCurrentPage(1);
    updateDisplayedConnections(filtered, 1);
  };

  // Handle search input change
  const handleSearchChange = (text: string) => {
    setSearchQuery(text);
    applyFilters(connections, text, dateFilter);
  };

  // Handle date filter change
  const handleDateFilterChange = (filter: string) => {
    setDateFilter(filter);
    applyFilters(connections, searchQuery, filter);
  };

  const updateDisplayedConnections = (allConnections: Connection[], page: number) => {
    const startIndex = 0;
    const endIndex = page * ITEMS_PER_PAGE;
    const itemsToShow = allConnections.slice(startIndex, endIndex);
    setDisplayedConnections(itemsToShow);
  };

  const loadMoreConnections = () => {
    if (loadingMore || displayedConnections.length >= filteredConnections.length) return;
    
    setLoadingMore(true);
    const nextPage = currentPage + 1;
    setCurrentPage(nextPage);
    
    // Simulate loading delay for better UX
    setTimeout(() => {
      updateDisplayedConnections(filteredConnections, nextPage);
      setLoadingMore(false);
    }, 500);
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchConnections();
  };

  const openWhatsApp = (phoneNumber: string) => {
    const whatsappUrl = `whatsapp://send?phone=${phoneNumber}`;
    const webWhatsAppUrl = `https://wa.me/${phoneNumber}`;
    
    Linking.canOpenURL(whatsappUrl)
      .then((supported) => {
        if (supported) {
          Linking.openURL(whatsappUrl);
        } else {
          // Try web version if app not available
          Alert.alert(
            'Open WhatsApp',
            'WhatsApp app not found. Open in browser?',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Open in Browser', onPress: () => Linking.openURL(webWhatsAppUrl) }
            ]
          );
        }
      })
      .catch((err) => {
        console.error('Error opening WhatsApp:', err);
        // Fallback to web version
        Linking.openURL(webWhatsAppUrl);
      });
  };

  const openEmail = (email: string) => {
    const emailUrl = `mailto:${email}`;
    Linking.openURL(emailUrl);
  };

  const openInstagram = (handle: string) => {
    const instagramUrl = `https://instagram.com/${handle.replace('@', '')}`;
    Linking.openURL(instagramUrl);
  };

  const openFacebook = (page: string) => {
    const facebookUrl = page.includes('facebook.com') ? page : `https://facebook.com/${page}`;
    Linking.openURL(facebookUrl);
  };

  const openYoutube = (channel: string) => {
    const youtubeUrl = channel.includes('youtube.com') ? channel : `https://youtube.com/c/${channel}`;
    Linking.openURL(youtubeUrl);
  };

  const loadCampaignLists = async () => {
    try {
      const token = await user?.getIdToken();
      if (!token) return;

      const response = await fetch(`${API_BASE_URL}/api/campaign-lists`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const lists = await response.json();
        setCampaignLists(lists || []);
      } else {
        setCampaignLists([]);
      }
    } catch (error) {
      console.error('Error loading campaign lists:', error);
      setCampaignLists([]);
    }
  };

  const handleAddToCampaign = async (creatorId: number, creatorName: string) => {
    // Check if user is a business user
    if (userType === 'creator') {
      Alert.alert(
        'Feature Restricted',
        'This feature is only for brands & businesses',
        [{ text: 'OK', style: 'default' }]
      );
      return;
    }

    const creator = { id: creatorId, displayName: creatorName };
    setSelectedCreator(creator);
    await loadCampaignLists();
    setShowCampaignModal(true);
  };

  const closeCampaignModal = () => {
    setShowCampaignModal(false);
    setSelectedCreator(null);
    setSelectedCampaign('');
    setModalMode('select');
    setNewCampaignName('');
  };

  const handleCreateCampaign = async () => {
    console.log('handleCreateCampaign called with name:', newCampaignName);
    if (!newCampaignName.trim()) {
      Alert.alert('Error', 'Please enter a campaign name');
      return;
    }

    try {
      const token = await user?.getIdToken();
      if (!token) {
        Alert.alert('Error', 'Authentication required');
        return;
      }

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
        setCampaignLists([...campaignLists, newCampaign]);
        setSelectedCampaign(newCampaign.id.toString());
        setModalMode('select');
        setNewCampaignName('');
        Alert.alert('Success', `Campaign "${newCampaign.name}" created successfully!`);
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

  // Helper function to parse niche from various formats
  const parseNiche = (niche: string | undefined): string => {
    if (!niche) return '';
    
    try {
      // If it's a JSON string array, parse it
      if (niche.startsWith('[') || niche.startsWith('{')) {
        const parsed = JSON.parse(niche);
        if (Array.isArray(parsed)) {
          return parsed.join(', ');
        }
        return niche;
      }
      // If it already contains quotes, remove them and clean up
      return niche.replace(/[{}"]/g, '').replace(/,\s*/g, ', ');
    } catch (error) {
      // If parsing fails, just clean up the string
      return niche.replace(/[{}"]/g, '').replace(/,\s*/g, ', ');
    }
  };

  const renderConnectionCard = ({ item }: { item: Connection }) => {
    const isBusinessUser = userType === 'business';
    const contactPerson = isBusinessUser ? {
      name: item.creator?.displayName || 'Creator',
      email: item.creator?.contactEmail,
      whatsapp: item.creator?.whatsappNumber,
      instagram: item.creator?.instagramHandle,
      // facebook: null, // Facebook field not yet in schema
      youtube: item.creator?.youtubeChannel,
      profileImage: item.creator?.profileImage,
      niche: item.creator?.niche,
      bio: item.creator?.bio,
      location: item.creator?.location,
      creatorId: item.creator?.id,
    } : {
      name: item.business?.businessName || 'Business',
      email: item.business?.contactEmail || item.contactInfo?.email,
      whatsapp: item.business?.whatsappNumber || item.contactInfo?.whatsapp,
      profileImage: item.business?.logo,
    };

    const getInitials = (name: string) => {
      return name
        .split(' ')
        .map(word => word.charAt(0))
        .join('')
        .toUpperCase()
        .slice(0, 2);
    };

    return (
      <View style={styles.connectionCard}>
        {/* Header with Profile and Basic Info */}
        <View style={styles.cardHeader}>
          <View style={styles.profileInfo}>
            {contactPerson.profileImage ? (
              <Image 
                source={{ uri: contactPerson.profileImage }} 
                style={styles.profileImage}
                onError={(e) => console.log('Image load error:', e.nativeEvent.error)}
              />
            ) : (
              <View style={styles.profileImagePlaceholder}>
                <Text style={styles.profileImageText}>
                  {getInitials(contactPerson.name)}
                </Text>
              </View>
            )}
            <View style={styles.nameDetails}>
              <Text style={styles.connectionName} numberOfLines={1}>
                {contactPerson.name}
              </Text>
              {isBusinessUser && contactPerson.niche && (
                <Text style={styles.connectionNiche}>{parseNiche(contactPerson.niche)}</Text>
              )}
              {isBusinessUser && contactPerson.bio && (
                <Text style={styles.connectionBio} numberOfLines={2}>
                  {contactPerson.bio}
                </Text>
              )}
              {contactPerson.location && (
                <Text style={styles.connectionLocation}>{contactPerson.location}</Text>
              )}
            </View>
          </View>
          
          {/* Social Media Icons */}
          <View style={styles.socialMediaIcons}>
            {contactPerson.instagram && (
              <TouchableOpacity
                style={styles.socialIcon}
                onPress={() => openInstagram(contactPerson.instagram!)}
              >
                <AntDesign name="instagram" size={20} color="#E4405F" />
              </TouchableOpacity>
            )}

            {contactPerson.youtube && (
              <TouchableOpacity
                style={styles.socialIcon}
                onPress={() => openYoutube(contactPerson.youtube!)}
              >
                <AntDesign name="youtube" size={20} color="#FF0000" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Action Buttons Row - Reordered as requested */}
        <View style={styles.contactActionsRow}>
          {/* Add to Campaign Button First */}
          {contactPerson.creatorId && (
            <TouchableOpacity
              style={styles.addToCampaignButton}
              onPress={() => handleAddToCampaign(contactPerson.creatorId!, contactPerson.name)}
            >
              <MaterialIcons name="add" size={16} color="#dc2626" />
              <Text style={styles.addToCampaignText}>Add to Campaign</Text>
            </TouchableOpacity>
          )}
          
          {/* Email Button Second */}
          {contactPerson.email && (
            <TouchableOpacity
              style={styles.emailButton}
              onPress={() => openEmail(contactPerson.email!)}
            >
              <MaterialIcons name="email" size={16} color="#dc2626" />
            </TouchableOpacity>
          )}
          
          {/* WhatsApp Button Third */}
          {contactPerson.whatsapp && (
            <TouchableOpacity
              style={styles.whatsappButton}
              onPress={() => openWhatsApp(contactPerson.whatsapp!)}
            >
              <Image 
                source={require('../../assets/whatsapp-icon.png')} 
                style={styles.whatsappIcon}
              />
              <Text style={styles.whatsappButtonText}>WhatsApp</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Connection Date - moved to bottom left */}
        <View style={styles.bottomRow}>
          <Text style={styles.connectionDateText}>
            Connected on {new Date(item.createdAt).toLocaleDateString('en-US', { 
              year: 'numeric',
              month: 'long', 
              day: 'numeric'
            })}
          </Text>
        </View>
      </View>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <MaterialIcons name="people-outline" size={64} color="#ccc" />
      <Text style={styles.emptyStateTitle}>No Connections Yet</Text>
      <Text style={styles.emptyStateText}>
        {userType === 'business' 
          ? 'Start connecting with creators to build your network'
          : 'Businesses will appear here when they connect with you'
        }
      </Text>
    </View>
  );

  if (loading) {
    return <SkeletonLoader />;
  }

  return (
    <View style={styles.container}>

      {/* Search and Filter Section */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <MaterialIcons name="search" size={20} color="#666" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search connections..."
            value={searchQuery}
            onChangeText={handleSearchChange}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => handleSearchChange('')}>
              <MaterialIcons name="clear" size={20} color="#666" />
            </TouchableOpacity>
          )}
        </View>
        
        <TouchableOpacity
          style={styles.filterButton}
          onPress={() => setShowFilters(!showFilters)}
        >
          <MaterialIcons name="filter-list" size={20} color="#dc2626" />
          <Text style={styles.filterButtonText}>Filter</Text>
        </TouchableOpacity>
      </View>

      {/* Filter Options */}
      {showFilters && (
        <View style={styles.filterContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.filterRow}>
              <TouchableOpacity
                style={[
                  styles.filterOption,
                  dateFilter === 'all' && styles.filterOptionActive
                ]}
                onPress={() => handleDateFilterChange('all')}
              >
                <Text style={[
                  styles.filterOptionText,
                  dateFilter === 'all' && styles.filterOptionTextActive
                ]}>All</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[
                  styles.filterOption,
                  dateFilter === 'today' && styles.filterOptionActive
                ]}
                onPress={() => handleDateFilterChange('today')}
              >
                <Text style={[
                  styles.filterOptionText,
                  dateFilter === 'today' && styles.filterOptionTextActive
                ]}>Today</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[
                  styles.filterOption,
                  dateFilter === 'yesterday' && styles.filterOptionActive
                ]}
                onPress={() => handleDateFilterChange('yesterday')}
              >
                <Text style={[
                  styles.filterOptionText,
                  dateFilter === 'yesterday' && styles.filterOptionTextActive
                ]}>Yesterday</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[
                  styles.filterOption,
                  dateFilter === 'week' && styles.filterOptionActive
                ]}
                onPress={() => handleDateFilterChange('week')}
              >
                <Text style={[
                  styles.filterOptionText,
                  dateFilter === 'week' && styles.filterOptionTextActive
                ]}>This Week</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[
                  styles.filterOption,
                  dateFilter === 'month' && styles.filterOptionActive
                ]}
                onPress={() => handleDateFilterChange('month')}
              >
                <Text style={[
                  styles.filterOptionText,
                  dateFilter === 'month' && styles.filterOptionTextActive
                ]}>This Month</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      )}

      {/* Results Summary */}
      <View style={styles.resultsContainer}>
        <Text style={styles.resultsText}>
          {displayedConnections.length} of {filteredConnections.length} connections
          {searchQuery && ` matching "${searchQuery}"`}
        </Text>
      </View>

      <FlatList
        data={displayedConnections}
        renderItem={renderConnectionCard}
        keyExtractor={(item) => item.id.toString()}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#dc2626']}
          />
        }
        ListEmptyComponent={renderEmptyState}
        contentContainerStyle={displayedConnections.length === 0 ? styles.emptyContainer : styles.listContainer}
        showsVerticalScrollIndicator={false}
        onEndReached={loadMoreConnections}
        onEndReachedThreshold={0.1}
        ListFooterComponent={
          loadingMore ? (
            <View style={styles.loadingFooter}>
              <ActivityIndicator size="small" color="#dc2626" />
              <Text style={styles.loadingFooterText}>Loading more connections...</Text>
            </View>
          ) : null
        }
      />
      
      {/* Campaign Modal - Single modal with switching content */}
      <Modal
        visible={showCampaignModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => {
          setShowCampaignModal(false);
          setModalMode('select'); // Reset to select mode
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {modalMode === 'select' ? (
              // Campaign Selection Content
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Add to Campaign</Text>
                  <TouchableOpacity onPress={() => {
                    setShowCampaignModal(false);
                    setModalMode('select');
                  }}>
                    <MaterialIcons name="close" size={24} color="#666" />
                  </TouchableOpacity>
                </View>

                {selectedCreator && (
                  <Text style={styles.modalSubtitle}>
                    Adding {selectedCreator.displayName} to campaign:
                  </Text>
                )}

                <ScrollView style={styles.campaignList}>
                  {campaignLists.length > 0 ? (
                    campaignLists.map((campaign) => (
                      <TouchableOpacity
                        key={campaign.id}
                        style={[
                          styles.campaignOption,
                          selectedCampaign === campaign.id.toString() && styles.selectedCampaign
                        ]}
                        onPress={() => setSelectedCampaign(campaign.id.toString())}
                      >
                        <Text style={styles.campaignName}>{campaign.name}</Text>
                        {selectedCampaign === campaign.id.toString() && (
                          <MaterialIcons name="check" size={20} color="#dc2626" />
                        )}
                      </TouchableOpacity>
                    ))
                  ) : (
                    <Text style={styles.noCampaignsText}>No campaigns found. Create one first.</Text>
                  )}
                </ScrollView>

                <View style={styles.modalActions}>
                  <TouchableOpacity 
                    style={styles.secondaryButton}
                    onPress={() => {
                      console.log('Create New Campaign button pressed');
                      // iOS fix: Switch modal content instead of opening new modal
                      setModalMode('create');
                      setNewCampaignName(''); // Reset form
                    }}
                  >
                    <Text style={styles.secondaryButtonText}>Create New Campaign</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={[styles.primaryButton, !selectedCampaign && styles.disabledButton]}
                    onPress={handleAddToSelectedCampaign}
                    disabled={!selectedCampaign}
                  >
                    <Text style={styles.primaryButtonText}>Add to Campaign</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              // Create New Campaign Content
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Create New Campaign</Text>
                  <TouchableOpacity onPress={() => {
                    setModalMode('select'); // Go back to selection mode
                  }}>
                    <MaterialIcons name="close" size={24} color="#666" />
                  </TouchableOpacity>
                </View>

                <TextInput
                  style={styles.textInput}
                  placeholder="Enter campaign name"
                  value={newCampaignName}
                  onChangeText={setNewCampaignName}
                  autoFocus={true}
                />

                <View style={styles.createCampaignButtonContainer}>
                  <TouchableOpacity
                    style={[
                      styles.createCampaignButton,
                      !newCampaignName.trim() && styles.disabledButton
                    ]}
                    onPress={handleCreateCampaign}
                    disabled={!newCampaignName.trim()}
                  >
                    <Text style={styles.createCampaignButtonText}>Create Campaign</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },

  listContainer: {
    padding: 16,
    paddingBottom: 100, // Add extra padding to prevent overlap with bottom navigation
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  connectionCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginVertical: 6,
    marginHorizontal: 8, // Reduced from 16 to 8 to increase card width
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  profileInfo: {
    flexDirection: 'row',
    flex: 1,
  },
  profileImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  profileImagePlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#dc2626',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileImageText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  nameDetails: {
    marginLeft: 12,
    flex: 1,
  },
  connectionName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  connectionNiche: {
    fontSize: 14,
    color: '#dc2626',
    marginBottom: 2,
  },
  connectionLocation: {
    fontSize: 12,
    color: '#6b7280',
  },
  connectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0fdf4',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  connectedText: {
    fontSize: 12,
    color: '#059669',
    fontWeight: '600',
  },
  contactActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    marginRight: 0,
    paddingRight: 0,
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#6b7280',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 4,
    flex: 1,
  },
  whatsappContactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#25D366',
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
  connectionDateText: {
    fontSize: 12,
    color: '#9ca3af',
    textAlign: 'left', // Changed from center to left
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start', // Aligns content to the left
    marginTop: 8,
  },
  socialMediaIcons: {
    flexDirection: 'row',
    gap: 8,
  },
  socialIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f8fafc',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  addToCampaignButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#dc2626',
    gap: 4,
    height: 36,
  },
  addToCampaignText: {
    fontSize: 12,
    color: '#dc2626',
    fontWeight: '600',
  },
  emailButton: {
    width: 36,
    height: 36,
    borderRadius: 6,
    backgroundColor: '#f8fafc',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#dc2626',
  },
  whatsappButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f9ff',
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#25d366',
    gap: 4,
    height: 36,
    maxWidth: 100,
  },
  whatsappButtonText: {
    fontSize: 12,
    color: '#25d366',
    fontWeight: '600',
  },
  whatsappIcon: {
    width: 16,
    height: 16,
  },
  connectionBio: {
    fontSize: 12,
    color: '#4b5563',
    marginBottom: 4,
    lineHeight: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  loadingText: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: 12,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 20,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modalContent: {
    backgroundColor: 'white',
    marginHorizontal: 20,
    borderRadius: 12,
    padding: 20,
    maxHeight: '80%',
    width: '90%',
    zIndex: 1001,
    elevation: 5, // For Android
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 16,
  },
  campaignList: {
    maxHeight: 200,
    marginBottom: 16,
  },
  campaignOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    marginBottom: 8,
  },
  selectedCampaign: {
    borderColor: '#dc2626',
    backgroundColor: '#fef2f2',
  },
  campaignName: {
    fontSize: 16,
    color: '#1f2937',
  },
  noCampaignsText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    padding: 20,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 20,
  },
  createCampaignButtonContainer: {
    marginTop: 20,
    marginBottom: 10,
  },
  createCampaignButton: {
    backgroundColor: '#dc2626',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  createCampaignButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  primaryButton: {
    flex: 1,
    backgroundColor: '#dc2626',
    paddingVertical: 12,
    paddingHorizontal: 16, // Added left padding for text
    borderRadius: 8,
    alignItems: 'center',
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: '#f9fafb',
    paddingVertical: 12,
    paddingHorizontal: 16, // Added left padding for text
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  disabledButton: {
    backgroundColor: '#9ca3af',
  },
  // Search and Filter Styles
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    gap: 12,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    borderRadius: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 16,
    color: '#374151',
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#fef2f2',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#fecaca',
    gap: 4,
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#dc2626',
  },
  filterContainer: {
    backgroundColor: '#ffffff',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterOption: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: '#f9fafb',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  filterOptionActive: {
    backgroundColor: '#dc2626',
    borderColor: '#dc2626',
  },
  filterOptionText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6b7280',
  },
  filterOptionTextActive: {
    color: '#ffffff',
  },
  resultsContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#f9fafb',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  resultsText: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButtonText: {
    color: '#374151',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingFooter: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingFooterText: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 8,
  },
});

// Skeleton Styles for Connections Screen
const skeletonStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#dc2626',
    paddingTop: 50,
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'white',
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  listContainer: {
    padding: 16,
  },
  connectionCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  connectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  connectionInfo: {
    flex: 1,
    marginLeft: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
});

export default ConnectionsScreen;