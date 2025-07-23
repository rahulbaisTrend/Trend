import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Clipboard,
  RefreshControl,
  StatusBar,
  Modal,
  Linking,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { useNavigation } from '@react-navigation/native';

interface ReferralCode {
  id: number;
  userId: string;
  code: string;
  isActive: boolean;
  createdAt: string;
}

interface Referral {
  id: number;
  referrerUserId: string;
  referredUserId: string;
  referralCode: string;
  status: string;
  rewardAmount: number;
  rewardPaidAt: string | null;
  createdAt: string;
  completedAt: string | null;
  adminNotes: string | null;
  referredUserEmail: string;
  referredUserFirstName: string;
  referredUserLastName: string;
  referredUserDisplayName: string;
}

const API_BASE_URL = 'https://trendcollab.com';

export default function ReferralScreen() {
  const { user } = useAuth();
  const navigation = useNavigation();
  const [referralCode, setReferralCode] = useState<ReferralCode | null>(null);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  useEffect(() => {
    if (user) {
      loadReferralData();
    }
  }, [user]);

  const loadReferralData = async () => {
    try {
      if (!user) return;
      const token = await user.getIdToken();
      if (!token) return;

      // Fetch referral code
      const codeResponse = await fetch(`${API_BASE_URL}/api/referral/code`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      
      if (codeResponse.ok) {
        const codeData = await codeResponse.json();
        setReferralCode(codeData);
      }

      // Fetch referrals
      const referralsResponse = await fetch(`${API_BASE_URL}/api/referral/referrals`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      
      if (referralsResponse.ok) {
        const referralsData = await referralsResponse.json();
        setReferrals(referralsData);
      }

    } catch (error) {
      console.error('Error loading referral data:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadReferralData().finally(() => setRefreshing(false));
  };

  const copyReferralCode = async () => {
    if (referralCode?.code) {
      await Clipboard.setString(referralCode.code);
      setCopiedCode(true);
      Alert.alert('Copied!', 'Referral code copied to clipboard');
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const shareReferralLink = () => {
    setShowShareModal(true);
  };

  const getReferralLink = () => {
    return `https://trendcollab.com/signup?ref=${referralCode?.code}`;
  };

  const shareViaWhatsApp = async () => {
    const referralLink = getReferralLink();
    const message = `🎉 Join TrendCollab using my referral code and start earning as a creator!\n\n${referralLink}\n\nEarn money by collaborating with top brands! 💰`;
    const whatsappUrl = `whatsapp://send?text=${encodeURIComponent(message)}`;
    
    try {
      // Try to open WhatsApp directly
      await Linking.openURL(whatsappUrl);
    } catch (error) {
      // Fallback: copy to clipboard
      await Clipboard.setString(message);
      Alert.alert(
        'Opening WhatsApp...', 
        'If WhatsApp doesn\'t open, your message has been copied to clipboard. You can paste it manually.',
        [{ text: 'OK' }]
      );
    }
    setShowShareModal(false);
  };

  const shareViaEmail = async () => {
    const referralLink = getReferralLink();
    const subject = 'Join TrendCollab - Creator Marketplace';
    const body = `Hi there!\n\nI'm inviting you to join TrendCollab, an amazing platform where creators connect with brands for collaborations.\n\nUse my referral link to sign up:\n${referralLink}\n\nYou'll get access to:\n• Brand collaboration opportunities\n• Direct creator connections\n• Secure payment system\n• Professional campaign management\n\nStart your creator journey today!\n\nBest regards`;
    
    const emailUrl = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    
    try {
      // Try to open email client directly
      await Linking.openURL(emailUrl);
    } catch (error) {
      // Fallback: copy to clipboard
      await Clipboard.setString(`Subject: ${subject}\n\n${body}`);
      Alert.alert(
        'Email client not available', 
        'Email content copied to clipboard! You can paste it in any email app.',
        [{ text: 'OK' }]
      );
    }
    setShowShareModal(false);
  };

  const shareViaInstagram = async () => {
    const referralLink = getReferralLink();
    
    try {
      // First copy the link to clipboard
      await Clipboard.setString(referralLink);
      
      // Try to open Instagram directly
      const instagramUrl = 'instagram://camera';
      await Linking.openURL(instagramUrl);
      
      Alert.alert(
        'Link copied!', 
        'Your referral link has been copied to clipboard. You can now paste it in Instagram stories, posts, or messages.',
        [{ text: 'OK' }]
      );
    } catch (error) {
      // Fallback: just copy to clipboard
      try {
        await Clipboard.setString(referralLink);
        Alert.alert(
          'Link copied!', 
          'Your referral link has been copied to clipboard. You can share it on Instagram manually.',
          [{ text: 'OK' }]
        );
      } catch (clipboardError) {
        Alert.alert('Error', 'Failed to copy link');
      }
    }
    setShowShareModal(false);
  };

  const shareViaFacebook = async () => {
    const referralLink = getReferralLink();
    
    try {
      // First copy the link to clipboard
      await Clipboard.setString(referralLink);
      
      // Try to open Facebook directly
      const facebookUrl = 'fb://';
      await Linking.openURL(facebookUrl);
      
      Alert.alert(
        'Link copied!', 
        'Your referral link has been copied to clipboard. You can now paste it in Facebook posts, stories, or messages.',
        [{ text: 'OK' }]
      );
    } catch (error) {
      // Fallback: just copy to clipboard
      try {
        await Clipboard.setString(referralLink);
        Alert.alert(
          'Link copied!', 
          'Your referral link has been copied to clipboard. You can share it on Facebook manually.',
          [{ text: 'OK' }]
        );
      } catch (clipboardError) {
        Alert.alert('Error', 'Failed to copy link');
      }
    }
    setShowShareModal(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return '#10b981';
      case 'pending':
        return '#f59e0b';
      case 'rejected':
        return '#ef4444';
      default:
        return '#6b7280';
    }
  };

  const getStatusBadge = (status: string) => {
    const color = getStatusColor(status);
    return (
      <View style={[styles.statusBadge, { backgroundColor: color + '20' }]}>
        <Text style={[styles.statusText, { color }]}>
          {status.charAt(0).toUpperCase() + status.slice(1)}
        </Text>
      </View>
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
        <View style={styles.loadingContainer}>
          <MaterialCommunityIcons name="loading" size={40} color="#dc2626" />
          <Text style={styles.loadingText}>Loading referral data...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#374151" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Invite creator & Earn</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={styles.scrollContent}
      >
        {/* Referral Code Card */}
        <View style={styles.codeCard}>
          <View style={styles.codeHeader}>
            <MaterialCommunityIcons name="gift" size={24} color="#dc2626" />
            <Text style={styles.codeTitle}>Your Referral Code</Text>
          </View>
          
          {referralCode ? (
            <View style={styles.codeSection}>
              <View style={styles.codeDisplay}>
                <Text style={styles.codeText}>{referralCode.code}</Text>
                <TouchableOpacity
                  style={styles.copyButton}
                  onPress={copyReferralCode}
                >
                  <MaterialCommunityIcons 
                    name={copiedCode ? "check" : "content-copy"} 
                    size={20} 
                    color="#ffffff" 
                  />
                </TouchableOpacity>
              </View>
              
              <TouchableOpacity
                style={styles.shareButton}
                onPress={shareReferralLink}
              >
                <MaterialCommunityIcons name="share" size={20} color="#dc2626" />
                <Text style={styles.shareButtonText}>Share Referral Link</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <Text style={styles.noCodeText}>No referral code available</Text>
          )}
        </View>

        {/* How It Works */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>How It Works</Text>
          <View style={styles.stepsList}>
            <View style={styles.stepItem}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>1</Text>
              </View>
              <Text style={styles.stepText}>Share your referral code with creators</Text>
            </View>
            <View style={styles.stepItem}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>2</Text>
              </View>
              <Text style={styles.stepText}>They sign up using your code</Text>
            </View>
            <View style={styles.stepItem}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>3</Text>
              </View>
              <Text style={styles.stepText}>Earn 50 coins when approved by admin</Text>
            </View>
          </View>
        </View>

        {/* Referrals List */}
        <View style={styles.referralsCard}>
          <Text style={styles.referralsTitle}>Your Referrals ({referrals.length})</Text>
          
          {referrals.length === 0 ? (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="account-plus" size={48} color="#9ca3af" />
              <Text style={styles.emptyStateText}>No referrals yet</Text>
              <Text style={styles.emptyStateSubtext}>Start sharing your referral code to earn coins!</Text>
            </View>
          ) : (
            <View style={styles.referralsList}>
              {referrals.map((referral) => (
                <View key={referral.id} style={styles.referralItem}>
                  <View style={styles.referralHeader}>
                    <Text style={styles.referralName}>
                      {referral.referredUserDisplayName || `${referral.referredUserFirstName} ${referral.referredUserLastName}`}
                    </Text>
                    {getStatusBadge(referral.status)}
                  </View>
                  
                  <Text style={styles.referralEmail}>{referral.referredUserEmail}</Text>
                  <Text style={styles.referralDate}>Referred on {formatDate(referral.createdAt)}</Text>
                  
                  {referral.status === 'approved' && (
                    <View style={styles.rewardSection}>
                      <MaterialCommunityIcons name="currency-inr" size={16} color="#10b981" />
                      <Text style={styles.rewardText}>+{referral.rewardAmount} coins earned</Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          )}
        </View>

        <View style={styles.bottomSpacing} />
      </ScrollView>

      {/* Share Modal */}
      <Modal
        visible={showShareModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowShareModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Share Referral Link</Text>
              <TouchableOpacity onPress={() => setShowShareModal(false)}>
                <MaterialCommunityIcons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubtitle}>
              Choose how you'd like to share your referral link:
            </Text>

            <View style={styles.shareOptions}>
              <TouchableOpacity style={styles.shareOption} onPress={shareViaWhatsApp}>
                <View style={[styles.shareIconContainer, { backgroundColor: '#25D366' }]}>
                  <MaterialCommunityIcons name="whatsapp" size={28} color="#ffffff" />
                </View>
                <View style={styles.shareOptionTextContainer}>
                  <Text style={styles.shareOptionText}>WhatsApp</Text>
                  <Text style={styles.shareOptionSubtext}>Send directly via WhatsApp</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity style={styles.shareOption} onPress={shareViaEmail}>
                <View style={[styles.shareIconContainer, { backgroundColor: '#EA4335' }]}>
                  <MaterialCommunityIcons name="email" size={28} color="#ffffff" />
                </View>
                <View style={styles.shareOptionTextContainer}>
                  <Text style={styles.shareOptionText}>Email</Text>
                  <Text style={styles.shareOptionSubtext}>Compose professional email</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity style={styles.shareOption} onPress={shareViaInstagram}>
                <View style={[styles.shareIconContainer, { backgroundColor: '#E4405F' }]}>
                  <MaterialCommunityIcons name="instagram" size={28} color="#ffffff" />
                </View>
                <View style={styles.shareOptionTextContainer}>
                  <Text style={styles.shareOptionText}>Instagram</Text>
                  <Text style={styles.shareOptionSubtext}>Copy link & open Instagram</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity style={styles.shareOption} onPress={shareViaFacebook}>
                <View style={[styles.shareIconContainer, { backgroundColor: '#1877F2' }]}>
                  <MaterialCommunityIcons name="facebook" size={28} color="#ffffff" />
                </View>
                <View style={styles.shareOptionTextContainer}>
                  <Text style={styles.shareOptionText}>Facebook</Text>
                  <Text style={styles.shareOptionSubtext}>Copy link & open Facebook</Text>
                </View>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.modalCancelButton}
              onPress={() => setShowShareModal(false)}
            >
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6b7280',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  codeCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  codeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  codeTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  codeSection: {
    gap: 12,
  },
  codeDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    padding: 12,
  },
  codeText: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    fontFamily: 'monospace',
  },
  copyButton: {
    backgroundColor: '#dc2626',
    borderRadius: 6,
    padding: 8,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fef2f2',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#dc2626',
  },
  shareButtonText: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '600',
    color: '#dc2626',
  },
  noCodeText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 16,
  },
  infoCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  stepsList: {
    gap: 12,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#dc2626',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  stepNumberText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ffffff',
  },
  stepText: {
    flex: 1,
    fontSize: 16,
    color: '#374151',
  },
  referralsCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  referralsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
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
    textAlign: 'center',
  },
  referralsList: {
    gap: 12,
  },
  referralItem: {
    padding: 16,
    backgroundColor: '#f9fafb',
    borderRadius: 8,
  },
  referralHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  referralName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  referralEmail: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  referralDate: {
    fontSize: 12,
    color: '#9ca3af',
  },
  rewardSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  rewardText: {
    marginLeft: 4,
    fontSize: 14,
    fontWeight: '600',
    color: '#10b981',
  },
  bottomSpacing: {
    height: 100,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  modalSubtitle: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 24,
    textAlign: 'center',
  },
  shareOptions: {
    gap: 16,
  },
  shareOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  shareIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  shareOptionTextContainer: {
    flex: 1,
  },
  shareOptionText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  shareOptionSubtext: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  modalCancelButton: {
    marginTop: 20,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
  },
});