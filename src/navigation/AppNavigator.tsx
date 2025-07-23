import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { View, StyleSheet, Alert } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import LoadingScreen from '../components/LoadingScreen';
import * as Linking from 'expo-linking';
import BottomNavigation from '../components/BottomNavigation';

// Auth Screens
import LoginScreen from '../screens/LoginScreen';
import SignupScreen from '../screens/SignupScreen';
import UserTypeSelectionScreen from '../screens/UserTypeSelectionScreen';
import BusinessSignupScreen from '../screens/BusinessSignupScreen';
import CreatorSignupScreen from '../screens/CreatorSignupScreen';
import ProfilePhotoUploadScreen from '../screens/ProfilePhotoUploadScreen';

// Main Screens
import WebInspiredHomeScreen from '../screens/WebInspiredHomeScreen';
import WebInspiredSearchScreen from '../screens/WebInspiredSearchScreen';
import CreatorsScreen from '../screens/CreatorsScreen';
import CampaignsScreen from '../screens/CampaignsScreen';
import RFPDetailsScreen from '../screens/RFPDetailsScreen';
import WalletScreen from '../screens/WalletScreen';
import ProfileScreen from '../screens/ProfileScreen';
import UltraModernNotificationsScreen from '../screens/UltraModernNotificationsScreen';
import AddCoinsScreen from '../screens/AddCoinsScreen';
import ConnectionsScreen from '../screens/ConnectionsScreen';
import TransactionsScreen from '../screens/TransactionsScreen';
import WithdrawScreen from '../screens/WithdrawScreen';
import ContractDetailScreen from '../screens/ContractDetailScreen';
import ContractsScreen from '../screens/ContractsScreen';
import SubmittedProposalsScreen from '../screens/SubmittedProposalsScreen';
import ReferralScreen from '../screens/ReferralScreen';
import UnlockedRFPsScreen from '../screens/UnlockedRFPsScreen';
import PostRFPScreen from '../screens/PostRFPScreen';
import RFPManagementScreen from '../screens/RFPManagementScreen';
import RFPProposalsScreen from '../screens/RFPProposalsScreen';
import CreateContractScreen from '../screens/CreateContractScreen';
import CampaignListsScreen from '../screens/CampaignListsScreen';
import CampaignDetailScreen from '../screens/CampaignDetailScreen';
import BusinessProfileScreen from '../screens/BusinessProfileScreen';
import MyCollabLinkScreen from '../screens/MyCollabLinkScreen';
import PortfolioManagementScreen from '../screens/PortfolioManagementScreen';


const Stack = createStackNavigator();

function AuthNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Signup" component={SignupScreen} />
      <Stack.Screen name="UserTypeSelection" component={UserTypeSelectionScreen} />
      <Stack.Screen name="BusinessSignup" component={BusinessSignupScreen} />
      <Stack.Screen name="CreatorSignup" component={CreatorSignupScreen} />
      <Stack.Screen name="ProfilePhotoUpload" component={ProfilePhotoUploadScreen} />
    </Stack.Navigator>
  );
}

function MainNavigator() {
  return (
    <View style={styles.container}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: '#ffffff',
            elevation: 0,
            shadowOpacity: 0,
            borderBottomWidth: 1,
            borderBottomColor: '#e5e7eb',
          },
          headerTintColor: '#dc2626',
          headerTitleStyle: {
            fontWeight: '600',
            fontSize: 18,
            color: '#111827',
          },
        }}
      >
        <Stack.Screen 
          name="Home" 
          component={WebInspiredHomeScreen} 
          options={{ title: 'Dashboard' }}
        />
        <Stack.Screen 
          name="ProfilePhotoUpload" 
          component={ProfilePhotoUploadScreen} 
          options={{ title: 'Add Profile Photo' }}
        />
        <Stack.Screen 
          name="Search" 
          component={WebInspiredSearchScreen} 
          options={{ title: 'AI Creator Search' }}
        />
        <Stack.Screen 
          name="Creators" 
          component={CreatorsScreen} 
          options={{ title: 'Find Creators' }}
        />
        <Stack.Screen 
          name="Campaigns" 
          component={CampaignsScreen} 
          options={{ title: 'Campaigns' }}
        />
        <Stack.Screen 
          name="RFPDetails" 
          component={RFPDetailsScreen} 
          options={{ title: 'Campaign Details' }}
        />
        <Stack.Screen 
          name="Wallet" 
          component={WalletScreen} 
          options={{ title: 'Wallet' }}
        />
        <Stack.Screen 
          name="AddCoins" 
          component={AddCoinsScreen} 
          options={{ title: 'Add Coins' }}
        />
        <Stack.Screen 
          name="Transactions" 
          component={TransactionsScreen} 
          options={{ title: 'Transactions' }}
        />
        <Stack.Screen 
          name="Withdraw" 
          component={WithdrawScreen} 
          options={{ title: 'Withdraw Funds' }}
        />
        <Stack.Screen 
          name="Contracts" 
          component={ContractsScreen} 
          options={{ title: 'Contracts' }}
        />
        <Stack.Screen 
          name="ContractDetail" 
          component={ContractDetailScreen} 
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="SubmittedProposals" 
          component={SubmittedProposalsScreen} 
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="Referral" 
          component={ReferralScreen} 
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="Profile" 
          component={ProfileScreen} 
          options={{ title: 'Profile' }}
        />
        <Stack.Screen 
          name="BusinessProfile" 
          component={BusinessProfileScreen} 
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="Connections" 
          component={ConnectionsScreen} 
          options={{ title: 'My Connections' }}
        />
        <Stack.Screen 
          name="Notifications" 
          component={UltraModernNotificationsScreen} 
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="UnlockedRFPs" 
          component={UnlockedRFPsScreen} 
          options={{ title: 'Unlocked RFPs' }}
        />
        <Stack.Screen 
          name="PostRFP" 
          component={PostRFPScreen} 
          options={{ title: 'Post New RFP' }}
        />
        <Stack.Screen 
          name="RFPManagement" 
          component={RFPManagementScreen} 
          options={{ title: 'RFP Management' }}
        />
        <Stack.Screen 
          name="RFPProposals" 
          component={RFPProposalsScreen} 
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="CreateContract" 
          component={CreateContractScreen} 
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="CampaignLists" 
          component={CampaignListsScreen} 
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="CampaignDetail" 
          component={CampaignDetailScreen} 
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="MyCollabLink" 
          component={MyCollabLinkScreen} 
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="PortfolioManagement" 
          component={PortfolioManagementScreen} 
          options={{ headerShown: false }}
        />

      </Stack.Navigator>
      <BottomNavigation />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
});

export default function AppNavigator() {
  const { user, loading } = useAuth();

  // Handle deep links for payment results
  useEffect(() => {
    const handleDeepLink = (url: string) => {
      console.log('🔗 Deep link received:', url);
      
      if (url.includes('payment-result') || url.includes('dashboard')) {
        const params = url.split('?')[1];
        if (params) {
          const urlParams = new URLSearchParams(params);
          const status = urlParams.get('status');
          const coins = urlParams.get('coins');
          const balance = urlParams.get('balance');
          const amount = urlParams.get('amount');
          const error = urlParams.get('error');
          const txnId = urlParams.get('txnId');
          
          if (status === 'success') {
            Alert.alert(
              'Payment Successful! 🎉',
              `${coins} coins have been added to your wallet.\n\nPayment: ₹${amount}\nNew Balance: ${balance} coins\nTransaction ID: ${txnId}`,
              [
                { 
                  text: 'View Wallet', 
                  onPress: () => {
                    // Navigate to wallet screen
                    // This will be handled by the navigation state
                  }
                },
                { text: 'OK' }
              ]
            );
          } else if (status === 'failed') {
            Alert.alert(
              'Payment Failed',
              `Your payment could not be processed.\n\nError: ${error || 'Unknown error'}\nTransaction ID: ${txnId}`,
              [
                { text: 'Try Again' },
                { text: 'OK' }
              ]
            );
          }
        }
      }
    };

    const subscription = Linking.addEventListener('url', ({ url }) => {
      handleDeepLink(url);
    });

    // Handle initial URL if app was opened via deep link
    Linking.getInitialURL().then((url) => {
      if (url) {
        handleDeepLink(url);
      }
    });

    return () => subscription.remove();
  }, []);

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          <Stack.Screen name="Main" component={MainNavigator} />
        ) : (
          <Stack.Screen name="Auth" component={AuthNavigator} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}