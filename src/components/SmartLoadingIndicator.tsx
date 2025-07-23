import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { Surface, Card } from 'react-native-paper';

interface SmartLoadingIndicatorProps {
  message?: string;
  type?: 'initial' | 'refresh' | 'action';
  showBackground?: boolean;
}

export default function SmartLoadingIndicator({ 
  message = 'Loading...', 
  type = 'initial',
  showBackground = true 
}: SmartLoadingIndicatorProps) {
  const getLoadingStyle = () => {
    switch (type) {
      case 'refresh':
        return styles.refreshLoading;
      case 'action':
        return styles.actionLoading;
      default:
        return styles.initialLoading;
    }
  };

  if (type === 'refresh') {
    return (
      <View style={styles.refreshContainer}>
        <ActivityIndicator size="small" color="#dc2626" />
        <Text style={styles.refreshText}>Refreshing...</Text>
      </View>
    );
  }

  if (type === 'action') {
    return (
      <View style={styles.actionContainer}>
        <ActivityIndicator size="small" color="#dc2626" />
        <Text style={styles.actionText}>{message}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, showBackground && styles.backgroundContainer]}>
      <Surface style={styles.loadingCard}>
        <ActivityIndicator size="large" color="#dc2626" />
        <Text style={styles.loadingText}>{message}</Text>
        <Text style={styles.subText}>Please wait while we load your data</Text>
      </Surface>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  backgroundContainer: {
    backgroundColor: '#f8fafc',
  },
  loadingCard: {
    padding: 30,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 4,
    backgroundColor: '#ffffff',
  },
  loadingText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    marginTop: 16,
    marginBottom: 8,
  },
  subText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  refreshContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    marginBottom: 16,
    elevation: 2,
  },
  refreshText: {
    fontSize: 14,
    color: '#dc2626',
    marginLeft: 8,
    fontWeight: '500',
  },
  actionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  actionText: {
    fontSize: 14,
    color: '#dc2626',
    marginLeft: 8,
    fontWeight: '500',
  },
  refreshLoading: {
    // Custom refresh styles
  },
  actionLoading: {
    // Custom action styles
  },
  initialLoading: {
    // Custom initial loading styles
  },
});