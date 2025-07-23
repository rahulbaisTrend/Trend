import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRoute, useNavigation } from '@react-navigation/native';
import { getAuth } from 'firebase/auth';
import { API_BASE_URL } from '../config/api';

interface RouteParams {
  rfpId: number;
  proposal: {
    id: number;
    creatorId: number;
    creatorName: string;
    proposal: string;
    quotedPrice: number;
    deliveryTime: string;
  };
}

export default function CreateContractScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { rfpId, proposal } = route.params as RouteParams;

  const [loading, setLoading] = useState(false);
  const [finalBudget, setFinalBudget] = useState(proposal.quotedPrice.toString());
  const [additionalTerms, setAdditionalTerms] = useState('');
  const [contractData, setContractData] = useState<any>(null);

  const handleCreateDraftContract = async () => {
    try {
      setLoading(true);
      
      const auth = getAuth();
      const user = auth.currentUser;
      
      if (!user) {
        Alert.alert('Error', 'Please log in to create contract');
        return;
      }

      const token = await user.getIdToken();

      const requestData = {
        rfpId: rfpId,
        creatorId: proposal.creatorId,
        proposalId: proposal.id,
        finalBudget: parseFloat(finalBudget),
        additionalTerms: additionalTerms,
        status: 'draft' // Create as draft first
      };

      console.log('Creating draft contract with data:', requestData);

      const response = await fetch(`${API_BASE_URL}/api/contracts`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      });

      if (response.ok) {
        const contract = await response.json();
        setContractData(contract);
        Alert.alert(
          'Draft Contract Created',
          'Contract draft has been created. Review the details and send to creator when ready.',
          [{ text: 'OK' }]
        );
      } else {
        const errorData = await response.json();
        Alert.alert('Error', errorData.message || 'Failed to create contract');
      }
    } catch (error) {
      console.error('Error creating draft contract:', error);
      Alert.alert('Error', 'Failed to create contract');
    } finally {
      setLoading(false);
    }
  };

  const handleSendContract = async () => {
    if (!contractData) {
      Alert.alert('Error', 'No contract to send');
      return;
    }

    try {
      setLoading(true);
      
      const auth = getAuth();
      const user = auth.currentUser;
      
      if (!user) {
        Alert.alert('Error', 'Please log in to send contract');
        return;
      }

      const token = await user.getIdToken();

      const response = await fetch(`${API_BASE_URL}/api/contracts/${contractData.id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          finalBudget: parseFloat(finalBudget),
          additionalTerms: additionalTerms,
          status: 'sent'
        }),
      });

      if (response.ok) {
        Alert.alert(
          'Contract Sent',
          'Contract has been sent to the creator. They will review and respond.',
          [
            {
              text: 'OK',
              onPress: () => navigation.goBack()
            }
          ]
        );
      } else {
        const errorData = await response.json();
        Alert.alert('Error', errorData.message || 'Failed to send contract');
      }
    } catch (error) {
      console.error('Error sending contract:', error);
      Alert.alert('Error', 'Failed to send contract');
    } finally {
      setLoading(false);
    }
  };

  const handleWithdrawContract = async () => {
    if (!contractData) return;

    Alert.alert(
      'Withdraw Contract',
      'Are you sure you want to withdraw this contract?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Withdraw',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              
              const auth = getAuth();
              const user = auth.currentUser;
              
              if (!user) {
                Alert.alert('Error', 'Please log in');
                return;
              }

              const token = await user.getIdToken();

              const response = await fetch(`${API_BASE_URL}/api/contracts/${contractData.id}`, {
                method: 'PUT',
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({ status: 'withdrawn' }),
              });

              if (response.ok) {
                Alert.alert(
                  'Contract Withdrawn',
                  'Contract has been withdrawn successfully.',
                  [
                    {
                      text: 'OK',
                      onPress: () => navigation.goBack()
                    }
                  ]
                );
              } else {
                Alert.alert('Error', 'Failed to withdraw contract');
              }
            } catch (error) {
              console.error('Error withdrawing contract:', error);
              Alert.alert('Error', 'Failed to withdraw contract');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create Contract</Text>
      </View>

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Creator Info */}
        <View style={styles.creatorCard}>
          <Text style={styles.sectionTitle}>Creator Details</Text>
          <Text style={styles.creatorName}>{proposal.creatorName}</Text>
          <Text style={styles.proposalText}>"{proposal.proposal}"</Text>
          <Text style={styles.originalBudget}>Proposed Budget: ₹{proposal.quotedPrice}</Text>
          <Text style={styles.deliveryTime}>Delivery: {proposal.deliveryTime}</Text>
        </View>

        {/* Contract Terms */}
        <View style={styles.contractCard}>
          <Text style={styles.sectionTitle}>Contract Terms</Text>
          
          <Text style={styles.label}>Final Budget (₹)</Text>
          <TextInput
            style={styles.input}
            value={finalBudget}
            onChangeText={setFinalBudget}
            placeholder="Enter final budget amount"
            keyboardType="numeric"
          />

          <Text style={styles.label}>Additional Terms</Text>
          <TextInput
            style={styles.textArea}
            value={additionalTerms}
            onChangeText={setAdditionalTerms}
            placeholder="Enter any additional terms or requirements..."
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            scrollEnabled={true}
            blurOnSubmit={false}
            returnKeyType="default"
          />

          {contractData && (
            <View style={styles.contractStatus}>
              <View style={styles.statusBadge}>
                <Text style={styles.statusText}>
                  {contractData.status === 'draft' ? 'Draft' : 'Sent'}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Budget Comparison */}
        <View style={styles.comparisonCard}>
          <Text style={styles.sectionTitle}>Budget Comparison</Text>
          <View style={styles.comparisonRow}>
            <Text style={styles.comparisonLabel}>Creator's Proposal:</Text>
            <Text style={styles.originalAmount}>₹{proposal.quotedPrice}</Text>
          </View>
          <View style={styles.comparisonRow}>
            <Text style={styles.comparisonLabel}>Your Counter-Offer:</Text>
            <Text style={styles.finalAmount}>₹{finalBudget}</Text>
          </View>
          {parseFloat(finalBudget) !== proposal.quotedPrice && (
            <View style={styles.differenceRow}>
              <Text style={styles.differenceLabel}>Difference:</Text>
              <Text style={[
                styles.differenceAmount,
                parseFloat(finalBudget) > proposal.quotedPrice ? styles.increase : styles.decrease
              ]}>
                {parseFloat(finalBudget) > proposal.quotedPrice ? '+' : ''}
                ₹{Math.abs(parseFloat(finalBudget) - proposal.quotedPrice)}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        {!contractData ? (
          <TouchableOpacity
            style={[styles.actionButton, styles.createButton]}
            onPress={handleCreateDraftContract}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Ionicons name="document-text" size={20} color="#fff" />
                <Text style={styles.actionButtonText}>Create Draft</Text>
              </>
            )}
          </TouchableOpacity>
        ) : (
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={[styles.actionButton, styles.withdrawButton]}
              onPress={handleWithdrawContract}
              disabled={loading}
            >
              <Ionicons name="trash" size={20} color="#fff" />
              <Text style={styles.actionButtonText}>Withdraw</Text>
            </TouchableOpacity>
            
            {contractData.status === 'draft' && (
              <TouchableOpacity
                style={[styles.actionButton, styles.sendButton]}
                onPress={handleSendContract}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Ionicons name="send" size={20} color="#fff" />
                    <Text style={styles.actionButtonText}>Send Contract</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    paddingTop: 50,
  },
  backButton: {
    marginRight: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  scrollContent: {
    paddingBottom: 140, // Extra space to ensure content is visible above action buttons
  },
  creatorCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  contractCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  comparisonCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  creatorName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#dc2626',
    marginBottom: 8,
  },
  proposalText: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
    marginBottom: 8,
  },
  originalBudget: {
    fontSize: 14,
    color: '#333',
    marginBottom: 4,
  },
  deliveryTime: {
    fontSize: 14,
    color: '#666',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  textArea: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fff',
    minHeight: 120,
    maxHeight: 200,
    lineHeight: 22,
  },
  contractStatus: {
    marginTop: 16,
    alignItems: 'flex-start',
  },
  statusBadge: {
    backgroundColor: '#fbbf24',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  comparisonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  comparisonLabel: {
    fontSize: 14,
    color: '#666',
  },
  originalAmount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  finalAmount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#dc2626',
  },
  differenceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  differenceLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  differenceAmount: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  increase: {
    color: '#dc2626',
  },
  decrease: {
    color: '#16a34a',
  },
  actionButtons: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    paddingBottom: 120, // Increased space for bottom navigation
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 8,
    gap: 8,
  },
  createButton: {
    backgroundColor: '#dc2626',
  },
  sendButton: {
    backgroundColor: '#16a34a',
  },
  withdrawButton: {
    backgroundColor: '#ef4444',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});