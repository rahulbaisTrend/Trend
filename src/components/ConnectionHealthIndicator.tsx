import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Surface } from 'react-native-paper';

interface ConnectionHealthIndicatorProps {
  isConnected: boolean;
  isLoading?: boolean;
  lastSync?: number;
  showSyncTime?: boolean;
}

export default function ConnectionHealthIndicator({
  isConnected,
  isLoading = false,
  lastSync,
  showSyncTime = true
}: ConnectionHealthIndicatorProps) {
  const [pulseAnim] = useState(new Animated.Value(1));
  const [slideAnim] = useState(new Animated.Value(-100));

  useEffect(() => {
    if (isLoading) {
      // Pulse animation for loading state
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 0.6,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      pulseAnim.stopAnimation();
      pulseAnim.setValue(1);
    }
  }, [isLoading]);

  useEffect(() => {
    if (!isConnected) {
      // Slide down to show offline indicator
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      // Slide up to hide when connected
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [isConnected]);

  const getStatusColor = () => {
    if (isLoading) return '#f59e0b';
    return isConnected ? '#16a34a' : '#dc2626';
  };

  const getStatusText = () => {
    if (isLoading) return 'Syncing...';
    return isConnected ? 'Connected' : 'Offline';
  };

  const getStatusIcon = () => {
    if (isLoading) return 'sync';
    return isConnected ? 'wifi' : 'wifi-off';
  };

  const formatLastSync = () => {
    if (!lastSync) return '';
    const now = Date.now();
    const diff = now - lastSync;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return `${seconds}s ago`;
  };

  return (
    <>
      {/* Connection Status Bar */}
      <View style={[styles.statusBar, { backgroundColor: getStatusColor() }]}>
        <Animated.View style={[styles.statusContent, { opacity: pulseAnim }]}>
          <MaterialCommunityIcons
            name={getStatusIcon()}
            size={16}
            color="#ffffff"
            style={styles.statusIcon}
          />
          <Text style={styles.statusText}>{getStatusText()}</Text>
          {showSyncTime && lastSync && isConnected && (
            <Text style={styles.syncTime}>Last sync: {formatLastSync()}</Text>
          )}
        </Animated.View>
      </View>

      {/* Offline Banner */}
      <Animated.View
        style={[
          styles.offlineBanner,
          {
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <Surface style={styles.offlineContent}>
          <MaterialCommunityIcons
            name="wifi-off"
            size={20}
            color="#dc2626"
            style={styles.offlineIcon}
          />
          <Text style={styles.offlineText}>
            You're offline. Data may not be up to date.
          </Text>
        </Surface>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  statusBar: {
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  statusContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIcon: {
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    color: '#ffffff',
    fontWeight: '500',
  },
  syncTime: {
    fontSize: 10,
    color: '#ffffff',
    marginLeft: 8,
    opacity: 0.8,
  },
  offlineBanner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 999,
    paddingHorizontal: 16,
    paddingTop: 50,
  },
  offlineContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#fef2f2',
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#dc2626',
    elevation: 4,
  },
  offlineIcon: {
    marginRight: 8,
  },
  offlineText: {
    fontSize: 14,
    color: '#991b1b',
    fontWeight: '500',
  },
});