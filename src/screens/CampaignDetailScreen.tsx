import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Alert,
  Image,
  Linking,
  Modal,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config/api';

interface Creator {
  id: number;
  displayName: string;
  bio: string;
  niche: string;
  location: string;
  instagramHandle: string;
  instagramFollowers: number;
  youtubeChannel: string;
  youtubeSubscribers: number;
  contactEmail: string;
  whatsappNumber: string;
  connectionFee: number;
  rating: number;
  isVerified: boolean;
  profileImage: string;
  isExclusivelyManaged: boolean;
}

interface CampaignDetail {
  id: number;
  name: string;
  createdAt: string;
  creators: Creator[];
}

// Skeleton Loading Component for Campaign Detail (Creators List)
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
    <View style={skeletonStyles.container}>
      {/* Header Skeleton */}
      <View style={skeletonStyles.headerSkeleton}>
        <SkeletonBox width={24} height={24} style={{ borderRadius: 12, marginRight: 12 }} />
        <SkeletonBox width="60%" height={24} />
      </View>

      {/* Campaign Info Skeleton */}
      <View style={skeletonStyles.campaignInfo}>
        <SkeletonBox width="80%" height={28} style={{ marginBottom: 8 }} />
        <SkeletonBox width="50%" height={16} style={{ marginBottom: 16 }} />
        <View style={skeletonStyles.statsRow}>
          <SkeletonBox width={80} height={32} style={{ borderRadius: 16 }} />
          <SkeletonBox width={100} height={32} style={{ borderRadius: 16 }} />
        </View>
      </View>

      {/* Creators List Skeleton */}
      <View style={skeletonStyles.creatorsList}>
        {[1, 2, 3, 4].map((index) => (
          <View key={index} style={skeletonStyles.creatorCard}>
            {/* Creator Header */}
            <View style={skeletonStyles.creatorHeader}>
              <View style={skeletonStyles.creatorInfo}>
                <SkeletonBox width={60} height={60} style={{ borderRadius: 30, marginRight: 12 }} />
                <View style={skeletonStyles.creatorDetails}>
                  <SkeletonBox width="70%" height={18} style={{ marginBottom: 4 }} />
                  <SkeletonBox width="90%" height={14} style={{ marginBottom: 4 }} />
                  <SkeletonBox width="50%" height={14} />
                </View>
              </View>
              <SkeletonBox width={24} height={24} style={{ borderRadius: 12 }} />
            </View>

            {/* Creator Stats */}
            <View style={skeletonStyles.creatorStats}>
              <View style={skeletonStyles.statItem}>
                <SkeletonBox width={16} height={16} style={{ borderRadius: 8 }} />
                <SkeletonBox width={60} height={14} style={{ marginLeft: 6 }} />
              </View>
              <View style={skeletonStyles.statItem}>
                <SkeletonBox width={16} height={16} style={{ borderRadius: 8 }} />
                <SkeletonBox width={80} height={14} style={{ marginLeft: 6 }} />
              </View>
            </View>

            {/* Creator Actions */}
            <View style={skeletonStyles.creatorActions}>
              <SkeletonBox width={60} height={32} style={{ borderRadius: 16 }} />
              <SkeletonBox width={40} height={32} style={{ borderRadius: 16 }} />
              <SkeletonBox width={40} height={32} style={{ borderRadius: 16 }} />
              <SkeletonBox width={80} height={32} style={{ borderRadius: 16 }} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

const CampaignDetailScreen = ({ route, navigation }: any) => {
  const { campaignId, campaignName } = route.params;
  const { user } = useAuth();
  const [campaignDetail, setCampaignDetail] = useState<CampaignDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [connections, setConnections] = useState<any[]>([]);
  const [connecting, setConnecting] = useState<{[key: number]: boolean}>({});
  const [showConnectionModal, setShowConnectionModal] = useState(false);
  const [connectionCreator, setConnectionCreator] = useState<Creator | null>(null);

  useEffect(() => {
    loadCampaignDetail();
    loadConnections();
  }, []);

  const loadCampaignDetail = async () => {
    try {
      const token = await user?.getIdToken();
      const response = await fetch(`${API_BASE_URL}/api/campaign-lists/${campaignId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setCampaignDetail(data);
      } else {
        console.error('Failed to load campaign detail:', response.status);
        Alert.alert('Error', 'Failed to load campaign details');
      }
    } catch (error) {
      console.error('Error loading campaign detail:', error);
      Alert.alert('Error', 'Failed to load campaign details');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadConnections = async () => {
    try {
      const token = await user?.getIdToken();
      const response = await fetch(`${API_BASE_URL}/api/connections`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setConnections(data);
      }
    } catch (error) {
      console.error('Error loading connections:', error);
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

  const isCreatorConnected = (creatorId: number) => {
    return connections.some((conn: any) => conn.creatorId === creatorId);
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadCampaignDetail();
    loadConnections();
  };

  const removeCreatorFromCampaign = async (creatorId: number, creatorName: string) => {
    Alert.alert(
      'Remove Creator',
      `Are you sure you want to remove ${creatorName} from this campaign list?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Remove', 
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await user?.getIdToken();
              const response = await fetch(`${API_BASE_URL}/api/campaign-lists/${campaignId}/creators/${creatorId}`, {
                method: 'DELETE',
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
              });

              if (response.ok) {
                // Remove creator from local state
                setCampaignDetail(prev => {
                  if (!prev) return prev;
                  return {
                    ...prev,
                    creators: prev.creators.filter(creator => creator.id !== creatorId)
                  };
                });
                Alert.alert('Success', 'Creator removed from campaign list');
              } else {
                Alert.alert('Error', 'Failed to remove creator');
              }
            } catch (error) {
              console.error('Error removing creator:', error);
              Alert.alert('Error', 'Failed to remove creator');
            }
          }
        }
      ]
    );
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  const formatFollowers = (count: number) => {
    if (count >= 1000000) {
      return `${(count / 1000000).toFixed(1)}M`;
    } else if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}K`;
    }
    return count.toString();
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

        // Open connection modal instead of direct connection
        setConnectionCreator(creator);
        setShowConnectionModal(true);
      }
    } catch (error) {
      console.error('Error checking wallet:', error);
      Alert.alert('Error', 'Failed to check wallet balance');
    }
  };

  const processConnection = async (creator: Creator) => {
    if (connecting[creator.id]) return;
    
    try {
      setConnecting(prev => ({ ...prev, [creator.id]: true }));
      
      const token = await user?.getIdToken();
      if (!token) return;

      // Process connection
      const response = await fetch(`${API_BASE_URL}/api/connections`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ creatorId: creator.id })
      });

      if (response.ok) {
        // Close modal and reload connections
        setShowConnectionModal(false);
        setConnectionCreator(null);
        await loadConnections();
        Alert.alert(
          '✅ Connection Successful!', 
          `Connected with ${creator.displayName}! Contact details are now available.`
        );
      } else {
        const error = await response.text();
        Alert.alert('Error', error || 'Failed to connect with creator');
      }
    } catch (error) {
      console.error('Error connecting with creator:', error);
      Alert.alert('Error', 'Failed to connect with creator');
    } finally {
      setConnecting(prev => ({ ...prev, [creator.id]: false }));
    }
  };

  const handleWhatsApp = (creator: Creator) => {
    if (creator.whatsappNumber) {
      const cleanNumber = creator.whatsappNumber.replace(/[^\d]/g, '');
      Linking.openURL(`https://wa.me/${cleanNumber}`);
    }
  };

  const handleEmail = (creator: Creator) => {
    if (creator.contactEmail) {
      Linking.openURL(`mailto:${creator.contactEmail}`);
    }
  };

  const handleInstagram = (creator: Creator) => {
    if (creator.instagramHandle) {
      const handle = creator.instagramHandle.replace('@', '');
      Linking.openURL(`https://instagram.com/${handle}`);
    }
  };

  const handleYouTube = (creator: Creator) => {
    if (creator.youtubeChannel) {
      Linking.openURL(creator.youtubeChannel);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <SkeletonLoader />
      </View>
    );
  }

  if (!campaignDetail) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <MaterialCommunityIcons name="arrow-left" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Campaign Not Found</Text>
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Campaign details could not be loaded</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{campaignDetail.name}</Text>
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Campaign Info */}
        <View style={styles.campaignInfo}>
          <Text style={styles.campaignName}>{campaignDetail.name}</Text>
          <Text style={styles.campaignDate}>
            Created {new Date(campaignDetail.createdAt).toLocaleDateString()}
          </Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <MaterialCommunityIcons name="account-group" size={16} color="#6b7280" />
              <Text style={styles.statText}>{campaignDetail.creators.length} creators</Text>
            </View>
          </View>
        </View>

        {/* Creators List */}
        {campaignDetail.creators.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="account-group" size={64} color="#d1d5db" />
            <Text style={styles.emptyTitle}>No Creators Added</Text>
            <Text style={styles.emptySubtitle}>
              Start adding creators to this campaign list from the search page
            </Text>
          </View>
        ) : (
          <View style={styles.creatorsContainer}>
            <Text style={styles.sectionTitle}>Creators ({campaignDetail.creators.length})</Text>
            {campaignDetail.creators.map((creator) => (
              <View key={creator.id} style={styles.creatorCard}>
                {/* Profile Section */}
                <View style={styles.creatorHeader}>
                  <View style={styles.creatorLeft}>
                    {creator.profileImage ? (
                      <Image source={{ uri: creator.profileImage }} style={styles.profileImage} />
                    ) : (
                      <View style={styles.profileImagePlaceholder}>
                        <Text style={styles.profileImageText}>{getInitials(creator.displayName)}</Text>
                      </View>
                    )}
                    <View style={styles.creatorInfo}>
                      <View style={styles.nameRow}>
                        <Text style={styles.creatorName}>{creator.displayName}</Text>
                        {creator.isVerified && (
                          <Text style={styles.trustedBadge}>Trusted</Text>
                        )}
                        {creator.isExclusivelyManaged && (
                          <Text style={styles.exclusiveBadge}>Exclusive</Text>
                        )}
                      </View>
                      <Text style={styles.creatorNiche}>{parseNiche(creator.niche)}</Text>
                      {creator.location && (
                        <Text style={styles.creatorLocation}>{creator.location}</Text>
                      )}
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => removeCreatorFromCampaign(creator.id, creator.displayName)}
                  >
                    <MaterialCommunityIcons name="close" size={20} color="#ef4444" />
                  </TouchableOpacity>
                </View>

                {/* Bio */}
                {creator.bio && (
                  <Text style={styles.creatorBio} numberOfLines={2}>{creator.bio}</Text>
                )}

                {/* Social Stats */}
                <View style={styles.socialStats}>
                  {creator.instagramFollowers > 0 && (
                    <TouchableOpacity 
                      style={styles.socialStat}
                      onPress={() => isCreatorConnected(creator.id) ? handleInstagram(creator) : null}
                      disabled={!isCreatorConnected(creator.id)}
                    >
                      <MaterialCommunityIcons 
                        name="instagram" 
                        size={16} 
                        color={isCreatorConnected(creator.id) ? "#e4405f" : "#9ca3af"} 
                      />
                      <Text style={[styles.socialStatText, !isCreatorConnected(creator.id) && styles.disabledText]}>
                        {formatFollowers(creator.instagramFollowers)}
                      </Text>
                    </TouchableOpacity>
                  )}
                  {creator.youtubeSubscribers > 0 && (
                    <TouchableOpacity 
                      style={styles.socialStat}
                      onPress={() => isCreatorConnected(creator.id) ? handleYouTube(creator) : null}
                      disabled={!isCreatorConnected(creator.id)}
                    >
                      <MaterialCommunityIcons 
                        name="youtube" 
                        size={16} 
                        color={isCreatorConnected(creator.id) ? "#ff0000" : "#9ca3af"} 
                      />
                      <Text style={[styles.socialStatText, !isCreatorConnected(creator.id) && styles.disabledText]}>
                        {formatFollowers(creator.youtubeSubscribers)}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>

                {/* Connection Fee */}
                <View style={styles.feeSection}>
                  <MaterialCommunityIcons name="currency-inr" size={16} color="#059669" />
                  <Text style={styles.feeText}>₹{creator.connectionFee} connection fee</Text>
                </View>

                {/* Contact Actions Based on Connection Status */}
                <View style={styles.contactActions}>
                  {isCreatorConnected(creator.id) ? (
                    <>
                      {/* Show contact buttons only if connected */}
                      {creator.whatsappNumber && (
                        <TouchableOpacity 
                          style={[styles.contactButton, { backgroundColor: '#25d366' }]}
                          onPress={() => handleWhatsApp(creator)}
                        >
                          <MaterialCommunityIcons name="whatsapp" size={14} color="white" />
                          <Text style={styles.contactButtonText}>WhatsApp</Text>
                        </TouchableOpacity>
                      )}
                      {creator.contactEmail && (
                        <TouchableOpacity 
                          style={[styles.contactButton, { backgroundColor: '#3b82f6' }]}
                          onPress={() => handleEmail(creator)}
                        >
                          <MaterialCommunityIcons name="email" size={14} color="white" />
                          <Text style={styles.contactButtonText}>Email</Text>
                        </TouchableOpacity>
                      )}
                    </>
                  ) : (
                    <>
                      {/* Show Connect button if not connected */}
                      <TouchableOpacity 
                        style={[styles.connectButton, connecting[creator.id] && styles.connectingButton]}
                        onPress={() => handleConnect(creator)}
                        disabled={connecting[creator.id]}
                      >
                        <MaterialCommunityIcons 
                          name={connecting[creator.id] ? "loading" : "account-plus"} 
                          size={14} 
                          color="white" 
                        />
                        <Text style={styles.connectButtonText}>
                          {connecting[creator.id] ? 'Connecting...' : `Connect ₹${creator.connectionFee}`}
                        </Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Connection Modal */}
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
                <View style={styles.connectionCreatorInfo}>
                  <View style={styles.connectionCreatorAvatar}>
                    {connectionCreator.profileImage ? (
                      <Image 
                        source={{ uri: connectionCreator.profileImage }} 
                        style={styles.connectionAvatarImage}
                      />
                    ) : (
                      <Text style={styles.connectionAvatarText}>
                        {connectionCreator.displayName.charAt(0).toUpperCase()}
                      </Text>
                    )}
                  </View>
                  <View style={styles.connectionCreatorDetails}>
                    <Text style={styles.connectionCreatorName}>{connectionCreator.displayName}</Text>
                    <Text style={styles.connectionCreatorNiche}>{parseNiche(connectionCreator.niche)}</Text>
                    <Text style={styles.connectionCreatorFee}>Connection Fee: ₹{connectionCreator.connectionFee}</Text>
                  </View>
                </View>

                {/* What You'll Get */}
                <View style={styles.connectionBenefits}>
                  <Text style={styles.connectionBenefitsTitle}>What you'll get:</Text>
                  <View style={styles.connectionBenefitsList}>
                    {connectionCreator.whatsappNumber ? (
                      <View style={styles.connectionBenefitItem}>
                        <MaterialCommunityIcons name="check-circle" size={16} color="#059669" />
                        <Text style={styles.connectionBenefitText}>WhatsApp contact access</Text>
                      </View>
                    ) : (
                      <View style={styles.connectionBenefitItem}>
                        <MaterialCommunityIcons name="close-circle" size={16} color="#ef4444" />
                        <Text style={[styles.connectionBenefitText, styles.unavailableText]}>WhatsApp number not available</Text>
                      </View>
                    )}
                    {connectionCreator.contactEmail ? (
                      <View style={styles.connectionBenefitItem}>
                        <MaterialCommunityIcons name="check-circle" size={16} color="#059669" />
                        <Text style={styles.connectionBenefitText}>Email contact access</Text>
                      </View>
                    ) : (
                      <View style={styles.connectionBenefitItem}>
                        <MaterialCommunityIcons name="close-circle" size={16} color="#ef4444" />
                        <Text style={[styles.connectionBenefitText, styles.unavailableText]}>Email address not available</Text>
                      </View>
                    )}
                  </View>
                </View>

                {/* Pay and Connect Button */}
                <TouchableOpacity 
                  style={[styles.payConnectButton, connecting[connectionCreator.id] && styles.payConnectButtonDisabled]}
                  onPress={() => processConnection(connectionCreator)}
                  disabled={connecting[connectionCreator.id]}
                >
                  {connecting[connectionCreator.id] ? (
                    <ActivityIndicator color="#ffffff" size="small" />
                  ) : (
                    <>
                      <MaterialCommunityIcons name="wallet" size={20} color="#ffffff" />
                      <Text style={styles.payConnectButtonText}>Pay ₹{connectionCreator.connectionFee} & Connect</Text>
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
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: 50,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100, // Extra space to prevent overlap with bottom navigation
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#6b7280',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
  },
  campaignInfo: {
    backgroundColor: 'white',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  campaignName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  campaignDate: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 12,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statText: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 64,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 24,
  },
  creatorsContainer: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  creatorCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  creatorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  creatorLeft: {
    flexDirection: 'row',
    flex: 1,
    marginRight: 12,
  },
  profileImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
  },
  profileImagePlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  profileImageText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
  },
  creatorInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  creatorName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  exclusiveBadge: {
    fontSize: 12,
    color: '#dc2626',
    fontStyle: 'italic',
    fontWeight: '500',
  },
  creatorNiche: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 2,
  },
  creatorLocation: {
    fontSize: 12,
    color: '#9ca3af',
  },
  removeButton: {
    padding: 8,
    borderRadius: 6,
    backgroundColor: '#fef2f2',
  },
  creatorBio: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
    marginBottom: 12,
  },
  socialStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 12,
  },
  socialStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  socialStatText: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  feeSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 12,
  },
  feeText: {
    fontSize: 14,
    color: '#059669',
    fontWeight: '600',
  },
  contactActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  contactButtonText: {
    fontSize: 12,
    color: 'white',
    fontWeight: '600',
  },
  connectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#dc2626',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    gap: 4,
    flex: 1,
    justifyContent: 'center',
  },
  connectingButton: {
    backgroundColor: '#991b1b',
    opacity: 0.7,
  },
  connectButtonText: {
    fontSize: 12,
    color: 'white',
    fontWeight: '600',
  },
  socialButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  socialButtonText: {
    fontSize: 12,
    color: 'white',
    fontWeight: '500',
  },
  trustedBadge: {
    fontSize: 12,
    color: '#059669',
    fontWeight: '600',
    fontStyle: 'italic',
    marginLeft: 6,
  },
  disabledText: {
    color: '#9ca3af',
  },
  // Connection Modal Styles
  connectionModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  connectionModalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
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
    color: '#111827',
  },
  connectionCreatorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    padding: 16,
    backgroundColor: '#f9fafb',
    borderRadius: 12,
  },
  connectionCreatorAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#dc2626',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  connectionAvatarImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  connectionAvatarText: {
    fontSize: 24,
    fontWeight: '600',
    color: 'white',
  },
  connectionCreatorDetails: {
    flex: 1,
  },
  connectionCreatorName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  connectionCreatorNiche: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  connectionCreatorFee: {
    fontSize: 16,
    fontWeight: '600',
    color: '#059669',
  },
  connectionBenefits: {
    marginBottom: 20,
  },
  connectionBenefitsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  connectionBenefitsList: {
    gap: 8,
  },
  connectionBenefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  connectionBenefitText: {
    fontSize: 14,
    color: '#374151',
  },
  unavailableText: {
    color: '#9ca3af',
  },
  payConnectButton: {
    backgroundColor: '#dc2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    gap: 8,
  },
  payConnectButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  payConnectButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  disclaimerText: {
    fontSize: 12,
    color: '#6b7280',
    lineHeight: 18,
    textAlign: 'center',
  },
});

// Skeleton Styles for Campaign Detail Screen
const skeletonStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  headerSkeleton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: 50,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  campaignInfo: {
    backgroundColor: 'white',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  creatorsList: {
    padding: 16,
  },
  creatorCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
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
    marginRight: 12,
  },
  creatorDetails: {
    flex: 1,
  },
  creatorStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 12,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  creatorActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});

export default CampaignDetailScreen;