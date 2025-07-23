import { API_BASE_URL } from '../config/api';
import { auth } from './firebase';
import * as WebBrowser from 'expo-web-browser';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface PaymentSessionResponse {
  success: boolean;
  orderId: string;
  paymentUrl: string;
  txnId: string;
  amount: number;
  requiresPayment: boolean;
  message?: string;
  paymentData?: {
    key: string;
    txnid: string;
    amount: string;
    productinfo: string;
    firstname: string;
    email: string;
    phone: string;
    surl: string;
    furl: string;
    udf1: string;
    udf2: string;
    udf3: string;
    udf4: string;
    udf5: string;
    hash: string;
  };
}

interface CoinPackage {
  id?: number;
  name: string;
  coins: number;
  price: number; // In paise
  offerText?: string;
}

export class PayUPaymentService {
  /**
   * Trigger wallet balance refresh across the app
   */
  static async triggerWalletRefresh() {
    try {
      console.log('💰 Triggering wallet balance refresh...');
      
      // Set flag to indicate wallet update is needed
      await AsyncStorage.setItem('wallet_update_needed', 'true');
      await AsyncStorage.setItem('wallet_update_timestamp', Date.now().toString());
      
      console.log('✅ Wallet refresh flag set');
    } catch (error) {
      console.error('❌ Error triggering wallet refresh:', error);
    }
  }

  /**
   * Check if wallet update is needed
   */
  static async checkWalletUpdateNeeded(): Promise<boolean> {
    try {
      const updateNeeded = await AsyncStorage.getItem('wallet_update_needed');
      return updateNeeded === 'true';
    } catch (error) {
      console.error('❌ Error checking wallet update:', error);
      return false;
    }
  }

  /**
   * Clear wallet update flag
   */
  static async clearWalletUpdateFlag() {
    try {
      await AsyncStorage.removeItem('wallet_update_needed');
      await AsyncStorage.removeItem('wallet_update_timestamp');
      console.log('✅ Wallet refresh flag cleared');
    } catch (error) {
      console.error('❌ Error clearing wallet refresh flag:', error);
    }
  }

  /**
   * Create a payment session with the server for PayU
   */
  static async createPaymentSession(coinPackage: CoinPackage): Promise<PaymentSessionResponse> {
    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error('User not authenticated');
      }

      const token = await user.getIdToken(true);
      
      const response = await fetch(`${API_BASE_URL}/api/wallet/purchase-payu`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          coins: coinPackage.coins,
          amount: coinPackage.price,
          cardId: coinPackage.id || 'mobile_payment',
          cardName: coinPackage.name
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create PayU payment session');
      }

      const data = await response.json();
      console.log('✅ PayU payment session created:', data);
      
      return data;
    } catch (error) {
      console.error('❌ Error creating PayU payment session:', error);
      throw error;
    }
  }

  /**
   * Generate HTML form for PayU payment submission
   */
  static generatePayUForm(paymentUrl: string, paymentData: any): string {
    const formFields = Object.entries(paymentData)
      .map(([key, value]) => `<input type="hidden" name="${key}" value="${value}">`)
      .join('\n');
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Processing Payment...</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            margin: 0;
            background: #f5f5f5;
          }
          .container {
            text-align: center;
            background: white;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
          }
          .spinner {
            border: 4px solid #f3f3f3;
            border-top: 4px solid #dc2626;
            border-radius: 50%;
            width: 50px;
            height: 50px;
            animation: spin 1s linear infinite;
            margin: 20px auto;
          }
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="spinner"></div>
          <h2>Processing Payment</h2>
          <p>Please wait while we redirect you to PayU...</p>
          <form id="payuForm" action="${paymentUrl}" method="post">
            ${formFields}
          </form>
        </div>
        <script>
          // Auto-submit form after page loads
          window.onload = function() {
            setTimeout(function() {
              document.getElementById('payuForm').submit();
            }, 1000);
          };
        </script>
      </body>
      </html>
    `;
  }

  /**
   * Open PayU payment page with form submission
   */
  static async openPaymentPage(paymentUrl: string, paymentData: any): Promise<{ success: boolean; cancelled?: boolean }> {
    try {
      console.log('🔗 Opening PayU payment with data:', { paymentUrl, paymentData });
      
      // Use the server endpoint to serve the payment form
      // The server expects the order ID (udf5) which contains the ORDER_ or DC_ prefixed ID
      const formUrl = `${API_BASE_URL}/api/public/payment/payu-form/${paymentData.udf5}`;
      
      console.log('📄 Opening PayU form URL:', formUrl);
      
      // Open in-app browser with the form URL
      const result = await WebBrowser.openBrowserAsync(formUrl, {
        presentationStyle: WebBrowser.WebBrowserPresentationStyle.FORM_SHEET,
        controlsColor: '#dc2626',
        showTitle: true,
        enableBarCollapsing: true,
        createTask: false,
        showInRecents: false,
      });
      
      console.log('📱 Browser result:', result);
      
      if (result.type === 'cancel') {
        return { success: false, cancelled: true };
      }
      
      return { success: true };
    } catch (error) {
      console.error('❌ Error opening PayU payment page:', error);
      throw error;
    }
  }

  /**
   * Verify payment status with server
   */
  static async verifyPayment(txnId: string): Promise<{ success: boolean; message: string }> {
    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error('User not authenticated');
      }

      const token = await user.getIdToken(true);
      
      const response = await fetch(`${API_BASE_URL}/api/payment/verify-payu/${txnId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to verify payment');
      }

      const data = await response.json();
      console.log('✅ Payment verification result:', data);
      
      return data;
    } catch (error) {
      console.error('❌ Error verifying payment:', error);
      throw error;
    }
  }

  /**
   * Process complete payment flow
   */
  static async processPayment(coinPackage: CoinPackage): Promise<{ success: boolean; message?: string }> {
    try {
      console.log('🚀 Starting PayU payment process for:', coinPackage.name);
      
      // Step 1: Create payment session
      const sessionResponse = await this.createPaymentSession(coinPackage);
      
      if (!sessionResponse.success) {
        throw new Error(sessionResponse.message || 'Failed to create payment session');
      }
      
      console.log('📋 Payment session response:', sessionResponse);
      
      // Check if payment is required (production mode) or development mode
      if (!sessionResponse.requiresPayment) {
        console.log('💰 Development mode - coins credited automatically');
        Alert.alert(
          'Coins Added!',
          sessionResponse.message || 'Coins have been added to your account.',
          [{ text: 'OK' }]
        );
        // Trigger wallet balance refresh after successful payment
        this.triggerWalletRefresh();
        return { success: true };
      }
      
      // Production mode - open PayU payment page
      if (!sessionResponse.paymentUrl) {
        throw new Error('Payment URL not provided by server');
      }
      
      // Step 2: Open payment page with payment data
      if (!sessionResponse.paymentData) {
        throw new Error('Payment data not provided by server');
      }
      
      const browserResult = await this.openPaymentPage(sessionResponse.paymentUrl, sessionResponse.paymentData);
      
      if (browserResult.cancelled) {
        Alert.alert('Payment Cancelled', 'You cancelled the payment process.');
        return { success: false, message: 'Payment cancelled by user' };
      }
      
      // Step 3: Show processing message
      Alert.alert(
        'Processing Payment',
        'Your payment is being processed. Coins will be credited once payment is confirmed.',
        [{ text: 'OK' }]
      );
      
      // PayU will handle the payment processing and webhook will credit coins
      // Trigger wallet balance refresh after payment completion
      this.triggerWalletRefresh();
      
      return { success: true };
    } catch (error: any) {
      console.error('❌ Payment process error:', error);
      Alert.alert('Payment Error', error.message || 'Failed to process payment');
      return { success: false, message: error.message };
    }
  }
}