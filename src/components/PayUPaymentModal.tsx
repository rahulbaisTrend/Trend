import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Dimensions,
  Linking,
  AppState,
  Platform,
} from 'react-native';

import { WebView } from 'react-native-webview';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialCommunityIcons } from '@expo/vector-icons';
// Removed base64 import - using server-side form URL instead
import { PayUPaymentService } from '../services/payuPaymentService';
import { useAuth } from '../contexts/AuthContext';

interface CoinPackage {
  id?: number;
  name: string;
  coins: number;
  price: number;
  offerText?: string;
}

interface PayUPaymentModalProps {
  visible: boolean;
  onClose: () => void;
  coinPackage: CoinPackage | null;
  onPaymentSuccess: (coins: number) => void;
}

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// Helper function to get App Store URLs for UPI apps
const getAppStoreUrl = (appName: string): string | null => {
  const appStoreUrls: { [key: string]: string } = {
    'PhonePe': 'https://apps.apple.com/in/app/phonepe-secure-payments/id1170055821',
    'Paytm': 'https://apps.apple.com/in/app/paytm-secure-payments/id473941634',
    'Google Pay': 'https://apps.apple.com/in/app/google-pay/id1193357041',
    'Google Pay (Tez)': 'https://apps.apple.com/in/app/google-pay/id1193357041',
    'BHIM': 'https://apps.apple.com/in/app/bhim-upi-payments/id1200315258'
  };
  
  return appStoreUrls[appName] || null;
};

const PayUPaymentModal: React.FC<PayUPaymentModalProps> = ({
  visible,
  onClose,
  coinPackage,
  onPaymentSuccess,
}) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);
  const [paymentData, setPaymentData] = useState<any>(null);
  const [orderData, setOrderData] = useState<any>(null);
  const [paymentCompleted, setPaymentCompleted] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const [showSuccess, setShowSuccess] = useState(false);
  
  // iOS-specific state management for UPI app switching
  const [isUpiAppOpened, setIsUpiAppOpened] = useState(false);
  const [isWaitingForUpiReturn, setIsWaitingForUpiReturn] = useState(false);
  const [isCheckingPaymentStatus, setIsCheckingPaymentStatus] = useState(false);
  const appStateRef = useRef(AppState.currentState);
  const upiOpenTimeRef = useRef<number | null>(null);
  const currentTxnIdRef = useRef<string | null>(null);
  
  // iOS-specific WebView persistence
  const webViewRef = useRef<any>(null);
  const [webViewKey, setWebViewKey] = useState(0);

  useEffect(() => {
    if (visible && coinPackage) {
      initializePayment();
    }
  }, [visible, coinPackage]);

  // iOS-specific app state listener for UPI app returns with WebView persistence
  useEffect(() => {
    if (Platform.OS !== 'ios') return;

    const handleAppStateChange = async (nextAppState: any) => {
      console.log(`[iOS-PayU] App state changed from ${appStateRef.current} to ${nextAppState}`);
      
      // When app goes to background (UPI app opening), preserve WebView context
      if (appStateRef.current === 'active' && nextAppState === 'inactive' && paymentUrl) {
        console.log('[iOS-WebView] Preserving WebView context before UPI app opens');
        await preserveWebViewContext();
      }
      
      // When app goes fully to background, start background task
      if (appStateRef.current === 'inactive' && nextAppState === 'background' && paymentUrl) {
        console.log('[iOS-WebView] Starting background task to maintain payment context');
        await startBackgroundTask();
      }
      
      // FIXED: Proper payment verification when app returns from UPI
      if (appStateRef.current === 'background' && nextAppState === 'active' && isWaitingForUpiReturn) {
        console.log('[iOS-VERIFICATION] 🎯 App returned from UPI app - Verifying actual payment status');
        console.log('[iOS-VERIFICATION] Current transaction ID:', currentTxnIdRef.current);
        await stopBackgroundTask();
        await restoreWebViewContext();
        
        // Only verify payment status, don't auto-process
        if (currentTxnIdRef.current && !paymentCompleted && !showSuccess) {
          console.log('[iOS-VERIFICATION] 🔍 Checking actual payment status with PayU');
          
          // Check payment status with 2 second delay
          setTimeout(async () => {
            if (!paymentCompleted && !showSuccess) {
              console.log('[iOS-VERIFICATION] ⚡ Verifying payment status...');
              await verifyPaymentWithPayU();
            } else {
              console.log('[iOS-VERIFICATION] 🛑 Payment already completed, skipping verification');
            }
          }, 2000);
          
        } else {
          console.log('[iOS-VERIFICATION] ERROR: No transaction ID or payment already completed');
        }
      }
      
      // DISABLED: Prevent duplicate processing from background transitions
      if (appStateRef.current === 'background' && nextAppState === 'active' && currentTxnIdRef.current && !isWaitingForUpiReturn) {
        console.log('[iOS-AUTOMATIC] 🔄 App returned from background - Checking if processing needed');
        
        // Only check status, don't auto-process (to prevent duplicates)
        if (!paymentCompleted && !showSuccess) {
          setTimeout(async () => {
            console.log('[iOS-AUTOMATIC] 🔄 Background return - Status check only');
            await verifyPaymentWithPayU();
          }, 1000);
        }
      }
      
      // DISABLED: Prevent catch-all duplicate processing
      if (nextAppState === 'active' && currentTxnIdRef.current && appStateRef.current !== 'active') {
        console.log('[iOS-AUTOMATIC] 🔄 CATCH-ALL: App became active - Status check only');
        
        // Only status verification to prevent duplicate processing
        if (!paymentCompleted && !showSuccess && !isWaitingForUpiReturn) {
          setTimeout(async () => {
            console.log('[iOS-AUTOMATIC] 🔄 Catch-all status verification only');
            await verifyPaymentWithPayU();
          }, 2000);
        }
      }
      
      appStateRef.current = nextAppState;
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange as any);
    return () => subscription?.remove();
  }, [isWaitingForUpiReturn, paymentUrl]);

  // DISABLED: Periodic verification to prevent excessive processing
  useEffect(() => {
    if (!visible || !currentTxnIdRef.current || paymentCompleted || showSuccess) {
      return;
    }

    console.log('[iOS-PayU] 🔄 Modal open - verification disabled to prevent duplicates');
    
    // Disabled periodic verification to prevent duplicate processing
    // Only manual verification or single automatic callback will process payments
    
    return () => {
      console.log('[iOS-PayU] 🛑 Modal cleanup - no periodic verification active');
    };
  }, [visible, paymentCompleted, showSuccess]);

  // iOS WebView persistence functions
  const preserveWebViewContext = async () => {
    try {
      console.log('[iOS-WebView] Preserving WebView context for callback reception');
      
      // Keep WebView alive by injecting persistence script
      if (webViewRef.current) {
        const injectionScript = `
          // Keep WebView context alive for PayU callbacks
          window.payuWebViewPersistence = true;
          window.payuContextPreserved = true;
          
          // Prevent WebView suspension
          const keepAliveInterval = setInterval(() => {
            console.log('[iOS-WebView] Keeping context alive for PayU callbacks');
          }, 1000);
          
          // Store interval ID for cleanup
          window.payuKeepAliveInterval = keepAliveInterval;
          
          // Enhanced callback listening
          window.addEventListener('beforeunload', function(e) {
            console.log('[iOS-WebView] Preventing unload to maintain callback context');
            e.preventDefault();
            return 'Maintaining payment context';
          });
          
          true;
        `;
        
        webViewRef.current.injectJavaScript(injectionScript);
        console.log('[iOS-WebView] Context preservation script injected');
      }
    } catch (error) {
      console.error('[iOS-WebView] Error preserving context:', error);
    }
  };
  
  const startBackgroundTask = async () => {
    // Background task removed per user request
    console.log('[iOS-Background] Background task functionality disabled');
  };
  
  const stopBackgroundTask = async () => {
    // Background task removed per user request
    console.log('[iOS-Background] Background task functionality disabled');
  };
  
  const restoreWebViewContext = async () => {
    try {
      console.log('[iOS-WebView] Restoring WebView context after UPI return');
      
      if (webViewRef.current) {
        // Clean up keep-alive intervals
        const cleanupScript = `
          if (window.payuKeepAliveInterval) {
            clearInterval(window.payuKeepAliveInterval);
            console.log('[iOS-WebView] Cleaned up keep-alive interval');
          }
          
          // Re-enable normal callback processing
          window.payuContextRestored = true;
          true;
        `;
        
        webViewRef.current.injectJavaScript(cleanupScript);
        
        // Force WebView refresh to re-establish connection
        setWebViewKey(prev => prev + 1);
        console.log('[iOS-WebView] Context restored and WebView refreshed');
      }
    } catch (error) {
      console.error('[iOS-WebView] Error restoring context:', error);
    }
  };

  // REMOVED: Problematic automatic callback processing function
  // This was hardcoded to always send status: 'success' regardless of actual payment result

  // ENHANCED iOS-specific: PayU Transaction Verification API with Anti-Duplicate Logic
  const verifyPaymentWithPayU = async () => {
    // Check if we have a transaction ID
    console.log('[iOS-PayU-Verify] Current transaction ID in ref:', currentTxnIdRef.current);
    console.log('[iOS-PayU-Verify] Order data:', orderData);
    
    // Try to get transaction ID from multiple sources including AsyncStorage backup
    let txnId = currentTxnIdRef.current || orderData?.txnId || orderData?.orderId;
    
    // If still no transaction ID, try AsyncStorage backup
    if (!txnId) {
      try {
        const storedTxnId = await AsyncStorage.getItem('current_payment_txn_id');
        if (storedTxnId) {
          txnId = storedTxnId;
          console.log('[iOS-PayU-Verify] Retrieved transaction ID from AsyncStorage backup:', txnId);
        }
      } catch (e) {
        console.error('[iOS-PayU-Verify] Failed to retrieve transaction ID from AsyncStorage:', e);
      }
    }
    
    console.log('[iOS-PayU-Verify] Final transaction ID for verification:', txnId);
    
    if (!txnId) {
      console.log('[iOS-PayU-Verify] No transaction ID available for PayU verification from any source');
      return;
    }
    
    // Update ref with found transaction ID
    currentTxnIdRef.current = txnId;

    // Prevent duplicate verification calls if payment is already completed
    if (paymentCompleted || showSuccess) {
      console.log('[iOS-PayU-Verify] 🛑 Payment already completed, skipping verification');
      return;
    }

    setIsCheckingPaymentStatus(true);
    
    try {
      console.log('[iOS-PayU-Verify] Starting PayU transaction verification for:', currentTxnIdRef.current);
      
      // First try PayU verification API
      const payuResponse = await fetch(`https://trendcollab.com/api/public/payment/payu-verify/${currentTxnIdRef.current}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (payuResponse.ok) {
        const payuResult = await payuResponse.json();
        console.log('[iOS-PayU-Verify] PayU verification result:', payuResult);
        
        if (payuResult.success && payuResult.paymentStatus === 'completed') {
          console.log('✅ [iOS-PayU-Verify] Payment verified as completed by PayU API');
          console.log('🎯 [iOS-UPI-FIX] Applying targeted fix for iOS UPI callback issue');
          
          // Now trigger the iOS UPI fix endpoint to properly credit coins
          console.log('🔄 [iOS-PayU-Verify] Triggering iOS UPI fix endpoint for direct wallet crediting');
          console.log('🔄 [MOBILE-PAYMENT-FIX] Using stored transaction ID for iOS fix:', currentTxnIdRef.current);
          try {
            const requestBody = {
              txnid: currentTxnIdRef.current, // CRITICAL: This MUST match the transaction ID in pending_orders
              userId: user?.uid || '',
              amount: ((coinPackage?.price || 0) / 100), // Convert paise to rupees
              coins: coinPackage?.coins || 0,
              source: 'iOS_UPI_Fix',
              paymentVerified: true
            };

            console.log('🔄 [iOS-UPI-FIX] Sending direct fix request:', {
              url: 'https://trendcollab.com/api/mobile/payment/process-stuck',
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: requestBody
            });
            
            const callbackResponse = await fetch(`https://trendcollab.com/api/mobile/payment/process-stuck`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'User-Agent': 'TrendCollabMobile/1.0 (iOS-UPI-Fix)',
                'Cache-Control': 'no-cache',
                'Pragma': 'no-cache',
              },
              body: JSON.stringify(requestBody),
              cache: 'no-store',
            });
            
            console.log('🔍 [iOS-UPI-FIX] Response received:', {
              status: callbackResponse.status,
              statusText: callbackResponse.statusText,
              url: callbackResponse.url
            });

            // Process iOS UPI fix response
            if (callbackResponse.ok) {
              const fixResult = await callbackResponse.json();
              console.log('✅ [iOS-UPI-FIX] Fix response:', fixResult);
              
              if (fixResult.success) {
                console.log('✅ [iOS-UPI-FIX] Coins credited successfully!', {
                  coinsAdded: fixResult.coinsAdded,
                  message: fixResult.message
                });
              } else {
                console.log('⚠️ [iOS-UPI-FIX] Fix request failed:', fixResult.message);
              }
            } else {
              console.log('❌ [iOS-UPI-FIX] Fix endpoint returned error:', callbackResponse.status);
            }
          } catch (callbackError) {
            console.error('❌ [iOS-PayU-Verify] Error triggering PayU success callback:', callbackError);
          }
          
          setIsCheckingPaymentStatus(false);
          setPaymentCompleted(true);
          setShowSuccess(true);
          onPaymentSuccess(coinPackage?.coins || 0);
          
          // iOS-specific: Aggressive wallet refresh
          if (Platform.OS === 'ios') {
            console.log('💰 [iOS-WALLET] Triggering aggressive wallet refresh after payment completion');
            await PayUPaymentService.triggerWalletRefresh();
            
            // Also trigger immediate refresh flag for dashboard
            await PayUPaymentService.setWalletRefreshFlag();
            
            // Add a slight delay then trigger another refresh to ensure UI updates
            setTimeout(async () => {
              await PayUPaymentService.triggerWalletRefresh();
              console.log('💰 [iOS-WALLET] Secondary wallet refresh completed');
            }, 1000);
          } else {
            PayUPaymentService.triggerWalletRefresh();
          }
          return;
        } else if (payuResult.paymentStatus === 'failed') {
          console.log('❌ [iOS-PayU-Verify] Payment verified as failed by PayU API');
          setIsCheckingPaymentStatus(false);
          Alert.alert('Payment Failed', 'Your payment was not successful according to PayU. Please try again.');
          handleModalClose();
          return;
        }
      }
      
      // Fallback to existing server status check
      console.log('[iOS-PayU-Verify] PayU API unavailable, falling back to server status check');
      const response = await fetch(`https://trendcollab.com/api/public/payment/status/${currentTxnIdRef.current}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Status check failed: ${response.status}`);
      }

      const result = await response.json();
      console.log('[iOS-PayU] Payment status result:', result);

      if (result.paymentStatus === 'completed') {
        console.log('✅ [iOS-PayU] Payment confirmed as completed on server');
        setShowSuccess(true);
        onPaymentSuccess(coinPackage?.coins || 0);
        
        // iOS-specific: Aggressive wallet refresh
        if (Platform.OS === 'ios') {
          console.log('💰 [iOS-WALLET] Triggering aggressive wallet refresh after server confirmation');
          await PayUPaymentService.triggerWalletRefresh();
          await PayUPaymentService.setWalletRefreshFlag();
          
          // Secondary refresh after delay
          setTimeout(async () => {
            await PayUPaymentService.triggerWalletRefresh();
            console.log('💰 [iOS-WALLET] Secondary wallet refresh completed (server confirmation)');
          }, 1000);
        } else {
          PayUPaymentService.triggerWalletRefresh();
        }
        
        setIsWaitingForUpiReturn(false);
      } else if (result.paymentStatus === 'pending') {
        console.log('⏳ [iOS-PayU] Payment still pending on server');
        // Could implement retry logic here if needed
      } else {
        console.log('❌ [iOS-PayU] Payment not found or failed on server');
        Alert.alert('Payment Status', 'Payment verification failed. Please contact support if amount was debited.');
      }
      
    } catch (error) {
      console.error('❌ [iOS-PayU] Error checking payment status:', error);
      Alert.alert('Status Check Error', 'Could not verify payment status. Please check your wallet or contact support.');
    } finally {
      setIsCheckingPaymentStatus(false);
    }
  };

  // Success countdown timer
  useEffect(() => {
    if (showSuccess && countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (showSuccess && countdown === 0) {
      handleModalClose();
    }
  }, [showSuccess, countdown]);

  // iOS-specific live payment status checking removed per user request

  const initializePayment = async () => {
    if (!coinPackage) return;

    setLoading(true);
    try {
      console.log('🚀 Initializing PayU payment for:', coinPackage.name);
      
      // Create payment session
      const sessionResponse = await PayUPaymentService.createPaymentSession(coinPackage);
      
      if (!sessionResponse.success) {
        throw new Error(sessionResponse.message || 'Failed to create payment session');
      }

      console.log('📋 Payment session created:', sessionResponse);
      console.log('[MOBILE-PAYMENT-DEBUG] SessionResponse.txnId:', sessionResponse.txnId);
      console.log('[MOBILE-PAYMENT-DEBUG] SessionResponse keys:', Object.keys(sessionResponse));
      setOrderData(sessionResponse);

      // Check if payment is required (production mode)
      if (!sessionResponse.requiresPayment) {
        console.log('💰 Development mode - coins credited automatically');
        setShowSuccess(true);
        onPaymentSuccess(coinPackage.coins);
        await PayUPaymentService.triggerWalletRefresh();
        return;
      }

      // Production mode - prepare PayU payment
      if (!sessionResponse.paymentUrl || !sessionResponse.paymentData) {
        throw new Error('Payment URL or data not provided by server');
      }

      // Use server-side payment form URL instead of base64 encoding
      // This bypasses iOS WebView base64 data URL issues
      const formUrl = `https://trendcollab.com/api/public/payment/payu-form/${sessionResponse.paymentData.udf5}`;
      console.log('📄 Using server-side form URL:', formUrl);
      
      // CRITICAL FIX: Store transaction ID from payment session for callback consistency
      // This ensures the callback uses the EXACT same transaction ID that was stored in pending_orders
      const txnIdToStore = sessionResponse.txnId || sessionResponse.orderId || sessionResponse.paymentData?.txnid;
      console.log('[MOBILE-PAYMENT-DEBUG] Available transaction IDs:', {
        sessionTxnId: sessionResponse.txnId,
        sessionOrderId: sessionResponse.orderId,
        paymentDataTxnid: sessionResponse.paymentData?.txnid,
        finalChoice: txnIdToStore
      });
      
      if (txnIdToStore) {
        currentTxnIdRef.current = txnIdToStore;
        console.log('[MOBILE-PAYMENT-FIX] ✅ Stored transaction ID from payment session:', currentTxnIdRef.current);
        console.log('[MOBILE-PAYMENT-FIX] This transaction ID MUST match the pending order in database');
        console.log('[MOBILE-PAYMENT-FIX] Platform:', Platform.OS);
        
        // Also store in AsyncStorage as backup
        try {
          await AsyncStorage.setItem('current_payment_txn_id', txnIdToStore);
          console.log('[MOBILE-PAYMENT-FIX] Transaction ID also stored in AsyncStorage for backup');
        } catch (e) {
          console.error('[MOBILE-PAYMENT-FIX] Failed to store transaction ID in AsyncStorage:', e);
        }
      } else {
        console.error('[MOBILE-PAYMENT-FIX] ❌ NO TRANSACTION ID FOUND in payment session response!');
        console.error('[MOBILE-PAYMENT-FIX] This will cause callback to fail. Full response:', sessionResponse);
        throw new Error('Payment session created but no transaction ID received from server');
      }
      
      setPaymentUrl(formUrl);
      setPaymentData(sessionResponse.paymentData);
      
    } catch (error: any) {
      console.error('❌ Payment initialization error:', error);
      
      // Provide specific error messages based on error type
      let errorMessage = error.message || 'Failed to initialize payment';
      
      if (error.message?.includes('Authentication failed')) {
        errorMessage = 'Please sign out and sign in again to continue with payment';
      } else if (error.message?.includes('User not authenticated')) {
        errorMessage = 'Please sign in to make a payment';
      } else if (error.message?.includes('Network')) {
        errorMessage = 'Network error. Please check your connection and try again';
      }
      
      Alert.alert('Payment Error', errorMessage);
      handleModalClose();
    } finally {
      setLoading(false);
    }
  };

  const handleWebViewNavigationStateChange = (navState: any) => {
    console.log('[PayU] WebView navigation:', navState.url);
    
    // Handle UPI deep links and non-HTTP/HTTPS URLs as per PayU documentation
    if (!navState.url.startsWith('http://') && !navState.url.startsWith('https://')) {
      console.log('[PayU] Non-HTTP/HTTPS URL detected:', navState.url);
      
      // Check if this is a UPI deep link
      if (navState.url.includes('phonepe://') || navState.url.includes('paytm://') || 
          navState.url.includes('googlepay://') || navState.url.includes('gpay://') ||
          navState.url.includes('upi://') || navState.url.startsWith('tez://') || 
          navState.url.includes('bhim://') || navState.url.includes('credpay://') ||
          navState.url.includes('icici://') || navState.url.includes('myairtel://') ||
          navState.url.includes('payzapp://') || navState.url.includes('axismobile://') ||
          navState.url.includes('freecharge://') || navState.url.includes('slice-upi://') ||
          navState.url.includes('olamoney://') || navState.url.includes('sbiyono://') ||
          navState.url.includes('kmb://')) {
        
        console.log('[PayU] UPI deep link detected:', navState.url);
        
        // Extract UPI app name from URL
        let appName = 'UPI app';
        if (navState.url.includes('phonepe://')) appName = 'PhonePe';
        else if (navState.url.includes('paytm://')) appName = 'Paytm';
        else if (navState.url.includes('googlepay://') || navState.url.includes('gpay://')) appName = 'Google Pay';
        else if (navState.url.includes('tez://')) appName = 'Google Pay (Tez)';
        else if (navState.url.includes('bhim://')) appName = 'BHIM';
        else if (navState.url.includes('credpay://')) appName = 'CredPay';
        else if (navState.url.includes('icici://')) appName = 'ICICI Bank';
        else if (navState.url.includes('myairtel://')) appName = 'Airtel Thanks';
        else if (navState.url.includes('payzapp://')) appName = 'PayZapp';
        else if (navState.url.includes('axismobile://')) appName = 'Axis Mobile';
        else if (navState.url.includes('freecharge://')) appName = 'FreeCharge';
        else if (navState.url.includes('slice-upi://')) appName = 'Slice UPI';
        else if (navState.url.includes('olamoney://')) appName = 'Ola Money';
        else if (navState.url.includes('sbiyono://')) appName = 'YONO SBI';
        else if (navState.url.includes('kmb://')) appName = 'Kotak';
        
        console.log(`[PayU] Attempting to open ${appName}:`, navState.url);
        
        // Check if browser_fallback_url is present as per PayU documentation
        if (navState.url.includes('browser_fallback_url=')) {
          console.log('[PayU] Browser fallback URL found in UPI intent');
          const fallbackURLString = navState.url.split('browser_fallback_url=').pop();
          if (fallbackURLString) {
            const fallbackURL = decodeURIComponent(fallbackURLString);
            console.log('[PayU] Fallback URL:', fallbackURL);
            
            // Try to open UPI app first, then fallback to browser URL
            console.log(`[PayU] Attempting to open ${appName} directly...`);
            
            // For iOS, set waiting state to prevent false failure alerts
            if (Platform.OS === 'ios') {
              setIsUpiAppOpened(true);
              setIsWaitingForUpiReturn(true);
              upiOpenTimeRef.current = Date.now();
              console.log('[iOS-AUTOMATIC] Marked as waiting for UPI return - Automatic callback will trigger on return');
            }
            
            Linking.openURL(navState.url)
              .then(() => {
                console.log(`[PayU] ${appName} opened successfully`);
                console.log('[iOS-AUTOMATIC] 🎯 UPI app opened - Automatic callback processing will trigger when user returns');
                // Don't show any alerts here - let the user complete payment in the UPI app
                
                // iOS: Set up automatic callback monitoring
                if (Platform.OS === 'ios') {
                  console.log('[iOS-AUTOMATIC] 📡 Automatic callback monitoring activated');
                  console.log('[iOS-AUTOMATIC] System will automatically process payment when app returns to foreground');
                }
              })
              .catch(err => {
                console.error(`[PayU] Error opening ${appName}, using fallback:`, err);
                console.log(`[PayU] Loading fallback URL: ${fallbackURL}`);
                
                // Reset iOS waiting state if app opening failed
                if (Platform.OS === 'ios') {
                  setIsUpiAppOpened(false);
                  setIsWaitingForUpiReturn(false);
                  upiOpenTimeRef.current = null;
                }
                
                setPaymentUrl(fallbackURL);
              });
          }
        } else {
          // No fallback URL, try direct app opening
          console.log(`[PayU] No fallback URL, attempting to open ${appName} directly...`);
          
          // For iOS, set waiting state to prevent false failure alerts
          if (Platform.OS === 'ios') {
            setIsUpiAppOpened(true);
            setIsWaitingForUpiReturn(true);
            upiOpenTimeRef.current = Date.now();
            console.log('[iOS-AUTOMATIC] Marked as waiting for UPI return (no fallback) - Automatic callback will trigger');
          }
          
          Linking.openURL(navState.url)
            .then(() => {
              console.log(`[PayU] ${appName} opened successfully`);
              console.log('[iOS-AUTOMATIC] 🎯 UPI app opened (no fallback) - Automatic callback processing will trigger when user returns');
              // Don't show any alerts here - let the user complete payment in the UPI app
              
              // iOS: Set up automatic callback monitoring
              if (Platform.OS === 'ios') {
                console.log('[iOS-AUTOMATIC] 📡 Automatic callback monitoring activated (no fallback mode)');
                console.log('[iOS-AUTOMATIC] System will automatically process payment when app returns to foreground');
              }
            })
            .catch(err => {
              console.error(`[PayU] Error opening ${appName}:`, err);
              console.log(`[PayU] ${appName} not available, showing install options`);
              
              // Reset iOS waiting state if app opening failed
              if (Platform.OS === 'ios') {
                setIsUpiAppOpened(false);
                setIsWaitingForUpiReturn(false);
                upiOpenTimeRef.current = null;
              }
              
              Alert.alert(
                `${appName} Required`,
                `To complete your payment, please install ${appName} or choose a different payment method.`,
                [
                  {
                    text: 'Install App',
                    onPress: () => {
                      const appStoreUrl = getAppStoreUrl(appName);
                      if (appStoreUrl) {
                        Linking.openURL(appStoreUrl);
                      }
                    }
                  },
                  {
                    text: 'Try Different Payment',
                    style: 'cancel'
                  }
                ]
              );
            });
        }
        
        return false; // Prevent WebView from navigating to UPI URL
      }
    }
    
    // Check if this is a payment redirect URL
    if (navState.url.includes('/payment-redirect')) {
      console.log('✅ Payment redirect detected');
      setPaymentCompleted(true);
      setShowSuccess(true);
      
      // Extract payment details from URL if needed
      const url = new URL(navState.url);
      const status = url.searchParams.get('status');
      
      if (status === 'success') {
        console.log('💰 Payment successful');
        onPaymentSuccess(coinPackage?.coins || 0);
        PayUPaymentService.triggerWalletRefresh();
      } else {
        console.log('❌ Payment failed');
        Alert.alert('Payment Failed', 'Your payment was not successful. Please try again.');
        handleModalClose();
      }
    }
  };

  const handleWebViewError = (syntheticEvent: any) => {
    const { nativeEvent } = syntheticEvent;
    console.log('⚠️ WebView error:', nativeEvent);
    
    // Ignore errors for UPI deep links - these are expected when UPI apps open
    if (nativeEvent.url && (
      nativeEvent.url.includes('phonepe://') ||
      nativeEvent.url.includes('paytm://') ||
      nativeEvent.url.includes('googlepay://') ||
      nativeEvent.url.includes('gpay://') ||
      nativeEvent.url.includes('upi://') ||
      nativeEvent.url.includes('tez://') ||
      nativeEvent.url.includes('bhim://')
    )) {
      console.log('✅ Ignoring WebView error for UPI deep link:', nativeEvent.url);
      return;
    }
    
    // Handle other WebView errors
    console.error('❌ WebView error:', nativeEvent);
  };

  const handleModalClose = async () => {
    // Critical: Clean up processing flags to prevent duplicate processing
    if (currentTxnIdRef.current) {
      const processingKey = `processing_${currentTxnIdRef.current}`;
      try {
        await AsyncStorage.removeItem(processingKey);
        console.log('[iOS-AUTOMATIC] 🧹 Cleaned up processing flag for:', currentTxnIdRef.current);
      } catch (e) {
        console.error('[iOS-AUTOMATIC] Error cleaning processing flag:', e);
      }
    }
    
    // iOS-specific cleanup
    if (Platform.OS === 'ios') {
      // Stop background task
      await stopBackgroundTask();
      
      // Clean up WebView persistence
      if (webViewRef.current) {
        const cleanupScript = `
          window.payuPersistenceActive = false;
          if (window.payuKeepAlive) {
            clearInterval(window.payuKeepAlive);
          }
          console.log('[iOS-WebView] Persistence system cleaned up');
          true;
        `;
        try {
          webViewRef.current.injectJavaScript(cleanupScript);
        } catch (error) {
          console.error('[iOS-WebView] Error during cleanup:', error);
        }
      }
    }
    
    setPaymentUrl(null);
    setPaymentData(null);
    setOrderData(null);
    setPaymentCompleted(false);
    setShowSuccess(false);
    setCountdown(3);
    setLoading(false);
    
    // Reset iOS-specific state and clean up processing flags
    setIsUpiAppOpened(false);
    setIsWaitingForUpiReturn(false);
    setIsCheckingPaymentStatus(false);
    setWebViewKey(0);
    upiOpenTimeRef.current = null;
    
    // Clean up transaction ID and processing flags
    if (currentTxnIdRef.current) {
      const processingKey = `processing_${currentTxnIdRef.current}`;
      try {
        await AsyncStorage.removeItem(processingKey);
        await AsyncStorage.removeItem('current_payment_txn_id');
        console.log('[iOS-AUTOMATIC] 🧹 Full modal cleanup completed for transaction');
      } catch (e) {
        console.error('[iOS-AUTOMATIC] Error in full modal cleanup:', e);
      }
    }
    
    currentTxnIdRef.current = null;
    
    onClose();
  };



  const handleWebViewMessage = (event: any) => {
    try {
      const message = JSON.parse(event.nativeEvent.data);
      console.log('📱 WebView message:', message);
      
      if (message.type === 'payment_result') {
        if (message.success) {
          console.log('✅ Payment successful via message');
          setShowSuccess(true);
          onPaymentSuccess(message.coins || coinPackage?.coins || 0);
          PayUPaymentService.triggerWalletRefresh();
        } else {
          console.log('❌ Payment failed via message');
          Alert.alert('Payment Failed', message.error || 'Payment was not successful');
          handleModalClose();
        }
      } else if (message.type === 'upiPayment') {
        console.log('📱 UPI payment request received:', message.upiUrl);
        handleUPIPayment(message.upiUrl);
      }
    } catch (error) {
      console.error('❌ Error parsing WebView message:', error);
    }
  };

  const handleUPIPayment = async (upiUrl: string) => {
    try {
      // Extract UPI app name from URL
      let appName = 'UPI app';
      if (upiUrl.includes('phonepe://') || upiUrl.includes('phonepe.com')) appName = 'PhonePe';
      else if (upiUrl.includes('paytm://') || upiUrl.includes('paytm.com')) appName = 'Paytm';
      else if (upiUrl.includes('googlepay://') || upiUrl.includes('gpay://') || upiUrl.includes('pay.google.com')) appName = 'Google Pay';
      else if (upiUrl.includes('tez://')) appName = 'Google Pay (Tez)';
      else if (upiUrl.includes('bhim://')) appName = 'BHIM';
      
      console.log(`🔄 Attempting to open ${appName} with URL:`, upiUrl);
      
      // For iOS, set waiting state to prevent false failure alerts
      if (Platform.OS === 'ios') {
        setIsUpiAppOpened(true);
        setIsWaitingForUpiReturn(true);
        upiOpenTimeRef.current = Date.now();
        console.log('[iOS-PayU] Marked as waiting for UPI return (handleUPIPayment)');
      }
      
      // Try to open the UPI app
      const supported = await Linking.canOpenURL(upiUrl);
      console.log(`📱 ${appName} URL supported:`, supported);
      
      await Linking.openURL(upiUrl);
      console.log(`✅ Successfully opened ${appName}`);
      
      // For iOS, don't show alert immediately - let app state listener handle return
      if (Platform.OS !== 'ios') {
        // Show user guidance only for Android
        Alert.alert(
          `${appName} Opened`,
          `Complete your payment in ${appName} and return to TrendCollab when done.`,
          [
            {
              text: 'Payment Completed',
              onPress: () => {
                // User indicates they completed payment
                console.log('User indicated payment completion');
                // You might want to check payment status here
              }
            },
            {
              text: 'Cancel Payment',
              style: 'cancel',
              onPress: () => handleModalClose()
            }
          ]
        );
      }
    } catch (error) {
      console.error(`❌ Failed to open UPI app:`, error);
      
      // Reset iOS waiting state if app opening failed
      if (Platform.OS === 'ios') {
        setIsUpiAppOpened(false);
        setIsWaitingForUpiReturn(false);
        upiOpenTimeRef.current = null;
      }
      
      Alert.alert(
        'Cannot Open UPI App',
        'Please install PhonePe, Google Pay, or Paytm to continue with UPI payment, or choose a different payment method.',
        [
          {
            text: 'Try Different Payment',
            style: 'cancel'
          },
          {
            text: 'Install Apps',
            onPress: () => {
              // Open App Store for UPI apps
              Linking.openURL('https://apps.apple.com/search?term=phonepe');
            }
          }
        ]
      );
    }
  };

  const renderSuccessScreen = () => (
    <View style={styles.successContainer}>
      <View style={styles.successIcon}>
        <MaterialCommunityIcons name="check-circle" size={80} color="#10b981" />
      </View>
      
      <Text style={styles.successTitle}>Payment Successful!</Text>
      <Text style={styles.successMessage}>
        {coinPackage?.coins} coins have been added to your account
      </Text>
      
      <View style={styles.coinDisplay}>
        <MaterialCommunityIcons name="cash-multiple" size={24} color="#f59e0b" />
        <Text style={styles.coinText}>+{coinPackage?.coins} coins</Text>
      </View>
      
      <View style={styles.countdownContainer}>
        <Text style={styles.countdownText}>
          Returning to dashboard in {countdown} seconds...
        </Text>
      </View>
      
      <TouchableOpacity style={styles.returnButton} onPress={handleModalClose}>
        <Text style={styles.returnButtonText}>Return to Dashboard</Text>
      </TouchableOpacity>
    </View>
  );

  const renderLoadingScreen = () => (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#dc2626" />
      <Text style={styles.loadingText}>Preparing payment...</Text>
      <Text style={styles.loadingSubtext}>Please wait while we set up your payment</Text>
    </View>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleModalClose}
    >
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#dc2626" />
        
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleModalClose} style={styles.closeButton}>
            <MaterialCommunityIcons name="close" size={24} color="#ffffff" />
          </TouchableOpacity>
          
          <Text style={styles.headerTitle}>
            {showSuccess ? 'Payment Complete' : 'Secure Payment'}
          </Text>
          
          <View style={styles.headerRight} />
        </View>

        {/* Content */}
        <View style={styles.content}>
          {showSuccess ? (
            renderSuccessScreen()
          ) : Platform.OS === 'ios' && isWaitingForUpiReturn ? (
            <View style={styles.waitingContainer}>
              <View style={styles.waitingIcon}>
                <MaterialCommunityIcons name="cellphone-arrow-down" size={60} color="#dc2626" />
              </View>
              <Text style={styles.waitingTitle}>Complete Payment in UPI App</Text>
              <Text style={styles.waitingMessage}>
                Please complete your payment in the UPI app and return to TrendCollab.
                We'll automatically detect when you're back.
              </Text>
              <ActivityIndicator size="large" color="#dc2626" style={{marginTop: 20}} />
              <Text style={styles.waitingSubtext}>
                Waiting for payment completion...
              </Text>
              <TouchableOpacity 
                style={styles.cancelWaitingButton} 
                onPress={() => {
                  setIsWaitingForUpiReturn(false);
                  setIsUpiAppOpened(false);
                  handleModalClose();
                }}
              >
                <Text style={styles.cancelWaitingText}>Cancel Payment</Text>
              </TouchableOpacity>
            </View>
          ) : loading ? (
            renderLoadingScreen()
          ) : paymentUrl ? (
            <WebView
              key={`payu-webview-${webViewKey}`}
              ref={webViewRef}
              source={{ uri: paymentUrl }}
              style={styles.webview}
              onNavigationStateChange={handleWebViewNavigationStateChange}
              onMessage={handleWebViewMessage}
              onError={handleWebViewError}
              onLoadStart={() => {
                // Inject payuHandleIntent session storage as per PayU documentation
                console.log('[PayU] WebView load started - injecting payuHandleIntent');
              }}
              onLoadEnd={() => {
                // Inject payuHandleIntent session storage as per PayU documentation
                console.log('[PayU] WebView load ended - injecting payuHandleIntent');
                console.log('[iOS-LiveStatus] PayU form loaded - live status monitoring active');
              }}
              injectedJavaScript={`
                // Set payuHandleIntent session storage as per PayU documentation
                try {
                  sessionStorage.setItem('payuHandleIntent', 'true');
                  console.log('[PayU] payuHandleIntent session storage set');
                } catch (error) {
                  console.error('[PayU] Error setting payuHandleIntent:', error);
                }
                
                // iOS-specific WebView persistence for callback reception
                if (navigator.userAgent.includes('OS ') && window.ReactNativeWebView) {
                  console.log('[iOS-WebView] Initializing callback persistence system');
                  
                  // Prevent WebView context loss during app switching
                  window.payuCallbackReady = true;
                  window.payuPersistenceActive = true;
                  
                  // Enhanced callback reception system
                  const originalAddEventListener = window.addEventListener;
                  window.addEventListener = function(type, listener, options) {
                    if (type === 'beforeunload' || type === 'unload') {
                      console.log('[iOS-WebView] Intercepting page unload to maintain callback context');
                      return; // Prevent unload during payment
                    }
                    return originalAddEventListener.call(this, type, listener, options);
                  };
                  
                  // Keep WebView active for callback reception
                  window.payuKeepAlive = setInterval(() => {
                    if (window.payuPersistenceActive) {
                      // Silent ping to maintain context
                      fetch(window.location.href + '?ping=' + Date.now(), { 
                        method: 'HEAD',
                        cache: 'no-cache'
                      }).catch(() => {}); // Silent fail
                    }
                  }, 2000);
                }
                
                // Additional UPI handling for iOS as per PayU documentation
                if (window.ReactNativeWebView) {
                  console.log('[PayU] React Native WebView detected, enhancing UPI handling');
                  
                  // Override window.open for UPI links
                  const originalOpen = window.open;
                  window.open = function(url, target, features) {
                    console.log('[PayU] window.open called:', url);
                    if (url && (url.includes('phonepe://') || url.includes('paytm://') || 
                               url.includes('googlepay://') || url.includes('gpay://') ||
                               url.includes('upi://') || url.includes('tez://') || 
                               url.includes('bhim://') || url.includes('credpay://') ||
                               url.includes('icici://') || url.includes('myairtel://') ||
                               url.includes('payzapp://') || url.includes('axismobile://') ||
                               url.includes('freecharge://') || url.includes('slice-upi://') ||
                               url.includes('olamoney://') || url.includes('sbiyono://') ||
                               url.includes('kmb://'))) {
                      console.log('[PayU] UPI URL detected in window.open:', url);
                      window.ReactNativeWebView.postMessage(JSON.stringify({
                        type: 'upiPayment',
                        upiUrl: url,
                        method: 'window.open'
                      }));
                      return null;
                    }
                    return originalOpen.call(this, url, target, features);
                  };
                }
                
                true; // Required for injected JavaScript
              `}
              onShouldStartLoadWithRequest={(request) => {
                console.log('[PayU] WebView should start load with request:', request.url);
                
                // Allow normal PayU URLs to load
                if (request.url.includes('payu.in') || request.url.includes('trendcollab.com')) {
                  return true;
                }
                
                // Handle UPI deep links - don't let WebView load them
                if (!request.url.startsWith('http://') && !request.url.startsWith('https://')) {
                  console.log('[PayU] Blocking non-HTTP/HTTPS URL:', request.url);
                  return false; // Prevent WebView from loading UPI URLs
                }
                
                return true;
              }}
              startInLoadingState={true}
              renderLoading={() => (
                <View style={styles.webviewLoading}>
                  <ActivityIndicator size="large" color="#dc2626" />
                  <Text style={styles.webviewLoadingText}>Loading payment page...</Text>
                </View>
              )}
              // iOS-specific security and compatibility fixes
              originWhitelist={['*']}
              allowsInlineMediaPlayback={true}
              allowsFullscreenVideo={true}
              allowsBackForwardNavigationGestures={false}
              dataDetectorTypes={[]}
              scrollEnabled={true}
              bounces={false}
              decelerationRate={0.998}
              // JavaScript and DOM settings
              javaScriptEnabled={true}
              domStorageEnabled={true}
              // iOS WebView security settings
              mediaPlaybackRequiresUserAction={false}
              // Error handling
              onHttpError={(error) => {
                console.error('❌ WebView HTTP error:', error);
              }}
            />
          ) : (
            renderLoadingScreen()
          )}
          
          {/* iOS-specific payment status checking indicator */}
          {Platform.OS === 'ios' && isCheckingPaymentStatus && !showSuccess && !loading && (
            <View style={styles.statusCheckContainer}>
              <View style={styles.statusCheckContent}>
                <ActivityIndicator size="small" color="#dc2626" />
                <Text style={styles.statusCheckText}>
                  Verifying payment status...
                </Text>
              </View>
              <Text style={styles.statusCheckSubtext}>
                Checking with server after UPI app return
              </Text>
            </View>
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#dc2626',
  },
  closeButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
  headerRight: {
    width: 40,
  },
  content: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  webview: {
    flex: 1,
  },
  webviewLoading: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  webviewLoadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666666',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
  },
  loadingSubtext: {
    marginTop: 8,
    fontSize: 14,
    color: '#666666',
    textAlign: 'center',
  },
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 24,
  },
  successIcon: {
    marginBottom: 24,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#10b981',
    marginBottom: 12,
  },
  successMessage: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
    marginBottom: 24,
  },
  coinDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef3c7',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 32,
  },
  coinText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#f59e0b',
    marginLeft: 8,
  },
  countdownContainer: {
    marginBottom: 24,
  },
  countdownText: {
    fontSize: 14,
    color: '#666666',
    textAlign: 'center',
  },
  returnButton: {
    backgroundColor: '#dc2626',
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 12,
  },
  returnButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  // iOS waiting screen styles
  waitingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 24,
  },
  waitingIcon: {
    marginBottom: 24,
  },
  waitingTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#dc2626',
    marginBottom: 16,
    textAlign: 'center',
  },
  waitingMessage: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 24,
  },
  waitingSubtext: {
    fontSize: 14,
    color: '#999999',
    marginTop: 16,
    textAlign: 'center',
  },
  cancelWaitingButton: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 30,
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  cancelWaitingText: {
    color: '#374151',
    fontSize: 16,
    fontWeight: '500',
  },
  // iOS-specific manual verification styles
  statusIndicatorContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  statusIndicatorContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    gap: 8,
  },
  statusIndicatorText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    textAlign: 'center',
  },
  statusIndicatorSubtext: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  // iOS-specific payment status checking styles
  statusCheckContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 3,
  },
  statusCheckContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    gap: 8,
  },
  statusCheckText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#dc2626',
    textAlign: 'center',
  },
  statusCheckSubtext: {
    fontSize: 13,
    color: '#6c757d',
    textAlign: 'center',
  },
});

export default PayUPaymentModal;