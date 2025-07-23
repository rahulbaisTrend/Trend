import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  RefreshControl,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config/api';

interface WithdrawalRequest {
  id: number;
  amount: number;
  status: string;
  requestedAt: string;
}

const WithdrawScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { user } = useAuth();
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawalRequests, setWithdrawalRequests] = useState<WithdrawalRequest[]>([]);
  const [walletBalance, setWalletBalance] = useState(0);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [lastRequestStatus, setLastRequestStatus] = useState<string | null>(null);

  React.useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  const loadData = async () => {
    if (!user) return;

    try {
      const token = await user.getIdToken();
      
      // Load wallet balance
      const walletResponse = await fetch(`${API_BASE_URL}/api/wallets/balance`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (walletResponse.ok) {
        const walletData = await walletResponse.json();
        setWalletBalance(walletData.balance || 0);
      }

      // Load withdrawal requests
      const withdrawalsResponse = await fetch(`${API_BASE_URL}/api/creator/payout-requests`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (withdrawalsResponse.ok) {
        const withdrawalsData = await withdrawalsResponse.json();
        console.log('Withdrawal requests loaded:', withdrawalsData);
        console.log('Number of withdrawal requests:', withdrawalsData?.length || 0);
        
        if (withdrawalsData && withdrawalsData.length > 0) {
          console.log('First withdrawal request:', withdrawalsData[0]);
          setWithdrawalRequests(withdrawalsData);
          
          // Track the most recent withdrawal request status
          const mostRecent = withdrawalsData[0]; // Already sorted by requestedAt desc
          console.log('Most recent withdrawal status:', mostRecent.status);
          setLastRequestStatus(mostRecent.status);
        } else {
          console.log('No withdrawal requests found for user');
          setWithdrawalRequests([]);
          setLastRequestStatus(null);
        }
      } else {
        console.error('Failed to load withdrawal requests:', withdrawalsResponse.status);
      }
    } catch (error) {
      console.error('Error loading withdrawal data:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleWithdraw = async () => {
    const amount = parseInt(withdrawAmount);
    
    if (!amount || amount < 300) {
      Alert.alert('Invalid Amount', 'Minimum withdrawal amount is 300 coins.');
      return;
    }
    
    if (amount > walletBalance) {
      Alert.alert('Insufficient Balance', "You don't have enough coins for this withdrawal.");
      return;
    }

    setLoading(true);
    try {
      const token = await user?.getIdToken();
      const response = await fetch(`${API_BASE_URL}/api/payout-requests`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ amount }),
      });

      if (response.ok) {
        Alert.alert(
          'Withdrawal Request Submitted',
          'Your withdrawal request has been submitted for admin approval.',
          [{ text: 'OK', onPress: () => {
            setWithdrawAmount('');
            loadData();
          }}]
        );
      } else {
        const errorData = await response.json();
        Alert.alert('Error', errorData.message || 'Failed to submit withdrawal request');
      }
    } catch (error) {
      console.error('Error submitting withdrawal:', error);
      Alert.alert('Error', 'Failed to submit withdrawal request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <MaterialCommunityIcons name="check-circle" size={24} color="#10b981" />;
      case 'rejected':
        return <MaterialCommunityIcons name="close-circle" size={24} color="#ef4444" />;
      case 'pending':
      default:
        return <MaterialCommunityIcons name="clock-outline" size={24} color="#f59e0b" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return '#10b981';
      case 'rejected':
        return '#ef4444';
      case 'pending':
      default:
        return '#f59e0b';
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch (error) {
      return 'Invalid Date';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        style={styles.scrollView}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Wallet Balance Card */}
        <View style={styles.balanceCard}>
          <View style={styles.balanceHeader}>
            <MaterialCommunityIcons name="wallet" size={24} color="#dc2626" />
            <Text style={styles.balanceTitle}>Available Balance</Text>
          </View>
          <Text style={styles.balanceAmount}>{walletBalance}</Text>
          <Text style={styles.balanceSubtext}>coins</Text>
          <View style={[styles.statusBadge, { 
            backgroundColor: walletBalance >= 300 ? '#dcfce7' : '#fef2f2' 
          }]}>
            <Text style={[styles.statusBadgeText, { 
              color: walletBalance >= 300 ? '#166534' : '#dc2626' 
            }]}>
              {walletBalance >= 300 ? 'Sufficient for withdrawal' : 'Below minimum (300 coins)'}
            </Text>
          </View>
        </View>

        {/* Recent Withdrawal Status */}
        {lastRequestStatus && (
          <View style={styles.statusCard}>
            <View style={styles.statusHeader}>
              <MaterialCommunityIcons name="clock-outline" size={20} color="#6b7280" />
              <Text style={styles.statusHeaderText}>Recent Withdrawal Status</Text>
            </View>
            <View style={styles.statusIndicator}>
              {getStatusIcon(lastRequestStatus)}
              <Text style={[styles.statusText, { color: getStatusColor(lastRequestStatus) }]}>
                {lastRequestStatus.charAt(0).toUpperCase() + lastRequestStatus.slice(1)}
              </Text>
            </View>
            {lastRequestStatus === 'pending' && (
              <Text style={styles.statusDescription}>
                Your withdrawal request is being reviewed. You'll be notified once it's processed.
              </Text>
            )}
            {lastRequestStatus === 'approved' && (
              <Text style={styles.statusDescription}>
                Your withdrawal has been approved and will be processed within 3-5 business days.
              </Text>
            )}
            {lastRequestStatus === 'rejected' && (
              <Text style={styles.statusDescription}>
                Your withdrawal request was rejected. Please contact support for more details.
              </Text>
            )}
          </View>
        )}

        {/* Withdrawal Form */}
        <View style={styles.withdrawCard}>
          <View style={styles.withdrawHeader}>
            <MaterialCommunityIcons name="bank-transfer-out" size={24} color="#dc2626" />
            <Text style={styles.withdrawTitle}>Request Withdrawal</Text>
          </View>
          
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Amount (coins)</Text>
            <TextInput
              style={styles.amountInput}
              value={withdrawAmount}
              onChangeText={setWithdrawAmount}
              placeholder="Enter amount (min. 300)"
              placeholderTextColor="#9ca3af"
              keyboardType="numeric"
              editable={!loading}
            />
            <Text style={styles.inputHint}>
              Minimum: 300 coins • Available: {walletBalance} coins
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.withdrawButton, { 
              opacity: loading || !withdrawAmount || parseInt(withdrawAmount) < 300 ? 0.5 : 1 
            }]}
            onPress={handleWithdraw}
            disabled={loading || !withdrawAmount || parseInt(withdrawAmount) < 300}
          >
            <MaterialCommunityIcons 
              name={loading ? "loading" : "send"} 
              size={20} 
              color="white" 
            />
            <Text style={styles.withdrawButtonText}>
              {loading ? 'Submitting...' : 'Submit Withdrawal Request'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Withdrawal Requests */}
        <View style={styles.requestsCard}>
          <View style={styles.requestsHeader}>
            <MaterialCommunityIcons name="format-list-bulleted" size={24} color="#dc2626" />
            <Text style={styles.requestsTitle}>Withdrawal History</Text>
          </View>

          {withdrawalRequests.length === 0 ? (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="file-document-outline" size={48} color="#9ca3af" />
              <Text style={styles.emptyStateText}>No withdrawal requests yet</Text>
              <Text style={styles.emptyStateSubtext}>Your withdrawal history will appear here</Text>
            </View>
          ) : (
            <View style={styles.requestsList}>
              {withdrawalRequests.map((request) => (
                <View key={request.id} style={styles.requestItem}>
                  <View style={styles.requestLeft}>
                    {getStatusIcon(request.status)}
                    <View style={styles.requestDetails}>
                      <Text style={styles.requestAmount}>{request.amount} coins</Text>
                      <Text style={styles.requestDate}>{formatDate(request.requestedAt)}</Text>
                    </View>
                  </View>
                  <View style={[styles.statusTag, { backgroundColor: getStatusColor(request.status) + '20' }]}>
                    <Text style={[styles.statusTagText, { color: getStatusColor(request.status) }]}>
                      {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Info Card */}
        <View style={styles.infoCard}>
          <MaterialCommunityIcons name="information" size={20} color="#3b82f6" />
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>Withdrawal Information</Text>
            <Text style={styles.infoText}>
              • Minimum withdrawal amount: 300 coins{'\n'}
              • Requests are reviewed by admin within 24-48 hours{'\n'}
              • Approved withdrawals are processed within 3-5 business days{'\n'}
              • You'll receive notifications about status updates
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  balanceCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  balanceTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    marginLeft: 8,
  },
  balanceAmount: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#dc2626',
    textAlign: 'center',
  },
  balanceSubtext: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 16,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'center',
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statusCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusHeaderText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginLeft: 8,
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  statusDescription: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
  },
  withdrawCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  withdrawHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  withdrawTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    marginLeft: 8,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  amountInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#1f2937',
    backgroundColor: '#f9fafb',
  },
  inputHint: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  withdrawButton: {
    backgroundColor: '#dc2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 8,
    gap: 8,
  },
  withdrawButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  requestsCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  requestsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  requestsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    marginLeft: 8,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
    marginTop: 12,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 4,
  },
  requestsList: {
    gap: 12,
  },
  requestItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#f9fafb',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  requestLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  requestDetails: {
    marginLeft: 12,
  },
  requestAmount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  requestDate: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  statusTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusTagText: {
    fontSize: 12,
    fontWeight: '600',
  },
  infoCard: {
    backgroundColor: '#eff6ff',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    marginBottom: 16,
  },
  infoContent: {
    marginLeft: 12,
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e40af',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 12,
    color: '#1e40af',
    lineHeight: 18,
  },
});

export default WithdrawScreen;