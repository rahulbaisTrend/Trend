import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Alert,
  TextInput,
  Modal,
  Animated,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config/api';

interface CampaignList {
  id: number;
  name: string;
  createdAt: string;
  creatorCount: number;
}

// Skeleton Loading Component for Campaign Lists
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
        <View style={skeletonStyles.headerLeft}>
          <SkeletonBox width={24} height={24} style={{ borderRadius: 12, marginRight: 12 }} />
          <SkeletonBox width={140} height={24} />
        </View>
        <SkeletonBox width={24} height={24} style={{ borderRadius: 12 }} />
      </View>

      {/* Campaign Lists Skeleton */}
      <View style={skeletonStyles.campaignsList}>
        {[1, 2, 3, 4, 5].map((index) => (
          <View key={index} style={skeletonStyles.campaignCard}>
            {/* Campaign Header */}
            <View style={skeletonStyles.campaignHeader}>
              <SkeletonBox width="70%" height={20} />
              <SkeletonBox width={20} height={20} style={{ borderRadius: 10 }} />
            </View>

            {/* Campaign Date */}
            <SkeletonBox width="40%" height={14} style={{ marginTop: 8 }} />

            {/* Campaign Stats */}
            <View style={skeletonStyles.campaignStats}>
              <View style={skeletonStyles.statItem}>
                <SkeletonBox width={16} height={16} style={{ borderRadius: 8, marginRight: 6 }} />
                <SkeletonBox width={80} height={14} />
              </View>
              <SkeletonBox width={20} height={20} style={{ borderRadius: 10 }} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

const CampaignListsScreen = ({ navigation }: any) => {
  const { user } = useAuth();
  const [campaignLists, setCampaignLists] = useState<CampaignList[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newCampaignName, setNewCampaignName] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    loadCampaignLists();
  }, []);

  const loadCampaignLists = async () => {
    try {
      const token = await user?.getIdToken();
      const response = await fetch(`${API_BASE_URL}/api/campaign-lists`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setCampaignLists(data);
      } else {
        console.error('Failed to load campaign lists:', response.status);
      }
    } catch (error) {
      console.error('Error loading campaign lists:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const createCampaignList = async () => {
    if (!newCampaignName.trim()) {
      Alert.alert('Error', 'Please enter a campaign name');
      return;
    }

    setCreating(true);
    try {
      const token = await user?.getIdToken();
      const response = await fetch(`${API_BASE_URL}/api/campaign-lists`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: newCampaignName.trim() }),
      });

      if (response.ok) {
        const newCampaign = await response.json();
        setCampaignLists(prev => [newCampaign, ...prev]);
        setNewCampaignName('');
        setShowCreateModal(false);
        Alert.alert('Success', 'Campaign list created successfully!');
      } else {
        Alert.alert('Error', 'Failed to create campaign list');
      }
    } catch (error) {
      console.error('Error creating campaign list:', error);
      Alert.alert('Error', 'Failed to create campaign list');
    } finally {
      setCreating(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadCampaignLists();
  };

  const viewCampaignDetails = (campaignId: number, campaignName: string) => {
    navigation.navigate('CampaignDetail', { 
      campaignId, 
      campaignName 
    });
  };

  const deleteCampaignList = async (campaignId: number, campaignName: string) => {
    Alert.alert(
      'Delete Campaign List',
      `Are you sure you want to delete "${campaignName}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await user?.getIdToken();
              const response = await fetch(`${API_BASE_URL}/api/campaign-lists/${campaignId}`, {
                method: 'DELETE',
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
              });

              if (response.ok) {
                setCampaignLists(prev => prev.filter(list => list.id !== campaignId));
                Alert.alert('Success', 'Campaign list deleted successfully!');
              } else {
                Alert.alert('Error', 'Failed to delete campaign list');
              }
            } catch (error) {
              console.error('Error deleting campaign list:', error);
              Alert.alert('Error', 'Failed to delete campaign list');
            }
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <SkeletonLoader />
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
        <Text style={styles.headerTitle}>Campaign Lists</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowCreateModal(true)}
        >
          <MaterialCommunityIcons name="plus" size={24} color="#dc2626" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {campaignLists.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="format-list-bulleted" size={64} color="#d1d5db" />
            <Text style={styles.emptyTitle}>No Campaign Lists Yet</Text>
            <Text style={styles.emptySubtitle}>
              Create your first campaign list to organize creators for your marketing campaigns
            </Text>
            <TouchableOpacity
              style={styles.createButton}
              onPress={() => setShowCreateModal(true)}
            >
              <MaterialCommunityIcons name="plus" size={20} color="white" />
              <Text style={styles.createButtonText}>Create Your First Campaign</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.listContainer}>
            {campaignLists.map((campaign) => (
              <View key={campaign.id} style={styles.campaignCard}>
                <TouchableOpacity
                  style={styles.campaignCardContent}
                  onPress={() => viewCampaignDetails(campaign.id, campaign.name)}
                >
                  <View style={styles.campaignHeader}>
                    <Text style={styles.campaignName}>{campaign.name}</Text>
                    <TouchableOpacity
                      onPress={() => deleteCampaignList(campaign.id, campaign.name)}
                      style={styles.deleteButton}
                    >
                      <MaterialCommunityIcons name="delete" size={20} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.campaignDate}>
                    Created {new Date(campaign.createdAt).toLocaleDateString()}
                  </Text>
                  <View style={styles.campaignStats}>
                    <View style={styles.statItem}>
                      <MaterialCommunityIcons name="account-group" size={16} color="#6b7280" />
                      <Text style={styles.statText}>{campaign.creatorCount} creators</Text>
                    </View>
                    <MaterialCommunityIcons name="chevron-right" size={20} color="#9ca3af" />
                  </View>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Create Campaign Modal */}
      <Modal
        visible={showCreateModal}
        transparent={true}
        animationType="slide"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create Campaign List</Text>
              <TouchableOpacity
                onPress={() => setShowCreateModal(false)}
                style={styles.modalCloseButton}
              >
                <MaterialCommunityIcons name="close" size={24} color="#6b7280" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.modalBody}>
              <Text style={styles.inputLabel}>Campaign Name</Text>
              <TextInput
                style={styles.textInput}
                value={newCampaignName}
                onChangeText={setNewCampaignName}
                placeholder="Enter campaign name"
                placeholderTextColor="#9ca3af"
                autoFocus={true}
              />
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setShowCreateModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.createModalButton, creating && styles.buttonDisabled]}
                onPress={createCampaignList}
                disabled={creating}
              >
                <Text style={styles.createModalButtonText}>
                  {creating ? 'Creating...' : 'Create'}
                </Text>
              </TouchableOpacity>
            </View>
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
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: 50,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
    textAlign: 'center',
    marginRight: 40, // Balance the add button
  },
  addButton: {
    padding: 8,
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
    marginBottom: 24,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#dc2626',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  createButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  listContainer: {
    padding: 16,
    gap: 12,
  },
  campaignCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  campaignCardContent: {
    padding: 16,
  },
  campaignHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  campaignName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
    marginRight: 12,
  },
  deleteButton: {
    padding: 4,
  },
  campaignDate: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 12,
  },
  campaignStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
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
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    width: '90%',
    maxWidth: 400,
    padding: 0,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  modalCloseButton: {
    padding: 4,
  },
  modalBody: {
    padding: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111827',
    backgroundColor: '#f9fafb',
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
  },
  createModalButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#dc2626',
    alignItems: 'center',
  },
  createModalButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: 'white',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});

// Skeleton Styles for Campaign Lists
const skeletonStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  headerSkeleton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  campaignsList: {
    padding: 16,
    gap: 12,
  },
  campaignCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  campaignHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  campaignStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default CampaignListsScreen;