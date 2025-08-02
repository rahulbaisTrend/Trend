import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  SafeAreaView,
  Alert,
  Linking,
  Platform,
} from 'react-native';
import { Avatar } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL, makeApiCall } from '../config/api';
import { NetworkHelper } from '../utils/networkHelper';
import SuccessModal from '../components/SuccessModal';
import { PayUPaymentService } from '../services/payuPaymentService';


interface Stats {
  unlockedRfps: number;
  proposals: number;
  contracts: number;
  profileScore: number;
}

const WebInspiredHomeScreen = ({ navigation }: any) => {
  const { user } = useAuth();
  const [userProfile, setUserProfile] = useState<any>(null);
  const [userType, setUserType] = useState<string>('creator'); // Track user type explicitly
  const [wallet, setWallet] = useState<any>(null);
  const [stats, setStats] = useState<Stats>({
    unlockedRfps: 0,
    proposals: 0,
    contracts: 0,
    profileScore: 75,
  });
  const [loading, setLoading] = useState(true);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  useEffect(() => {
    if (user) {
      console.log('User authenticated, loading data for:', user.uid);
      loadUserData();
    } else {
      console.log('No user authenticated yet');
    }
  }, [user]);

  // Force wallet refresh when screen is navigated to (for iOS payment returns)
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      if (Platform.OS === 'ios' && user) {
        console.log('💰 [iOS-NAVIGATION] Screen focused via navigation - checking for payment completion');
        // Small delay to ensure any payment completion has been processed
        setTimeout(async () => {
          const needsRefresh = await PayUPaymentService.checkWalletUpdateNeeded();
          if (needsRefresh) {
            console.log('💰 [iOS-NAVIGATION] Payment detected - forcing wallet refresh');
            await refreshWalletBalance();
            await PayUPaymentService.clearWalletUpdateFlag();
          }
        }, 500);
      }
    });

    return unsubscribe;
  }, [navigation, user]);

  // Real-time wallet balance refresh when screen is focused
  useFocusEffect(
    React.useCallback(() => {
      const checkWalletRefresh = async () => {
        try {
          console.log('💰 [iOS-WALLET-FOCUS] Screen focused, checking wallet refresh needs...');
          console.log('💰 [iOS-WALLET-FOCUS] Platform:', Platform.OS);
          
          const walletUpdateNeeded = await PayUPaymentService.checkWalletUpdateNeeded();
          
          if (walletUpdateNeeded) {
            console.log('💰 [iOS-WALLET-FOCUS] Wallet update flag detected - triggering refresh...');
            await refreshWalletBalance();
            await PayUPaymentService.clearWalletUpdateFlag();
          }
          // Removed aggressive iOS refresh to prevent infinite loop
        } catch (error) {
          console.error('❌ [iOS-WALLET-FOCUS] Error checking wallet refresh:', error);
        }
      };

      if (user) {
        checkWalletRefresh();
      }
    }, [user]) // Removed wallet dependency to prevent infinite loop
  );

  // Check for success modal whenever userProfile changes
  useEffect(() => {
    if (userProfile && user?.uid) {
      console.log('🎯 userProfile changed, checking success modal for:', userProfile?.displayName);
      checkAndShowSuccessModal(userProfile);
    }
  }, [userProfile, user?.uid]);

  const loadUserData = async () => {
    try {
      const token = await user?.getIdToken();
      if (!token) {
        console.error('No authentication token available');
        return;
      }

      console.log('Starting to load user data...');
      
      // Test server connection first
      console.log('🔗 Testing server connection...');
      const serverTest = await fetch(`${API_BASE_URL}/api/test/server`);
      
      if (serverTest.ok) {
        const serverData = await serverTest.json();
        console.log('✅ Server connection successful:', serverData);
      } else {
        console.error('❌ Server connection failed:', serverTest.status);
        return;
      }
      
      let profile = null;
      
      // Mobile app always uses production URL - no fallback to avoid confusion
      const urlsToTry = [
        'https://trendcollab.com'
      ];
      
      let workingUrl = null;
      
      // Try to find a working URL using the robust makeApiCall function
      for (const url of urlsToTry) {
        try {
          console.log(`🔗 Trying ${url}...`);
          
          // Temporarily override API_BASE_URL for this test
          const originalApiUrl = API_BASE_URL;
          
          // Test business profile first (since user is business)
          let businessRes = null;
          let creatorRes = null;
          
          try {
            // Manually construct the request with this URL
            businessRes = await fetch(`${url}/api/business-profile`, {
              method: 'GET',
              headers: { 
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Cache-Control': 'no-cache'
              },
              timeout: 10000
            });
          } catch (err) {
            console.log(`Business profile failed for ${url}:`, err.message);
          }

          try {
            // Test creator profile as fallback
            creatorRes = await fetch(`${url}/api/creator/profile`, {
              method: 'GET',
              headers: { 
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Cache-Control': 'no-cache'
              },
              timeout: 10000
            });
          } catch (err) {
            console.log(`Creator profile failed for ${url}:`, err.message);
          }
          
          // Check business profile first
          if (businessRes && businessRes.ok) {
            profile = await businessRes.json();
            setUserProfile(profile);
            setUserType('business');
            workingUrl = url;
            console.log('✅ Business profile loaded from:', url);
            console.log('🏢 User type set to: business');
            break;
          } else if (creatorRes && creatorRes.ok) {
            profile = await creatorRes.json();
            setUserProfile(profile);
            setUserType('creator');
            workingUrl = url;
            console.log('✅ Creator profile loaded from:', url);
            console.log('👤 User type set to: creator');
            break;
          } else if (businessRes && businessRes.status === 404 && creatorRes && creatorRes.status === 404) {
            // Both profiles 404 - server is reachable but no profiles exist
            console.log(`Both profiles 404 on ${url}, checking auth user endpoint for user type`);
            
            // Try to get user type from auth endpoint
            try {
              const authRes = await fetch(`${url}/api/auth/user`, {
                method: 'GET',
                headers: { 
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json',
                  'Accept': 'application/json',
                },
                timeout: 10000
              });
              
              if (authRes.ok) {
                const authData = await authRes.json();
                console.log('✅ Auth user data:', authData);
                
                // Set user type based on auth data
                if (authData.userType === 'business') {
                  setUserType('business');
                  console.log('🏢 User type set to: business (from auth endpoint)');
                } else {
                  setUserType('creator');
                  console.log('👤 User type set to: creator (from auth endpoint)');
                }
                
                workingUrl = url;
                break;
              }
            } catch (authError) {
              console.log('❌ Auth endpoint failed:', authError.message);
            }
            
            // Fallback to creator for new users
            workingUrl = url;
            setUserType('creator');
            console.log('👤 User type set to: creator (fallback for new user)');
            break;
          } else {
            console.log(`⚠️ ${url} returned status - Creator: ${creatorRes?.status}, Business: ${businessRes?.status}`);
          }
        } catch (error: any) {
          console.log(`❌ ${url} failed: ${error.message}`);
          continue;
        }
      }
      
      if (!workingUrl) {
        console.log('⚠️ All URLs failed or profile not found');
        console.log('🔍 Debug user object:', {
          userEmail: user?.email,
          userDisplayName: user?.displayName,
          userUid: user?.uid
        });
        
        // Default to creator for new users who haven't completed profile setup
        setUserType('creator');
        console.log('👤 Set user type to creator (fallback for connection issues)');
        workingUrl = urlsToTry[0]; // Use first URL as fallback
      }
      
      // If both fail, create a basic profile from Firebase user data
      if (!profile && user) {
        profile = {
          displayName: user.displayName || user.email?.split('@')[0] || 'User',
          contactEmail: user.email,
          profileImage: user.photoURL,
          userType: 'creator' // Default assumption for new users
        };
        setUserProfile(profile);
        console.log('Created basic profile from Firebase user data');
      }

      // Use working URL for all subsequent API calls
      const apiBaseUrl = workingUrl || urlsToTry[0]; // Fallback to first URL if none worked
      
      // Load wallet data with robust error handling
      console.log('📊 Loading wallet data...');
      try {
        const walletRes = await makeApiCall('/api/wallets/balance', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (walletRes.ok) {
          const walletData = await walletRes.json();
          setWallet(walletData);
          console.log('✅ Wallet loaded successfully:', walletData);
        } else {
          console.error('⚠️ Wallet API returned error:', walletRes.status);
          setWallet({ balance: 0 });
        }
      } catch (walletError: any) {
        console.error('❌ Wallet loading failed:', walletError.message);
        setWallet({ balance: 0 });
      }

      // Load dashboard stats with robust error handling
      console.log('📊 Loading dashboard stats...');
      const statsPromises = [
        makeApiCall('/api/rfps/unlocked', {
          headers: { 'Authorization': `Bearer ${token}` }
        }).then(async res => {
          if (res.ok) {
            const data = await res.json();
            console.log('✅ RFPs loaded:', data.length || 0);
            return { type: 'rfps', data: data.length || 0 };
          } else {
            console.error('⚠️ RFPs API error:', res.status);
            return { type: 'rfps', data: 0 };
          }
        }).catch(error => {
          console.error('❌ RFPs loading failed:', error.message);
          return { type: 'rfps', data: 0 };
        }),
        
        makeApiCall('/api/proposals/my-proposals', {
          headers: { 'Authorization': `Bearer ${token}` }
        }).then(async res => {
          if (res.ok) {
            const data = await res.json();
            console.log('✅ Proposals loaded:', data.length || 0);
            return { type: 'proposals', data: data.length || 0 };
          } else {
            console.error('⚠️ Proposals API error:', res.status);
            return { type: 'proposals', data: 0 };
          }
        }).catch(error => {
          console.error('❌ Proposals loading failed:', error.message);
          return { type: 'proposals', data: 0 };
        }),
        
        makeApiCall('/api/contracts/creator', {
          headers: { 'Authorization': `Bearer ${token}` }
        }).then(async res => {
          if (res.ok) {
            const data = await res.json();
            console.log('✅ Contracts loaded:', data.length || 0);
            return { type: 'contracts', data: data.length || 0 };
          } else if (res.status === 403) {
            console.log('⚠️ Contracts require creator profile - user needs to complete signup');
            return { type: 'contracts', data: 0 };
          } else {
            console.error('⚠️ Contracts API error:', res.status);
            return { type: 'contracts', data: 0 };
          }
        }).catch(error => {
          if (error.message.includes('403')) {
            console.log('⚠️ Contracts require creator profile');
          } else {
            console.error('❌ Contracts loading failed:', error.message);
          }
          return { type: 'contracts', data: 0 };
        })
      ];
      
      const results = await Promise.all(statsPromises);
      const unlockedRfps = results.find(r => r.type === 'rfps')?.data || 0;
      const proposals = results.find(r => r.type === 'proposals')?.data || 0;
      const contracts = results.find(r => r.type === 'contracts')?.data || 0;



      // Calculate profile score based on loaded profile
      const profileScore = calculateProfileScore(profile);

      console.log('📊 Final stats:', { unlockedRfps, proposals, contracts, profileScore });
      
      setStats({
        unlockedRfps,
        proposals,
        contracts,
        profileScore,
      });
      
      console.log('✅ Data loading completed successfully');
      
      // Check if we should show success modal for newly completed creator
      // Use userProfile state instead of local profile variable
      if (userProfile) {
        console.log('🎯 CALLING checkAndShowSuccessModal with profile:', userProfile?.displayName);
        await checkAndShowSuccessModal(userProfile);
      } else {
        console.log('🎯 No userProfile available for success modal check');
      }
    } catch (error) {
      console.error('❌ Error loading data:', error);
      // Set default values if API calls fail
      setStats({
        unlockedRfps: 0,
        proposals: 0,
        contracts: 0,
        profileScore: 0,
      });
    } finally {
      setLoading(false);
    }
  };

  // Real-time wallet balance refresh function
  const refreshWalletBalance = async () => {
    try {
      const token = await user?.getIdToken(true); // Force token refresh
      if (!token) {
        console.error('💰 No auth token available for wallet refresh');
        return;
      }

      console.log('💰 [iOS-WALLET-REFRESH] Starting wallet balance refresh...');
      console.log('💰 [iOS-WALLET-REFRESH] User ID:', user?.uid);
      console.log('💰 [iOS-WALLET-REFRESH] Current wallet state:', wallet);
      
      // Add cache busting parameter
      const cacheBreaker = Date.now();
      const walletRes = await makeApiCall(`/api/wallets/balance?_t=${cacheBreaker}`, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        }
      });

      console.log('💰 [iOS-WALLET-REFRESH] API response status:', walletRes.status);

      if (walletRes.ok) {
        const walletData = await walletRes.json();
        console.log('💰 [iOS-WALLET-REFRESH] New wallet data from server:', walletData);
        console.log('💰 [iOS-WALLET-REFRESH] Previous wallet balance:', wallet?.balance);
        console.log('💰 [iOS-WALLET-REFRESH] New wallet balance:', walletData.balance);
        
        // Direct state update - no clearing to prevent render issues
        setWallet(walletData);
        console.log('✅ [iOS-WALLET-REFRESH] Wallet state updated successfully', walletData);
        
      } else {
        console.error('⚠️ [iOS-WALLET-REFRESH] Wallet refresh failed with status:', walletRes.status);
        
        // Try the alternative endpoint as fallback
        const fallbackRes = await makeApiCall(`/api/wallet?_t=${cacheBreaker}`, {
          headers: { 
            'Authorization': `Bearer ${token}`,
            'Cache-Control': 'no-cache'
          }
        });
        
        if (fallbackRes.ok) {
          const walletData = await fallbackRes.json();
          console.log('✅ [iOS-WALLET-REFRESH] Fallback wallet refresh successful:', walletData);
          setWallet(walletData);
        }
      }
    } catch (error) {
      console.error('❌ [iOS-WALLET-REFRESH] Error refreshing wallet balance:', error);
    }
  };

  // Check if we should show the success modal for newly completed creators
  const checkAndShowSuccessModal = async (profile: any) => {
    try {
      if (!user?.uid || !profile) {
        console.log('🎯 No user or profile - skipping success modal check');
        return;
      }

      // Check if this is a creator with a completed profile
      const profileScore = calculateProfileScore(profile);
      const hasCompleteProfile = profileScore >= 10; // 10% or higher completion

      console.log('🎯 SUCCESS MODAL CHECK:', {
        userId: user.uid,
        hasProfile: !!profile,
        profileScore,
        hasCompleteProfile
      });

      // Only show for creators with complete profiles
      if (!hasCompleteProfile) {
        console.log('🎯 Profile not complete enough (score < 10%) - not showing success modal');
        return;
      }

      // Check if we've already shown the welcome modal for this user
      const welcomeShownKey = `welcome_modal_shown_${user.uid}`;
      const alreadyShown = await AsyncStorage.getItem(welcomeShownKey);
      
      if (alreadyShown === 'true') {
        console.log('🎯 Welcome modal already shown for this user - skipping');
        return;
      }

      // Show the success modal for first-time completed creators
      console.log('🎯 🎉 SHOWING SUCCESS MODAL for newly completed creator!');
      setShowSuccessModal(true);
      
      // Mark as shown so it doesn't appear again
      await AsyncStorage.setItem(welcomeShownKey, 'true');
      
    } catch (error) {
      console.error('Error checking success modal:', error);
    }
  };

  const handleSearchPress = () => {
    navigation.navigate('Search');
  };

  const handleAddCoins = () => {
    navigation.navigate('AddCoins');
  };

  const handleWithdraw = () => {
    navigation.navigate('Withdraw');
  };

  // Success modal handlers
  const handleSuccessModalClose = () => {
    setShowSuccessModal(false);
  };



  const getInitials = (name: string) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  const calculateProfileScore = (profile: any) => {
    if (!profile) return 0;
    
    const fields = [
      'displayName', 'bio', 'location', 'niche', 'instagramHandle', 
      'instagramFollowers', 'youtubeChannel', 'profileImage', 
      'connectionFee', 'contactEmail', 'languages', 'dateOfBirth', 'gender'
    ];
    
    const completedFields = fields.filter(field => {
      const value = profile[field];
      if (field === 'languages') return Array.isArray(value) && value.length > 0;
      return value !== undefined && value !== null && value !== '' && value !== 0;
    });
    
    return Math.round((completedFields.length / fields.length) * 100);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading dashboard...</Text>
          <Text style={styles.debugText}>Fetching user profile and data</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      
      {/* Clean Header - Minimal like web version */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.logoSection}>
            <View style={styles.logoIcon}>
              <MaterialCommunityIcons name="account-group" size={20} color="#ffffff" />
            </View>
            <Text style={styles.logoText}>TrendCollab</Text>
          </View>
          
          {/* Wallet Display - Clean like web */}
          <View style={styles.walletDisplay}>
            <MaterialCommunityIcons name="wallet" size={16} color="#6b7280" />
            <Text style={styles.walletText}>{wallet?.balance || 0}</Text>
            <Text style={styles.walletLabel}>coins</Text>
          </View>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>

        {/* User Profile Section - Compact */}
        <View style={styles.userSection}>
          {/* Show business logo for business users, profile image for creators */}
          {userType === 'business' && userProfile?.logoUrl ? (
            <Avatar.Image 
              size={40} 
              source={{ uri: userProfile.logoUrl }} 
              style={styles.avatar}
            />
          ) : userProfile?.profileImage ? (
            <Avatar.Image 
              size={40} 
              source={{ uri: userProfile.profileImage }} 
              style={styles.avatar}
            />
          ) : (
            <Avatar.Text 
              size={40} 
              label={getInitials(
                userType === 'business' 
                  ? (userProfile?.businessName || userProfile?.displayName || 'Business')
                  : (userProfile?.displayName || user?.displayName || 'User')
              )} 
              style={styles.avatarText}
            />
          )}
          
          <View style={styles.userInfo}>
            <View style={styles.userNameRow}>
              <Text style={styles.userName}>
                {userType === 'business' 
                  ? (userProfile?.businessName || userProfile?.displayName || 'Business User')
                  : (userProfile?.displayName || user?.displayName || 'Creator')
                }
              </Text>
              {userProfile?.isVerified && (
                <Text style={styles.trustedBadge}>Trusted</Text>
              )}
            </View>
            <Text style={styles.userType}>Dashboard</Text>
          </View>

          <TouchableOpacity 
            style={styles.completeButton}
            onPress={() => navigation.navigate('Transactions')}
          >
            <Text style={styles.completeButtonText}>Transactions</Text>
          </TouchableOpacity>
        </View>

        {/* AI Search Box - Web inspired */}
        <TouchableOpacity style={styles.searchBox} onPress={handleSearchPress}>
          <View style={styles.searchContent}>
            <MaterialCommunityIcons name="magnify" size={20} color="#6b7280" />
            <Text style={styles.searchText}>Search creators with AI...</Text>
          </View>
          <MaterialCommunityIcons name="star" size={18} color="#dc2626" />
        </TouchableOpacity>

        {/* Wallet Actions - Clean buttons */}
        <View style={styles.walletActions}>
          <TouchableOpacity style={styles.actionButton} onPress={handleAddCoins}>
            <MaterialCommunityIcons name="currency-inr" size={18} color="#ffffff" />
            <Text style={styles.actionButtonText}>Add Coins</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionButton, styles.secondaryButton]} onPress={handleWithdraw}>
            <MaterialCommunityIcons name="bank-transfer-out" size={18} color="#6b7280" />
            <Text style={styles.secondaryButtonText}>Withdraw</Text>
          </TouchableOpacity>
        </View>

        {/* Dashboard Stats - Clean grid */}
        <View style={styles.statsSection}>
          <Text style={styles.sectionTitle}>Dashboard</Text>
          <View style={styles.statsGrid}>
            <TouchableOpacity 
              style={styles.statCard}
              onPress={() => navigation.navigate('UnlockedRFPs')}
            >
              <MaterialCommunityIcons name="file-document-outline" size={24} color="#dc2626" />
              <Text style={styles.statNumber}>{stats.unlockedRfps}</Text>
              <Text style={styles.statLabel}>Unlocked RFPs</Text>
            </TouchableOpacity>

            {/* Hide these tiles for business users */}
            {userType !== 'business' && (
              <>
                <TouchableOpacity 
                  style={styles.statCard}
                  onPress={() => navigation.navigate('SubmittedProposals')}
                >
                  <MaterialCommunityIcons name="email-outline" size={24} color="#059669" />
                  <Text style={styles.statNumber}>{stats.proposals}</Text>
                  <Text style={styles.statLabel}>Submitted Proposals</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.statCard}
                  onPress={() => navigation.navigate('Contracts')}
                >
                  <MaterialCommunityIcons name="handshake" size={24} color="#7c3aed" />
                  <Text style={styles.statNumber}>{stats.contracts}</Text>
                  <Text style={styles.statLabel}>Collab Contracts</Text>
                </TouchableOpacity>
              </>
            )}

            <View style={styles.statCard}>
              <MaterialCommunityIcons name="chart-line" size={24} color="#ea580c" />
              <Text style={styles.statNumber}>{stats.profileScore}%</Text>
              <Text style={styles.statLabel}>Profile Score</Text>
            </View>
          </View>
        </View>

        {/* Quick Actions - User type specific */}
        <View style={styles.actionsSection}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsList}>
            {/* Check if user is business type to show business-specific actions */}
            {(() => {
              const isBusiness = userType === 'business';
              console.log('🎯 USER TYPE CHECK:', {
                userProfile,
                userType,
                isBusiness,
                userEmail: user?.email
              });
              return isBusiness;
            })() ? (
              <>
                {/* Business User Actions - Original buttons + Campaign Lists */}
                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => navigation.navigate('RFPManagement')}
                >
                  <View style={styles.actionItemLeft}>
                    <View style={[styles.actionIcon, { backgroundColor: '#fef2f2' }]}>
                      <MaterialCommunityIcons name="briefcase" size={20} color="#dc2626" />
                    </View>
                    <View>
                      <Text style={styles.actionTitle}>RFP Management</Text>
                      <Text style={styles.actionSubtitle}>Manage your RFPs</Text>
                    </View>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={20} color="#9ca3af" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => navigation.navigate('Campaigns')}
                >
                  <View style={styles.actionItemLeft}>
                    <View style={[styles.actionIcon, { backgroundColor: '#fef3c7' }]}>
                      <MaterialCommunityIcons name="magnify" size={20} color="#d97706" />
                    </View>
                    <View>
                      <Text style={styles.actionTitle}>Browse RFP</Text>
                      <Text style={styles.actionSubtitle}>Explore available RFPs</Text>
                    </View>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={20} color="#9ca3af" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => navigation.navigate('PostRFP')}
                >
                  <View style={styles.actionItemLeft}>
                    <View style={[styles.actionIcon, { backgroundColor: '#ecfdf5' }]}>
                      <MaterialCommunityIcons name="plus-circle" size={20} color="#059669" />
                    </View>
                    <View>
                      <Text style={styles.actionTitle}>Post new RFP</Text>
                      <Text style={styles.actionSubtitle}>Create a new RFP campaign</Text>
                    </View>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={20} color="#9ca3af" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => navigation.navigate('BusinessProfile')}
                >
                  <View style={styles.actionItemLeft}>
                    <View style={[styles.actionIcon, { backgroundColor: '#f3e8ff' }]}>
                      <MaterialCommunityIcons name="account-edit" size={20} color="#9333ea" />
                    </View>
                    <View>
                      <Text style={styles.actionTitle}>Edit Profile</Text>
                      <Text style={styles.actionSubtitle}>Update your business profile</Text>
                    </View>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={20} color="#9ca3af" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => navigation.navigate('Referral')}
                >
                  <View style={styles.actionItemLeft}>
                    <View style={[styles.actionIcon, { backgroundColor: '#dcfce7' }]}>
                      <MaterialCommunityIcons name="gift" size={20} color="#16a34a" />
                    </View>
                    <View>
                      <Text style={styles.actionTitle}>Invite Creator and Earn</Text>
                      <Text style={styles.actionSubtitle}>Refer creators and earn rewards</Text>
                    </View>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={20} color="#9ca3af" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => navigation.navigate('CampaignLists')}
                >
                  <View style={styles.actionItemLeft}>
                    <View style={[styles.actionIcon, { backgroundColor: '#eff6ff' }]}>
                      <MaterialCommunityIcons name="format-list-bulleted" size={20} color="#2563eb" />
                    </View>
                    <View>
                      <Text style={styles.actionTitle}>View Campaign List</Text>
                      <Text style={styles.actionSubtitle}>Organize creators for campaigns</Text>
                    </View>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={20} color="#9ca3af" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => {
                    const whatsappUrl = `whatsapp://send?phone=+917350857956`;
                    Linking.openURL(whatsappUrl).catch(err => {
                      console.error('Failed to open WhatsApp:', err);
                      Alert.alert('Error', 'Could not open WhatsApp. Please make sure WhatsApp is installed.');
                    });
                  }}
                >
                  <View style={styles.actionItemLeft}>
                    <View style={[styles.actionIcon, { backgroundColor: '#dcfce7' }]}>
                      <MaterialCommunityIcons name="whatsapp" size={20} color="#25d366" />
                    </View>
                    <View>
                      <Text style={styles.actionTitle}>Live Help 10am-6pm</Text>
                      <Text style={styles.actionSubtitle}>Get instant support on WhatsApp</Text>
                    </View>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={20} color="#9ca3af" />
                </TouchableOpacity>
              </>
            ) : (
              <>
                {/* Creator User Actions */}
                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => navigation.navigate('Campaigns')}
                >
                  <View style={styles.actionItemLeft}>
                    <View style={[styles.actionIcon, { backgroundColor: '#dcfce7' }]}>
                      <MaterialCommunityIcons name="briefcase-search" size={20} color="#16a34a" />
                    </View>
                    <View>
                      <Text style={styles.actionTitle}>Browse RFPs</Text>
                      <Text style={styles.actionSubtitle}>Find new collaboration opportunities</Text>
                    </View>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={20} color="#9ca3af" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => navigation.navigate('MyCollabLink')}
                >
                  <View style={styles.actionItemLeft}>
                    <View style={[styles.actionIcon, { backgroundColor: '#fef3c7' }]}>
                      <MaterialCommunityIcons name="link" size={20} color="#d97706" />
                    </View>
                    <View>
                      <Text style={styles.actionTitle}>My Collab Inquiry Link</Text>
                      <Text style={styles.actionSubtitle}>Share your profile link with brands</Text>
                    </View>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={20} color="#9ca3af" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => navigation.navigate('PortfolioManagement')}
                >
                  <View style={styles.actionItemLeft}>
                    <View style={[styles.actionIcon, { backgroundColor: '#f3e8ff' }]}>
                      <MaterialCommunityIcons name="briefcase" size={20} color="#7c3aed" />
                    </View>
                    <View>
                      <Text style={styles.actionTitle}>Add Collab Portfolio</Text>
                      <Text style={styles.actionSubtitle}>Showcase your brand collaborations</Text>
                    </View>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={20} color="#9ca3af" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => navigation.navigate('Profile')}
                >
                  <View style={styles.actionItemLeft}>
                    <View style={[styles.actionIcon, { backgroundColor: '#eff6ff' }]}>
                      <MaterialCommunityIcons name="account-edit" size={20} color="#2563eb" />
                    </View>
                    <View>
                      <Text style={styles.actionTitle}>Edit Profile</Text>
                      <Text style={styles.actionSubtitle}>Update your creator profile</Text>
                    </View>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={20} color="#9ca3af" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => {
                    const whatsappUrl = `whatsapp://send?phone=+917350857956`;
                    Linking.openURL(whatsappUrl).catch(err => {
                      console.error('Failed to open WhatsApp:', err);
                      Alert.alert('Error', 'Could not open WhatsApp. Please make sure WhatsApp is installed.');
                    });
                  }}
                >
                  <View style={styles.actionItemLeft}>
                    <View style={[styles.actionIcon, { backgroundColor: '#dcfce7' }]}>
                      <MaterialCommunityIcons name="whatsapp" size={20} color="#25d366" />
                    </View>
                    <View>
                      <Text style={styles.actionTitle}>Live Help 10am-6pm</Text>
                      <Text style={styles.actionSubtitle}>Get instant support on WhatsApp</Text>
                    </View>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={20} color="#9ca3af" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => navigation.navigate('CampaignLists')}
                >
                  <View style={styles.actionItemLeft}>
                    <View style={[styles.actionIcon, { backgroundColor: '#f0f9ff' }]}>
                      <MaterialCommunityIcons name="format-list-bulleted" size={20} color="#0284c7" />
                    </View>
                    <View>
                      <Text style={styles.actionTitle}>View Campaign List</Text>
                      <Text style={styles.actionSubtitle}>Manage your campaign lists</Text>
                    </View>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={20} color="#9ca3af" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => navigation.navigate('Referral')}
                >
                  <View style={styles.actionItemLeft}>
                    <View style={[styles.actionIcon, { backgroundColor: '#fef3c7' }]}>
                      <MaterialCommunityIcons name="gift" size={20} color="#d97706" />
                    </View>
                    <View>
                      <Text style={styles.actionTitle}>Invite creator & Earn</Text>
                      <Text style={styles.actionSubtitle}>Refer creators and earn 50 coins</Text>
                    </View>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={20} color="#9ca3af" />
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>

        {/* Bottom spacing for navigation */}
        <View style={styles.bottomSpacing} />
      </ScrollView>
      
      {/* Success Modal - Auto-shows for newly completed creators */}
      <SuccessModal
        visible={showSuccessModal}
        onClose={handleSuccessModalClose}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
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
  debugText: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 8,
  },
  header: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logoSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoIcon: {
    width: 32,
    height: 32,
    backgroundColor: '#dc2626',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  logoText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000000',
  },
  walletDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: '#ffffff',
  },
  walletText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 4,
  },
  walletLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginLeft: 4,
  },
  content: {
    flex: 1,
  },
  userSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
  },
  avatar: {
    marginRight: 12,
  },
  avatarText: {
    backgroundColor: '#dc2626',
    marginRight: 12,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  userType: {
    fontSize: 14,
    color: '#6b7280',
  },
  completeButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#dc2626',
    borderRadius: 6,
  },
  completeButtonText: {
    fontSize: 12,
    color: '#ffffff',
    fontWeight: '600',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginVertical: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  searchContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  searchText: {
    fontSize: 14,
    color: '#6b7280',
    marginLeft: 8,
  },
  walletActions: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 20,
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    backgroundColor: '#dc2626',
    borderRadius: 8,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
    marginLeft: 6,
  },
  secondaryButton: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
    marginLeft: 6,
  },
  statsSection: {
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    flex: 1,
    minWidth: '47%',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 4,
  },
  actionsSection: {
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  actionsList: {
    gap: 12,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  actionItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  actionIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  actionSubtitle: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  bottomSpacing: {
    height: 100,
  },
  userNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  trustedBadge: {
    fontSize: 12,
    fontWeight: '600',
    color: '#059669',
    backgroundColor: '#d1fae5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },

});

export default WebInspiredHomeScreen;