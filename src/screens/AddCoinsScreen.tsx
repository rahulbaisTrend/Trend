import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  ActivityIndicator,
  Linking,
  Platform,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config/api';
import { PayUPaymentService } from '../services/payuPaymentService';
import { useFocusEffect } from '@react-navigation/native';
import PayUPaymentModal from '../components/PayUPaymentModal';

interface CoinCard {
  id: number;
  name: string;
  coins: number;
  price: number;
  offerText?: string;
  offer_text?: string;
  isActive?: boolean;
  is_active?: boolean;
  createdAt?: string;
  created_at?: string;
  updatedAt?: string;
  updated_at?: string;
}

const AddCoinsScreen: React.FC = () => {
  const { user } = useAuth();
  const [coinCards, setCoinCards] = useState<CoinCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [selectedCoinPackage, setSelectedCoinPackage] = useState<CoinCard | null>(null);


  const loadWalletBalance = async () => {
    try {
      const token = await user?.getIdToken();
      if (!token) return;

      const response = await fetch(`${API_BASE_URL}/api/wallet`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const walletData = await response.json();
        console.log('💰 Wallet balance loaded:', walletData.balance);
        setWalletBalance(walletData.balance || 0);
      }
    } catch (error) {
      console.error('Error loading wallet balance:', error);
    }
  };

  const loadCoinCards = async () => {
    try {
      console.log('🚀 Loading coin cards...');
      console.log('API Base URL:', API_BASE_URL);
      console.log('Full URL:', `${API_BASE_URL}/api/coin-cards`);

      // Load wallet balance in parallel
      await loadWalletBalance();

      // Try without authentication first since endpoint is public
      const response = await fetch(`${API_BASE_URL}/api/coin-cards`);

      console.log('📡 Response status:', response.status);
      console.log('📡 Response headers:', response.headers);
      
      if (response.ok) {
        const data = await response.json();
        console.log('🎯 Raw coin cards data:', JSON.stringify(data, null, 2));
        console.log('📊 Number of cards received:', data.length);
        
        // Check if data is an array
        if (!Array.isArray(data)) {
          console.error('❌ Response is not an array:', typeof data);
          return;
        }
        
        const activeCards = data.filter((card: CoinCard) => card.isActive || card.is_active);
        console.log('✅ Active cards after filtering:', activeCards.length);
        console.log('✅ Active cards:', JSON.stringify(activeCards, null, 2));
        
        setCoinCards(activeCards);
      } else {
        console.error('❌ Failed to load coin cards:', response.status);
        const errorText = await response.text();
        console.error('❌ Error response:', errorText);
      }
    } catch (error) {
      console.error('💥 Error loading coin cards:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadCoinCards();
  }, []);

  // Refresh wallet balance when screen comes into focus (e.g., returning from payment)
  useFocusEffect(
    React.useCallback(() => {
      console.log('🔄 AddCoinsScreen focused - refreshing wallet balance...');
      
      // Check for wallet updates from payment service
      const refreshWithWalletCheck = async () => {
        const walletUpdateNeeded = await PayUPaymentService.checkWalletUpdateNeeded();
        
        if (walletUpdateNeeded) {
          console.log('💰 Wallet update needed in AddCoinsScreen - forcing immediate refresh');
          await PayUPaymentService.clearWalletUpdateFlag();
          // Force refresh with immediate wallet update
          await Promise.all([
            loadWalletBalance(),
            loadCoinCards()
          ]);
        } else {
          // Regular refresh
          loadCoinCards();
        }
      };
      
      refreshWithWalletCheck();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadCoinCards();
  };

  const handlePurchase = async (card: CoinCard) => {
    try {
      const token = await user?.getIdToken();
      if (!token) {
        Alert.alert('Error', 'Authentication required');
        return;
      }

      // Set selected coin package and show payment modal
      setSelectedCoinPackage(card);
      setPaymentModalVisible(true);
    } catch (error) {
      console.error('Purchase error:', error);
      Alert.alert('Error', 'Failed to initiate purchase. Please try again.');
    }
  };

  const handlePaymentSuccess = async (coins: number) => {
    console.log('✅ [AddCoinsScreen] Payment successful, received coins:', coins);
    
    // Trigger wallet refresh flags for dashboard header FIRST
    console.log('🚀 [AddCoinsScreen] Triggering wallet refresh flags...');
    await PayUPaymentService.triggerWalletRefresh();
    await PayUPaymentService.setWalletRefreshFlag();
    
    // Add single delayed trigger for iOS reliability (reduced to prevent loops)
    if (Platform.OS === 'ios') {
      console.log('📱 [AddCoinsScreen] iOS detected - setting delayed refresh trigger');
      setTimeout(() => {
        PayUPaymentService.setWalletRefreshFlag();
        console.log('📱 [AddCoinsScreen] iOS delayed wallet refresh flag set');
      }, 1000);
    }
    
    // Refresh wallet balance and coin cards locally
    await Promise.all([
      loadWalletBalance(),
      loadCoinCards()
    ]);
    
    console.log('💰 [AddCoinsScreen] Wallet balance refreshed after payment completion');
    
    // Show success message
    Alert.alert(
      'Payment Successful!',
      `${coins} coins have been added to your account.`,
      [{ text: 'OK' }]
    );
  };

  const handlePaymentModalClose = async () => {
    setPaymentModalVisible(false);
    setSelectedCoinPackage(null);
    
    // Trigger wallet refresh when modal closes (in case payment completed)
    console.log('🔄 [AddCoinsScreen] Payment modal closing - triggering wallet refresh');
    await PayUPaymentService.triggerWalletRefresh();
    
    // Simplified iOS trigger to prevent refresh loops
    if (Platform.OS === 'ios') {
      setTimeout(() => {
        console.log('📱 [AddCoinsScreen] iOS modal close wallet refresh trigger');
        PayUPaymentService.setWalletRefreshFlag();
      }, 500);
    }
  };

  const formatPrice = (price: number) => {
    // Convert from paise to rupees (divide by 100)
    const rupees = price / 100;
    return `₹${rupees.toLocaleString('en-IN')}`;
  };

  const renderCoinCard = (card: CoinCard) => {
    return (
      <View key={card.id} style={styles.coinCard}>
        
        <View style={styles.cardHeader}>
          <View style={styles.coinIcon}>
            <MaterialCommunityIcons name="wallet" size={32} color="#dc2626" />
          </View>
          <View style={styles.cardTitleSection}>
            <Text style={styles.cardTitle}>{card.name}</Text>
            <Text style={styles.coinAmount}>{card.coins.toLocaleString()} Coins</Text>
          </View>
        </View>

        <Text style={styles.cardDescription}>{card.offerText || card.offer_text || 'Special coin package for TrendCollab collaborations'}</Text>

        <View style={styles.priceSection}>
          <View style={styles.priceRow}>
            <Text style={styles.currentPrice}>{formatPrice(card.price)}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.purchaseButton}
          onPress={() => handlePurchase(card)}
        >
          <MaterialCommunityIcons name="credit-card" size={18} color="#ffffff" />
          <Text style={styles.purchaseButtonText}>Purchase Now</Text>
        </TouchableOpacity>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#dc2626" />
        <Text style={styles.loadingText}>Loading coin packages...</Text>
      </View>
    );
  }

  return (
    <>
      <ScrollView
        style={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.header}>
          <MaterialCommunityIcons name="wallet-plus" size={32} color="#dc2626" />
          <Text style={styles.headerTitle}>Add Coins to Your Wallet</Text>
          <Text style={styles.headerSubtitle}>
            Choose from our specially crafted coin packages to power your collaborations
          </Text>
          <View style={styles.currentBalanceContainer}>
            <Text style={styles.currentBalanceLabel}>Current Balance:</Text>
            <Text style={styles.currentBalanceAmount}>{walletBalance} coins</Text>
          </View>
        </View>

        <View style={styles.cardsContainer}>
          {coinCards.length > 0 ? (
            coinCards.map(renderCoinCard)
          ) : (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="package-variant" size={48} color="#9ca3af" />
              <Text style={styles.emptyTitle}>No Coin Packages Available</Text>
              <Text style={styles.emptySubtitle}>
                Our admin team is preparing special coin packages for you. Please check back later.
              </Text>
            </View>
          )}
        </View>

        <View style={styles.bottomSpacing} />
      </ScrollView>
      
      <PayUPaymentModal
        visible={paymentModalVisible}
        onClose={handlePaymentModalClose}
        coinPackage={selectedCoinPackage}
        onPaymentSuccess={handlePaymentSuccess}
      />
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
  },
  loadingText: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: 12,
  },
  header: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginTop: 12,
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 20,
  },
  currentBalanceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    padding: 12,
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  currentBalanceLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginRight: 8,
    fontWeight: '500',
  },
  currentBalanceAmount: {
    fontSize: 16,
    color: '#dc2626',
    fontWeight: '700',
  },
  cardsContainer: {
    padding: 16,
  },
  coinCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    position: 'relative',
  },
  popularCard: {
    borderColor: '#dc2626',
    borderWidth: 2,
  },
  popularBadge: {
    position: 'absolute',
    top: -8,
    right: 16,
    backgroundColor: '#dc2626',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  popularText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ffffff',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  coinIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fef2f2',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  cardTitleSection: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  coinAmount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#dc2626',
  },
  cardDescription: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
    marginBottom: 16,
  },
  priceSection: {
    marginBottom: 20,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  currentPrice: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  originalPrice: {
    fontSize: 16,
    color: '#9ca3af',
    textDecorationLine: 'line-through',
  },
  savingsRow: {
    marginTop: 4,
  },
  savingsText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#059669',
  },
  purchaseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#dc2626',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  popularButton: {
    backgroundColor: '#b91c1c',
  },
  disabledButton: {
    backgroundColor: '#9ca3af',
  },
  purchaseButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 20,
  },
  bottomSpacing: {
    height: 100,
  },
});

export default AddCoinsScreen;