import React, { useState, useEffect } from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { useNavigation, useRoute } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { API_BASE_URL } from '../config/api';

interface BottomNavigationProps {}

export default function BottomNavigation({}: BottomNavigationProps) {
  const { user, userProfile } = useAuth();
  const navigation = useNavigation<any>();
  const route = useRoute();
  const [unreadCount, setUnreadCount] = useState(0);

  // Get user type to show appropriate navigation items
  const userType = userProfile?.user_type || 'creator';
  const isCreator = userType === 'creator';
  const isBusiness = userType === 'business';

  useEffect(() => {
    const fetchUnreadNotifications = async () => {
      if (!user) return;
      
      try {
        console.log('[MOBILE-NOTIFICATIONS] Fetching notifications from:', `${API_BASE_URL}/api/notifications`);
        const token = await user.getIdToken();
        const response = await fetch(`${API_BASE_URL}/api/notifications`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        console.log('[MOBILE-NOTIFICATIONS] Response status:', response.status);
        
        if (response.ok) {
          const notifications = await response.json();
          console.log('[MOBILE-NOTIFICATIONS] Received', notifications.length, 'notifications');
          const unread = notifications.filter((n: any) => !n.read).length;
          console.log('[MOBILE-NOTIFICATIONS] Unread count:', unread);
          setUnreadCount(unread);
        } else {
          console.error('[MOBILE-NOTIFICATIONS] Failed to fetch notifications:', response.status);
        }
      } catch (error) {
        console.error('[MOBILE-NOTIFICATIONS] Error fetching notifications:', error);
      }
    };

    fetchUnreadNotifications();
    // Refresh every 30 seconds
    const interval = setInterval(fetchUnreadNotifications, 30000);
    return () => clearInterval(interval);
  }, [user]);

  const navigationItems = [
    {
      name: 'Dashboard',
      icon: 'view-dashboard',
      screen: 'Home',
      activeScreen: ['Home']
    },
    {
      name: 'Search',
      icon: 'magnify',
      screen: 'Search',
      activeScreen: ['Search', 'Creators']
    },
    {
      name: 'Connections',
      icon: 'account-group',
      screen: 'Connections',
      activeScreen: ['Connect', 'Connections']
    },
    {
      name: 'Notifications',
      icon: 'bell',
      screen: 'Notifications',
      activeScreen: ['Notifications']
    }
  ];

  const navItems = navigationItems;

  const handleNavigation = (screen: string) => {
    navigation.navigate(screen);
  };

  const isActive = (activeScreens: string[]) => {
    return activeScreens.includes(route.name);
  };

  return (
    <View style={styles.container}>
      <View style={styles.navigationBar}>
        {navItems.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={styles.navItem}
            onPress={() => handleNavigation(item.screen)}
            activeOpacity={0.7}
          >
            <View style={styles.iconContainer}>
              <MaterialCommunityIcons
                name={item.icon as any}
                size={20}
                color={isActive(item.activeScreen) ? '#dc2626' : '#6b7280'}
              />
              {item.name === 'Notifications' && unreadCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {unreadCount > 99 ? '99+' : unreadCount.toString()}
                  </Text>
                </View>
              )}
            </View>
            <Text
              style={[
                styles.navLabel,
                {
                  color: isActive(item.activeScreen) ? '#dc2626' : '#6b7280',
                  fontWeight: isActive(item.activeScreen) ? '600' : '500'
                }
              ]}
            >
              {item.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingBottom: 34, // Safe area for iOS
    zIndex: 1000,
  },
  navigationBar: {
    flexDirection: 'row',
    paddingTop: 8,
    paddingHorizontal: 8,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  navLabel: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  iconContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#dc2626',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '600',
  },
});