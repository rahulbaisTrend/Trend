import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  ScrollView,
  Share,
  Linking,
  StatusBar,
  Clipboard,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';

const MyCollabLinkScreen = () => {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [profileUrl, setProfileUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [creatorSlug, setCreatorSlug] = useState('');

  useEffect(() => {
    if (user?.uid) {
      fetchCreatorProfile();
    }
  }, [user]);

  const fetchCreatorProfile = async () => {
    try {
      const token = await user?.getIdToken();
      const response = await fetch('https://trendcollab.com/api/creator/profile', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const profile = await response.json();
        const slug = profile.slug || profile.id;
        setCreatorSlug(slug);
        setProfileUrl(`https://trendcollab.com/creator/${slug}`);
      } else {
        Alert.alert('Error', 'Could not fetch your profile information');
      }
    } catch (error) {
      console.error('Error fetching creator profile:', error);
      Alert.alert('Error', 'Could not load your profile link');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = () => {
    try {
      Clipboard.setString(profileUrl);
      Alert.alert('Success', 'Profile link copied to clipboard!');
    } catch (error) {
      Alert.alert('Error', 'Could not copy link to clipboard');
    }
  };

  const handleShareLink = async () => {
    try {
      const result = await Share.share({
        message: `Check out my creator profile on TrendCollab! 🎯\n\nLooking for brand collaborations and partnerships. Let's connect!\n\n${profileUrl}`,
        url: profileUrl,
        title: 'My TrendCollab Creator Profile',
      });
      
      if (result.action === Share.sharedAction) {
        console.log('Profile link shared successfully');
      }
    } catch (error) {
      Alert.alert('Error', 'Could not share profile link');
    }
  };

  const handleWhatsAppShare = () => {
    const message = `Check out my creator profile on TrendCollab! 🎯\n\nLooking for brand collaborations and partnerships. Let's connect!\n\n${profileUrl}`;
    const whatsappUrl = `whatsapp://send?text=${encodeURIComponent(message)}`;
    
    Linking.openURL(whatsappUrl).catch(() => {
      Alert.alert('Error', 'WhatsApp is not installed on this device');
    });
  };

  const handleFacebookShare = () => {
    const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(profileUrl)}`;
    Linking.openURL(facebookUrl).catch(() => {
      Alert.alert('Error', 'Could not open Facebook');
    });
  };

  const handleEmailShare = () => {
    const subject = 'Check out my TrendCollab Creator Profile';
    const body = `Hi,\n\nI'd like to share my creator profile with you for potential brand collaborations:\n\n${profileUrl}\n\nLet's connect and discuss partnership opportunities!\n\nBest regards`;
    const emailUrl = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    
    Linking.openURL(emailUrl).catch(() => {
      Alert.alert('Error', 'Could not open email client');
    });
  };

  const handleInstagramShare = () => {
    // Instagram doesn't support direct URL sharing, so we'll copy the link and show instructions
    Clipboard.setString(profileUrl);
    Alert.alert(
      'Instagram Share',
      'Link copied to clipboard! You can now paste it in your Instagram bio, stories, or direct messages.',
      [{ text: 'OK' }]
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>My Collab Inquiry Link</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading your profile link...</Text>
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
          <MaterialCommunityIcons name="arrow-left" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Collab Inquiry Link</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        
        {/* Profile Link Card */}
        <View style={styles.linkCard}>
          <View style={styles.linkHeader}>
            <MaterialCommunityIcons name="link" size={24} color="#d97706" />
            <Text style={styles.linkTitle}>Your Public Profile Link</Text>
          </View>
          
          <View style={styles.linkContainer}>
            <Text style={styles.linkText} numberOfLines={2} ellipsizeMode="middle">
              {profileUrl}
            </Text>
          </View>
          
          <Text style={styles.linkDescription}>
            Share this link with brands and businesses to let them discover your profile and send you collaboration inquiries directly.
          </Text>
        </View>

        {/* Quick Actions */}
        <View style={styles.actionsSection}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          
          <TouchableOpacity style={styles.actionButton} onPress={handleCopyLink}>
            <View style={styles.actionButtonLeft}>
              <View style={[styles.actionIcon, { backgroundColor: '#eff6ff' }]}>
                <MaterialCommunityIcons name="content-copy" size={20} color="#2563eb" />
              </View>
              <View>
                <Text style={styles.actionButtonTitle}>Copy Link</Text>
                <Text style={styles.actionButtonSubtitle}>Copy to clipboard</Text>
              </View>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={20} color="#9ca3af" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={handleShareLink}>
            <View style={styles.actionButtonLeft}>
              <View style={[styles.actionIcon, { backgroundColor: '#dcfce7' }]}>
                <MaterialCommunityIcons name="share" size={20} color="#16a34a" />
              </View>
              <View>
                <Text style={styles.actionButtonTitle}>Share Link</Text>
                <Text style={styles.actionButtonSubtitle}>Share via system dialog</Text>
              </View>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={20} color="#9ca3af" />
          </TouchableOpacity>
        </View>

        {/* Share on Social Media */}
        <View style={styles.socialSection}>
          <Text style={styles.sectionTitle}>Share on Social Media</Text>
          
          <TouchableOpacity style={styles.actionButton} onPress={handleWhatsAppShare}>
            <View style={styles.actionButtonLeft}>
              <View style={[styles.actionIcon, { backgroundColor: '#dcfce7' }]}>
                <MaterialCommunityIcons name="whatsapp" size={20} color="#25d366" />
              </View>
              <View>
                <Text style={styles.actionButtonTitle}>WhatsApp</Text>
                <Text style={styles.actionButtonSubtitle}>Share on WhatsApp</Text>
              </View>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={20} color="#9ca3af" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={handleFacebookShare}>
            <View style={styles.actionButtonLeft}>
              <View style={[styles.actionIcon, { backgroundColor: '#eff6ff' }]}>
                <MaterialCommunityIcons name="facebook" size={20} color="#1877f2" />
              </View>
              <View>
                <Text style={styles.actionButtonTitle}>Facebook</Text>
                <Text style={styles.actionButtonSubtitle}>Share on Facebook</Text>
              </View>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={20} color="#9ca3af" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={handleEmailShare}>
            <View style={styles.actionButtonLeft}>
              <View style={[styles.actionIcon, { backgroundColor: '#fef3c7' }]}>
                <MaterialCommunityIcons name="email" size={20} color="#d97706" />
              </View>
              <View>
                <Text style={styles.actionButtonTitle}>Email</Text>
                <Text style={styles.actionButtonSubtitle}>Share via email</Text>
              </View>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={20} color="#9ca3af" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={handleInstagramShare}>
            <View style={styles.actionButtonLeft}>
              <View style={[styles.actionIcon, { backgroundColor: '#fce7f3' }]}>
                <MaterialCommunityIcons name="instagram" size={20} color="#e91e63" />
              </View>
              <View>
                <Text style={styles.actionButtonTitle}>Instagram</Text>
                <Text style={styles.actionButtonSubtitle}>Copy for Instagram bio/stories</Text>
              </View>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={20} color="#9ca3af" />
          </TouchableOpacity>
        </View>

        {/* Tips Section */}
        <View style={styles.tipsSection}>
          <Text style={styles.sectionTitle}>💡 Tips for Better Results</Text>
          
          <View style={styles.tipItem}>
            <MaterialCommunityIcons name="check-circle" size={16} color="#16a34a" />
            <Text style={styles.tipText}>Share your link in your social media bio</Text>
          </View>
          
          <View style={styles.tipItem}>
            <MaterialCommunityIcons name="check-circle" size={16} color="#16a34a" />
            <Text style={styles.tipText}>Include it in your email signature</Text>
          </View>
          
          <View style={styles.tipItem}>
            <MaterialCommunityIcons name="check-circle" size={16} color="#16a34a" />
            <Text style={styles.tipText}>Add it to your business cards</Text>
          </View>
          
          <View style={styles.tipItem}>
            <MaterialCommunityIcons name="check-circle" size={16} color="#16a34a" />
            <Text style={styles.tipText}>Share with potential brand partners</Text>
          </View>
        </View>

        {/* Bottom spacing */}
        <View style={styles.bottomSpacing} />
      </ScrollView>
    </SafeAreaView>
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
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  loadingText: {
    fontSize: 16,
    color: '#6b7280',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  linkCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  linkHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  linkTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  linkContainer: {
    backgroundColor: '#f9fafb',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  linkText: {
    fontSize: 14,
    color: '#374151',
    fontFamily: 'monospace',
  },
  linkDescription: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
  },
  actionsSection: {
    marginTop: 24,
  },
  socialSection: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  actionButtonLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  actionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  actionButtonTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
  },
  actionButtonSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
  },
  tipsSection: {
    marginTop: 24,
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  tipText: {
    fontSize: 14,
    color: '#374151',
    marginLeft: 8,
    flex: 1,
  },
  bottomSpacing: {
    height: 100,
  },
});

export default MyCollabLinkScreen;