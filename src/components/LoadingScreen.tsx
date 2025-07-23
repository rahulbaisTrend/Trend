import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ActivityIndicator, Surface } from 'react-native-paper';

export default function LoadingScreen() {
  return (
    <View style={styles.container}>
      <Surface style={styles.surface}>
        <ActivityIndicator size="large" color="#dc2626" />
        <Text style={styles.title}>TrendCollab</Text>
        <Text style={styles.subtitle}>Loading...</Text>
      </Surface>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
  },
  surface: {
    padding: 40,
    borderRadius: 20,
    alignItems: 'center',
    elevation: 4,
    backgroundColor: '#ffffff',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#dc2626',
    marginTop: 20,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
  },
});