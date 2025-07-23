import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  Platform,
  RefreshControl,
  TouchableOpacity,
  Alert,
  Animated,
  PanResponder,
  SafeAreaView,
} from 'react-native';
import {
  Card,
  IconButton,
  Badge,
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { NavigationProp } from '@react-navigation/native';
import { API_BASE_URL } from '../config/api';

interface NotificationsScreenProps {
  navigation: NavigationProp<any>;
}

interface Notification {
  id: number;
  type: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  data?: any;
}

// Skeleton Loading Component for Notifications Screen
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
        <SkeletonBox width={140} height={24} style={{ marginBottom: 8 }} />
        <SkeletonBox width={200} height={16} />
      </View>

      {/* Notifications Cards Skeleton */}
      <View style={skeletonStyles.scrollContent}>
        {[1, 2, 3, 4, 5, 6, 7].map((index) => (
          <View key={index} style={skeletonStyles.notificationCard}>
            <View style={skeletonStyles.notificationContent}>
              <View style={skeletonStyles.notificationHeader}>
                {/* Icon Skeleton */}
                <SkeletonBox width={48} height={48} style={{ borderRadius: 24, marginRight: 12 }} />
                
                <View style={skeletonStyles.notificationTextSection}>
                  {/* Title Skeleton */}
                  <SkeletonBox width="85%" height={16} style={{ marginBottom: 6 }} />
                  {/* Message Skeleton */}
                  <SkeletonBox width="100%" height={14} style={{ marginBottom: 4 }} />
                  <SkeletonBox width="70%" height={14} style={{ marginBottom: 8 }} />
                  {/* Timestamp Skeleton */}
                  <SkeletonBox width={80} height={12} />
                </View>
                
                {/* Delete Button Skeleton */}
                <SkeletonBox width={24} height={24} style={{ borderRadius: 12 }} />
              </View>
            </View>
          </View>
        ))}
      </View>
    </SafeAreaView>
  );
};

export default function NotificationsScreen({ navigation }: NotificationsScreenProps) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchNotifications = async () => {
    if (!user) return;

    try {
      const token = await user.getIdToken();
      const response = await fetch(`${API_BASE_URL}/api/notifications`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setNotifications(data);
      } else {
        console.error('Failed to fetch notifications:', response.status);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [user]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchNotifications();
  };

  const markAsRead = async (notificationId: number) => {
    if (!user) return;

    try {
      const token = await user.getIdToken();
      const response = await fetch(`${API_BASE_URL}/api/notifications/${notificationId}/read`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        // Update local state
        setNotifications(prev => 
          prev.map(notif => 
            notif.id === notificationId 
              ? { ...notif, read: true }
              : notif
          )
        );
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const deleteNotification = async (notificationId: number) => {
    Alert.alert(
      'Delete Notification',
      'Are you sure you want to remove this notification?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              // Remove from local state immediately for better UX
              setNotifications(prev => prev.filter(notif => notif.id !== notificationId));
              
              if (user) {
                const token = await user.getIdToken();
                await fetch(`${API_BASE_URL}/api/notifications/${notificationId}`, {
                  method: 'DELETE',
                  headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                  },
                });
              }
            } catch (error) {
              console.error('Error deleting notification:', error);
              // Re-fetch notifications if delete failed
              fetchNotifications();
            }
          }
        },
      ]
    );
  };

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const notificationTime = new Date(timestamp);
    const diffInMs = now.getTime() - notificationTime.getTime();
    const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
    const diffInHours = Math.floor(diffInMinutes / 60);
    const diffInDays = Math.floor(diffInHours / 24);

    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInHours < 24) return `${diffInHours}h ago`;
    if (diffInDays < 7) return `${diffInDays}d ago`;
    return notificationTime.toLocaleDateString();
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'connection': return 'account-plus';
      case 'proposal': return 'file-document';
      case 'contract': return 'handshake';
      case 'payment': return 'currency-inr';
      case 'referral': return 'gift';
      default: return 'bell';
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'connection': return '#10b981';
      case 'proposal': return '#3b82f6';
      case 'contract': return '#f59e0b';
      case 'payment': return '#dc2626';
      case 'referral': return '#8b5cf6';
      default: return '#6b7280';
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#dc2626" barStyle="light-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Notifications</Text>
        <Text style={styles.headerSubtitle}>Stay updated with your activities</Text>
      </View>

      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {loading ? (
          <SkeletonLoader />
        ) : notifications.length > 0 ? (
          <View style={styles.notificationsSection}>
            {notifications.map((notification) => (
              <TouchableOpacity
                key={notification.id}
                onPress={() => !notification.read && markAsRead(notification.id)}
                activeOpacity={0.8}
              >
                <Card style={[
                  styles.notificationCard,
                  !notification.read && styles.unreadNotificationCard
                ]}>
                  <Card.Content style={styles.notificationContent}>
                    <View style={styles.notificationHeader}>
                      <View style={styles.iconContainer}>
                        <MaterialCommunityIcons
                          name={getNotificationIcon(notification.type)}
                          size={24}
                          color={getNotificationColor(notification.type)}
                        />
                        {!notification.read && (
                          <Badge size={8} style={styles.unreadBadge} />
                        )}
                      </View>
                      <View style={styles.notificationBody}>
                        <Text style={[
                          styles.notificationTitle,
                          !notification.read && styles.unreadTitle
                        ]}>
                          {notification.title}
                        </Text>
                        <Text style={styles.notificationMessage}>
                          {notification.message}
                        </Text>
                        <Text style={styles.notificationTime}>
                          {formatTimeAgo(notification.timestamp)}
                        </Text>
                      </View>
                      <View style={styles.actionsContainer}>
                        {!notification.read && (
                          <IconButton
                            icon="check"
                            size={20}
                            iconColor="#10b981"
                            onPress={() => markAsRead(notification.id)}
                            style={styles.actionButton}
                          />
                        )}
                        <IconButton
                          icon="delete-outline"
                          size={20}
                          iconColor="#ef4444"
                          onPress={() => deleteNotification(notification.id)}
                          style={styles.actionButton}
                        />
                      </View>
                    </View>
                  </Card.Content>
                </Card>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="bell-outline" size={64} color="#9ca3af" />
            <Text style={styles.emptyTitle}>No Notifications</Text>
            <Text style={styles.emptySubtitle}>
              You're all caught up! Check back later for updates.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    backgroundColor: '#dc2626',
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingBottom: 20,
    paddingHorizontal: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#fca5a5',
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  notificationsSection: {
    padding: 16,
  },
  notificationCard: {
    marginBottom: 12,
    borderRadius: 12,
    elevation: 2,
  },
  notificationContent: {
    padding: 16,
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconContainer: {
    position: 'relative',
    marginRight: 16,
    padding: 8,
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
  },
  unreadBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#dc2626',
  },
  notificationBody: {
    flex: 1,
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  notificationMessage: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
    marginBottom: 8,
  },
  notificationTime: {
    fontSize: 12,
    color: '#9ca3af',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 64,
    marginTop: 64,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#6b7280',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    lineHeight: 20,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 64,
    marginTop: 64,
  },
  loadingText: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: 16,
    fontWeight: '500',
  },
  unreadNotificationCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#dc2626',
    backgroundColor: '#fef2f2',
  },
  unreadTitle: {
    fontWeight: '700',
    color: '#111827',
  },
  actionsContainer: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  actionButton: {
    margin: 0,
    width: 32,
    height: 32,
  },
});

// Skeleton Styles for Notifications Screen
const skeletonStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    backgroundColor: '#dc2626',
    paddingHorizontal: 20,
    paddingVertical: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
  },
  scrollContent: {
    padding: 16,
  },
  notificationCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  notificationContent: {
    padding: 16,
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  notificationTextSection: {
    flex: 1,
  },
});