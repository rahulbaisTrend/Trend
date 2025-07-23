import React, { useState, useEffect } from 'react';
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
} from 'react-native';
import { WebView } from 'react-native-webview';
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

  useEffect(() => {
    if (visible && coinPackage) {
      initializePayment();
    }
  }, [visible, coinPackage]);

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
      
      setPaymentUrl(formUrl);
      setPaymentData(sessionResponse.paymentData);
      
    } catch (error: any) {
      console.error('❌ Payment initialization error:', error);
      Alert.alert('Payment Error', error.message || 'Failed to initialize payment');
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
            Linking.openURL(navState.url)
              .then(() => {
                console.log(`[PayU] ${appName} opened successfully`);
                // Don't show any alerts here - let the user complete payment in the UPI app
              })
              .catch(err => {
                console.error(`[PayU] Error opening ${appName}, using fallback:`, err);
                console.log(`[PayU] Loading fallback URL: ${fallbackURL}`);
                setPaymentUrl(fallbackURL);
              });
          }
        } else {
          // No fallback URL, try direct app opening
          console.log(`[PayU] No fallback URL, attempting to open ${appName} directly...`);
          Linking.openURL(navState.url)
            .then(() => {
              console.log(`[PayU] ${appName} opened successfully`);
              // Don't show any alerts here - let the user complete payment in the UPI app
            })
            .catch(err => {
              console.error(`[PayU] Error opening ${appName}:`, err);
              console.log(`[PayU] ${appName} not available, showing install options`);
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

  const handleModalClose = () => {
    setPaymentUrl(null);
    setPaymentData(null);
    setOrderData(null);
    setPaymentCompleted(false);
    setShowSuccess(false);
    setCountdown(3);
    setLoading(false);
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
      
      // Try to open the UPI app
      const supported = await Linking.canOpenURL(upiUrl);
      console.log(`📱 ${appName} URL supported:`, supported);
      
      await Linking.openURL(upiUrl);
      console.log(`✅ Successfully opened ${appName}`);
      
      // Show user guidance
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
    } catch (error) {
      console.error(`❌ Failed to open UPI app:`, error);
      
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
        <MaterialCommunityIcons name="coins" size={24} color="#f59e0b" />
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
          ) : loading ? (
            renderLoadingScreen()
          ) : paymentUrl ? (
            <WebView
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
              }}
              injectedJavaScript={`
                // Set payuHandleIntent session storage as per PayU documentation
                try {
                  sessionStorage.setItem('payuHandleIntent', 'true');
                  console.log('[PayU] payuHandleIntent session storage set');
                } catch (error) {
                  console.error('[PayU] Error setting payuHandleIntent:', error);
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
              onError={(error) => {
                console.error('❌ WebView error:', error);
                Alert.alert('Payment Error', 'Failed to load payment page. Please try again.');
                handleModalClose();
              }}
              onHttpError={(error) => {
                console.error('❌ WebView HTTP error:', error);
              }}
            />
          ) : (
            renderLoadingScreen()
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
});

export default PayUPaymentModal;