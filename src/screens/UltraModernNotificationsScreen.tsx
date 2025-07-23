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
} from 'react-native';
import {
  Surface,
  ActivityIndicator,
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { NavigationProp } from '@react-navigation/native';
import { API_BASE_URL } from '../config/api';

interface UltraModernNotificationsScreenProps {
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

export default function UltraModernNotificationsScreen({ navigation }: UltraModernNotificationsScreenProps) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchNotifications = async () => {
    if (!user) return;

    try {
      const token = await user.getIdToken();
      console.log('[NOTIFICATIONS-SCREEN] Fetching notifications from:', `${API_BASE_URL}/api/notifications`);
      const response = await fetch(`${API_BASE_URL}/api/notifications`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      console.log('[NOTIFICATIONS-SCREEN] Response status:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log('[NOTIFICATIONS-SCREEN] Received data:', data);
        console.log('[NOTIFICATIONS-SCREEN] Data length:', data.length);
        setNotifications(data);
      } else {
        console.error('[NOTIFICATIONS-SCREEN] Failed to fetch:', response.status);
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
      console.log('[NOTIFICATIONS-SCREEN] Marking notification as read:', notificationId);
      
      const response = await fetch(`${API_BASE_URL}/api/notifications/${notificationId}/read`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        // Remove the notification from the list since we only show unread notifications
        setNotifications(prev => prev.filter(n => n.id !== notificationId));
      } else {
        console.error('[NOTIFICATIONS-SCREEN] Failed to mark notification as read');
      }
    } catch (error) {
      console.error('[NOTIFICATIONS-SCREEN] Error marking notification as read:', error);
    }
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

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const notificationTime = new Date(timestamp);
    const diffInHours = Math.floor((now.getTime() - notificationTime.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    if (diffInHours < 168) return `${Math.floor(diffInHours / 24)}d ago`;
    return notificationTime.toLocaleDateString();
  };

  const UltraNotificationCard = ({ notification }: { notification: Notification }) => (
    <TouchableOpacity onPress={() => markAsRead(notification.id)}>
      <Surface style={[styles.notificationCard, !notification.read && styles.unreadCard]}>
        <View style={styles.notificationContent}>
          <View style={[styles.iconContainer, { backgroundColor: getNotificationColor(notification.type) + '20' }]}>
            <MaterialCommunityIcons
              name={getNotificationIcon(notification.type)}
              size={24}
              color={getNotificationColor(notification.type)}
            />
            {!notification.read && <View style={styles.unreadDot} />}
          </View>
          
          <View style={styles.notificationBody}>
            <Text style={styles.notificationTitle}>
              {notification.title}
            </Text>
            <Text style={styles.notificationMessage}>
              {notification.message}
            </Text>
            <Text style={styles.notificationTime}>
              {formatTimeAgo(notification.timestamp)}
            </Text>
            <Text style={styles.tapToRemoveText}>
              Tap to remove notification
            </Text>
          </View>

          <TouchableOpacity style={styles.actionButton}>
            <MaterialCommunityIcons name="check" size={20} color="#9ca3af" />
          </TouchableOpacity>
        </View>
      </Surface>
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
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color="#ffffff" />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Notifications</Text>
          <Text style={styles.headerSubtitle}>Stay updated with your activities</Text>
        </View>
        {notifications.some(n => !n.read) && (
          <TouchableOpacity style={styles.markAllButton}>
            <MaterialCommunityIcons name="check-all" size={20} color="#ffffff" />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {notifications.length > 0 ? (
          <View style={styles.notificationsSection}>
            <View style={styles.statsHeader}>
              <Text style={styles.statsText}>
                {notifications.filter(n => !n.read).length} unread • {notifications.length} total
              </Text>
            </View>
            
            {notifications.map((notification) => (
              <UltraNotificationCard key={notification.id} notification={notification} />
            ))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
              <MaterialCommunityIcons name="bell-sleep" size={80} color="#d1d5db" />
            </View>
            <Text style={styles.emptyTitle}>All caught up!</Text>
            <Text style={styles.emptySubtitle}>
              You're all set. New notifications will appear here when they arrive.
            </Text>
            <TouchableOpacity style={styles.refreshButton} onPress={handleRefresh}>
              <MaterialCommunityIcons name="refresh" size={20} color="#dc2626" />
              <Text style={styles.refreshButtonText}>Check again</Text>
            </TouchableOpacity>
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
  markAllButton: {
    padding: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 24,
  },
  content: {
    flex: 1,
    marginTop: -12,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  notificationsSection: {
    padding: 20,
    paddingTop: 32,
  },
  statsHeader: {
    marginBottom: 20,
  },
  statsText: {
    fontSize: 16,
    color: '#6b7280',
    fontWeight: '600',
  },
  notificationCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  unreadCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#dc2626',
    elevation: 4,
  },
  notificationContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 20,
  },
  iconContainer: {
    position: 'relative',
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  unreadDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#dc2626',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  notificationBody: {
    flex: 1,
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
    lineHeight: 22,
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
    fontWeight: '500',
  },
  tapToRemoveText: {
    fontSize: 10,
    color: '#9ca3af',
    fontStyle: 'italic',
    marginTop: 4,
  },
  actionButton: {
    padding: 4,
  },
  emptyState: {
    alignItems: 'center',
    padding: 64,
    marginTop: 64,
  },
  emptyIconContainer: {
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#6b7280',
    marginBottom: 12,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#9ca3af',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    elevation: 2,
    gap: 8,
  },
  refreshButtonText: {
    fontSize: 16,
    color: '#dc2626',
    fontWeight: '600',
  },
  bottomSpacing: {
    height: 40,
  },
});