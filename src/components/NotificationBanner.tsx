import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { Surface, IconButton } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface NotificationBannerProps {
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
  visible: boolean;
  onDismiss: () => void;
  duration?: number;
  actionText?: string;
  onActionPress?: () => void;
}

export default function NotificationBanner({
  type,
  message,
  visible,
  onDismiss,
  duration = 4000,
  actionText,
  onActionPress
}: NotificationBannerProps) {
  const [slideAnim] = useState(new Animated.Value(-100));

  useEffect(() => {
    if (visible) {
      // Slide down animation
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();

      // Auto-dismiss after duration
      const timer = setTimeout(() => {
        handleDismiss();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [visible, duration]);

  const handleDismiss = () => {
    Animated.timing(slideAnim, {
      toValue: -100,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      onDismiss();
    });
  };

  const getIcon = () => {
    switch (type) {
      case 'success':
        return 'check-circle';
      case 'error':
        return 'alert-circle';
      case 'warning':
        return 'alert';
      case 'info':
      default:
        return 'information';
    }
  };

  const getStyles = () => {
    switch (type) {
      case 'success':
        return {
          backgroundColor: '#dcfce7',
          borderColor: '#16a34a',
          iconColor: '#16a34a',
          textColor: '#166534',
        };
      case 'error':
        return {
          backgroundColor: '#fef2f2',
          borderColor: '#dc2626',
          iconColor: '#dc2626',
          textColor: '#991b1b',
        };
      case 'warning':
        return {
          backgroundColor: '#fffbeb',
          borderColor: '#f59e0b',
          iconColor: '#f59e0b',
          textColor: '#92400e',
        };
      case 'info':
      default:
        return {
          backgroundColor: '#eff6ff',
          borderColor: '#3b82f6',
          iconColor: '#3b82f6',
          textColor: '#1e40af',
        };
    }
  };

  if (!visible) return null;

  const bannerStyles = getStyles();

  return (
    <Animated.View 
      style={[
        styles.container,
        {
          transform: [{ translateY: slideAnim }],
        }
      ]}
    >
      <Surface style={[
        styles.banner,
        {
          backgroundColor: bannerStyles.backgroundColor,
          borderLeftColor: bannerStyles.borderColor,
        }
      ]}>
        <View style={styles.content}>
          <MaterialCommunityIcons 
            name={getIcon()} 
            size={24} 
            color={bannerStyles.iconColor}
            style={styles.icon}
          />
          <Text style={[
            styles.message,
            { color: bannerStyles.textColor }
          ]}>
            {message}
          </Text>
          <View style={styles.actions}>
            {actionText && onActionPress && (
              <TouchableOpacity
                onPress={onActionPress}
                style={[
                  styles.actionButton,
                  { borderColor: bannerStyles.borderColor }
                ]}
              >
                <Text style={[
                  styles.actionText,
                  { color: bannerStyles.iconColor }
                ]}>
                  {actionText}
                </Text>
              </TouchableOpacity>
            )}
            <IconButton
              icon="close"
              size={20}
              iconColor={bannerStyles.iconColor}
              onPress={handleDismiss}
              style={styles.closeButton}
            />
          </View>
        </View>
      </Surface>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    paddingHorizontal: 16,
    paddingTop: 50, // Account for status bar
  },
  banner: {
    borderRadius: 8,
    borderLeftWidth: 4,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  icon: {
    marginRight: 12,
  },
  message: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
    borderWidth: 1,
    marginRight: 8,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  closeButton: {
    margin: 0,
  },
});