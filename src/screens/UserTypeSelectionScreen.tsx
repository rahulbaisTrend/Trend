import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

const { width } = Dimensions.get('window');

export default function UserTypeSelectionScreen() {
  const navigation = useNavigation();
  const [showUserTypes, setShowUserTypes] = useState(false);
  const [activeTab, setActiveTab] = useState('creator');

  const handleSignupPress = () => {
    setShowUserTypes(true);
  };

  const handleBusinessSignup = () => {
    navigation.navigate('BusinessSignup');
  };

  const handleCreatorSignup = () => {
    navigation.navigate('CreatorSignup');
  };

  const handleBackPress = () => {
    setShowUserTypes(false);
  };

  if (!showUserTypes) {
    // Initial Signup Screen
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
        <View style={styles.header}>
          <Text style={styles.title}>TrendCollab!</Text>
          <Text style={styles.subtitle}>
            Connect creators with agencies and brands
          </Text>
        </View>

        {/* Main Signup Button */}
        <View style={styles.mainButtonContainer}>
          <TouchableOpacity style={styles.mainSignupButton} onPress={handleSignupPress}>
            <Text style={styles.mainButtonText}>Sign Up</Text>
            <MaterialCommunityIcons name="arrow-right" size={24} color="white" />
          </TouchableOpacity>
        </View>

        {/* Benefits */}
        <View style={styles.benefitsContainer}>
          <View style={styles.benefitItem}>
            <MaterialCommunityIcons name="shield-check" size={24} color="#dc2626" />
            <Text style={styles.benefitText}>Trusted by creators</Text>
          </View>
          <View style={styles.benefitItem}>
            <MaterialCommunityIcons name="office-building" size={24} color="#dc2626" />
            <Text style={styles.benefitText}>Trusted by Agencies&Brands</Text>
          </View>
          <View style={styles.benefitItem}>
            <MaterialCommunityIcons name="bullhorn" size={24} color="#dc2626" />
            <Text style={styles.benefitText}>Discover new collaboration opportunities daily</Text>
          </View>
          <View style={styles.benefitItem}>
            <MaterialCommunityIcons name="whatsapp" size={24} color="#dc2626" />
            <Text style={styles.benefitText}>Connect directly on whatsapp</Text>
          </View>
        </View>

        <TouchableOpacity 
          style={styles.loginLink}
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={styles.loginText}>
            Already have an account? <Text style={styles.loginLinkText}>Sign In</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  // User Type Selection Screen with Tabs
  return (
    <View style={styles.container}>
      {/* Back Button */}
      <View style={styles.backButtonContainer}>
        <TouchableOpacity style={styles.backButton} onPress={handleBackPress}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#dc2626" />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.header}>
        <Text style={styles.title}>Choose Account Type</Text>
        <Text style={styles.subtitle}>
          Select how you want to use TrendCollab
        </Text>
      </View>

      {/* Tab Headers */}
      <View style={styles.tabContainer}>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'creator' && styles.activeTab]}
          onPress={() => setActiveTab('creator')}
        >
          <MaterialCommunityIcons 
            name="account-star" 
            size={20} 
            color={activeTab === 'creator' ? '#dc2626' : '#6b7280'} 
          />
          <Text style={[styles.tabText, activeTab === 'creator' && styles.activeTabText]}>
            Creator
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'business' && styles.activeTab]}
          onPress={() => setActiveTab('business')}
        >
          <MaterialCommunityIcons 
            name="office-building" 
            size={20} 
            color={activeTab === 'business' ? '#dc2626' : '#6b7280'} 
          />
          <Text style={[styles.tabText, activeTab === 'business' && styles.activeTabText]}>
            Business
          </Text>
        </TouchableOpacity>
      </View>

      {/* Tab Content */}
      <ScrollView style={styles.tabContent} contentContainerStyle={styles.tabContentContainer}>
        {activeTab === 'creator' ? (
          <View style={styles.contentCard}>
            <View style={styles.contentIcon}>
              <MaterialCommunityIcons name="account-star" size={50} color="#dc2626" />
            </View>
            <Text style={styles.contentTitle}>Creator Account</Text>
            <Text style={styles.contentDescription}>
              Showcase your talent and get discovered by brands for paid collaborations
            </Text>
            
            <View style={styles.featuresContainer}>
              <View style={styles.featureItem}>
                <MaterialCommunityIcons name="check-circle" size={18} color="#10b981" />
                <Text style={styles.featureText}>Browse campaign opportunities</Text>
              </View>
              <View style={styles.featureItem}>
                <MaterialCommunityIcons name="check-circle" size={18} color="#10b981" />
                <Text style={styles.featureText}>Submit proposals to brands</Text>
              </View>
              <View style={styles.featureItem}>
                <MaterialCommunityIcons name="check-circle" size={18} color="#10b981" />
                <Text style={styles.featureText}>Earn money from collaborations</Text>
              </View>
              <View style={styles.featureItem}>
                <MaterialCommunityIcons name="check-circle" size={18} color="#10b981" />
                <Text style={styles.featureText}>Build your creator profile</Text>
              </View>
              <View style={styles.featureItem}>
                <MaterialCommunityIcons name="check-circle" size={18} color="#10b981" />
                <Text style={styles.featureText}>Connect with verified brands</Text>
              </View>
            </View>

            <TouchableOpacity style={styles.continueButton} onPress={handleCreatorSignup}>
              <Text style={styles.continueButtonText}>Continue as Creator</Text>
              <MaterialCommunityIcons name="arrow-right" size={20} color="white" />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.contentCard}>
            <View style={styles.contentIcon}>
              <MaterialCommunityIcons name="office-building" size={50} color="#dc2626" />
            </View>
            <Text style={styles.contentTitle}>Business Account</Text>
            <Text style={styles.contentDescription}>
              Find and connect with talented creators for your marketing campaigns
            </Text>
            
            <View style={styles.featuresContainer}>
              <View style={styles.featureItem}>
                <MaterialCommunityIcons name="check-circle" size={18} color="#10b981" />
                <Text style={styles.featureText}>Search verified creators</Text>
              </View>
              <View style={styles.featureItem}>
                <MaterialCommunityIcons name="check-circle" size={18} color="#10b981" />
                <Text style={styles.featureText}>Post campaign requirements</Text>
              </View>
              <View style={styles.featureItem}>
                <MaterialCommunityIcons name="check-circle" size={18} color="#10b981" />
                <Text style={styles.featureText}>Manage collaborations</Text>
              </View>
              <View style={styles.featureItem}>
                <MaterialCommunityIcons name="check-circle" size={18} color="#10b981" />
                <Text style={styles.featureText}>Review creator proposals</Text>
              </View>
              <View style={styles.featureItem}>
                <MaterialCommunityIcons name="check-circle" size={18} color="#10b981" />
                <Text style={styles.featureText}>Track campaign performance</Text>
              </View>
            </View>

            <TouchableOpacity style={styles.continueButton} onPress={handleBusinessSignup}>
              <Text style={styles.continueButtonText}>Continue as Business</Text>
              <MaterialCommunityIcons name="arrow-right" size={20} color="white" />
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  contentContainer: {
    flexGrow: 1,
    padding: 24,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 16,
  },
  // New styles for initial signup screen
  mainButtonContainer: {
    marginVertical: 40,
    paddingHorizontal: 20,
  },
  mainSignupButton: {
    backgroundColor: '#dc2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 32,
    borderRadius: 16,
    gap: 12,
    shadowColor: '#dc2626',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  mainButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  benefitsContainer: {
    gap: 16,
    marginBottom: 40,
    paddingHorizontal: 20,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fef2f2',
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#dc2626',
  },
  benefitText: {
    fontSize: 16,
    color: '#374151',
    fontWeight: '500',
    flex: 1,
  },
  // Back button styles
  backButtonContainer: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#fef2f2',
    borderRadius: 12,
    alignSelf: 'flex-start',
    minWidth: 80,
    minHeight: 44, // iOS Human Interface Guidelines minimum touch target
  },
  backText: {
    fontSize: 16,
    color: '#dc2626',
    fontWeight: '600',
  },
  // Tab styles
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#f9fafb',
    marginHorizontal: 24,
    marginBottom: 20,
    borderRadius: 12,
    padding: 4,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
  },
  activeTab: {
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6b7280',
  },
  activeTabText: {
    color: '#dc2626',
    fontWeight: '600',
  },
  tabContent: {
    flex: 1,
  },
  tabContentContainer: {
    padding: 24,
  },
  contentCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  contentIcon: {
    marginBottom: 20,
  },
  contentTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 12,
  },
  contentDescription: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
    paddingHorizontal: 16,
  },
  featuresContainer: {
    width: '100%',
    gap: 16,
    marginBottom: 40,
  },
  continueButton: {
    backgroundColor: '#dc2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    gap: 8,
    width: '100%',
    shadowColor: '#dc2626',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  continueButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  // Existing styles
  optionsContainer: {
    gap: 24,
    marginBottom: 32,
  },
  optionCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 24,
    borderWidth: 2,
    borderColor: '#f3f4f6',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  optionIcon: {
    alignItems: 'center',
    marginBottom: 16,
  },
  optionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 8,
  },
  optionDescription: {
    fontSize: 15,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
  },
  optionFeatures: {
    gap: 8,
    marginBottom: 24,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureText: {
    fontSize: 14,
    color: '#4b5563',
    flex: 1,
  },
  optionButton: {
    backgroundColor: '#dc2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 8,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  loginLink: {
    alignItems: 'center',
    marginTop: 16,
  },
  loginText: {
    fontSize: 16,
    color: '#6b7280',
  },
  loginLinkText: {
    color: '#dc2626',
    fontWeight: '600',
  },
});