import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { Provider as PaperProvider, MD3LightTheme } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/contexts/AuthContext';
import AppNavigator from './src/navigation/AppNavigator';
// Initialize Firebase before app starts
import './src/services/firebase';

// Custom theme matching TrendCollab web mobile design
const trendCollabTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#dc2626', // Red primary color from web
    secondary: '#f59e0b', // Amber secondary  
    tertiary: '#10b981', // Green tertiary
    surface: '#ffffff',
    surfaceVariant: '#f9fafb',
    background: '#ffffff',
    error: '#ef4444',
    onPrimary: '#ffffff',
    onSecondary: '#000000',
    onSurface: '#111827',
    onBackground: '#111827',
    outline: '#e5e7eb',
    outlineVariant: '#f3f4f6',
  },
};

export default function App() {
  return (
    <SafeAreaProvider>
      <PaperProvider theme={trendCollabTheme}>
        <AuthProvider>
          <AppNavigator />
          <StatusBar style="dark" backgroundColor="#ffffff" />
        </AuthProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}