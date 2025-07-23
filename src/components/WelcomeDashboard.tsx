import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { Card, ProgressBar, Button, Avatar, Badge } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { UserJourneyService, UserJourneyStep } from '../services/userJourneyService';

const { width } = Dimensions.get('window');

interface WelcomeDashboardProps {
  user: {
    displayName?: string;
    profileScore: number;
    userType: 'creator' | 'business';
    unlockedRfps: number;
    proposals: number;
    contracts: number;
  };
  onNavigate: (screen: string) => void;
}

const WelcomeDashboard: React.FC<WelcomeDashboardProps> = ({ user, onNavigate }) => {
  const [journeyProgress, setJourneyProgress] = useState(0);
  const [nextSteps, setNextSteps] = useState<UserJourneyStep[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadJourneyData();
  }, [user]);

  const loadJourneyData = async () => {
    try {
      setIsLoading(true);
      
      // Auto-detect progress based on user data
      await UserJourneyService.autoDetectProgress(user);
      
      // Calculate overall progress
      const progress = await UserJourneyService.calculateProgress(user.userType);
      setJourneyProgress(progress);
      
      // Get next steps
      const steps = await UserJourneyService.getNextSteps(user.userType, 3);
      setNextSteps(steps);
    } catch (error) {
      console.error('Error loading journey data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getWelcomeMessage = () => {
    const name = user.displayName || (user.userType === 'creator' ? 'Creator' : 'Business');
    const timeOfDay = new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 18 ? 'Afternoon' : 'Evening';
    
    if (journeyProgress === 0) {
      return `Good ${timeOfDay}, ${name}! TrendCollab. Let's get you started.`;
    } else if (journeyProgress < 50) {
      return `Good ${timeOfDay}, ${name}! You're making great progress. Keep going!`;
    } else if (journeyProgress < 100) {
      return `Good ${timeOfDay}, ${name}! You're almost there. Just a few more steps!`;
    } else {
      return `Good ${timeOfDay}, ${name}! You've mastered TrendCollab. Keep collaborating!`;
    }
  };

  const getProgressColor = () => {
    if (journeyProgress < 30) return '#ef4444'; // red
    if (journeyProgress < 70) return '#f59e0b'; // yellow
    return '#10b981'; // green
  };

  const getStepIcon = (stepId: string) => {
    switch (stepId) {
      case 'profile_completion': return 'account-check';
      case 'first_rfp_unlock': return 'lock-open-variant';
      case 'first_proposal': return 'file-document-edit';
      case 'first_connection': return 'handshake';
      case 'first_contract': return 'file-sign';
      case 'first_earning': return 'currency-inr';
      case 'first_rfp_post': return 'bullhorn';
      case 'first_creator_connection': return 'account-multiple';
      case 'first_proposal_received': return 'inbox-arrow-down';
      case 'first_campaign_complete': return 'check-circle';
      default: return 'chevron-right';
    }
  };

  const handleStepAction = (step: UserJourneyStep) => {
    if (step.action) {
      onNavigate(step.action);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Icon name="loading" size={24} color="#dc2626" />
        <Text style={styles.loadingText}>Loading your journey...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Welcome Header */}
      <Card style={styles.welcomeCard}>
        <Card.Content>
          <View style={styles.welcomeHeader}>
            <Avatar.Icon
              size={50}
              icon={user.userType === 'creator' ? 'account-star' : 'office-building'}
              style={[styles.avatar, { backgroundColor: '#dc2626' }]}
            />
            <View style={styles.welcomeText}>
              <Text style={styles.welcomeTitle}>Welcome Back!</Text>
              <Text style={styles.welcomeMessage}>{getWelcomeMessage()}</Text>
            </View>
          </View>
        </Card.Content>
      </Card>

      {/* Journey Progress */}
      <Card style={styles.progressCard}>
        <Card.Content>
          <View style={styles.progressHeader}>
            <Icon name="map-marker-path" size={24} color="#dc2626" />
            <Text style={styles.progressTitle}>Your TrendCollab Journey</Text>
          </View>
          
          <View style={styles.progressContainer}>
            <View style={styles.progressInfo}>
              <Text style={styles.progressPercentage}>{journeyProgress}%</Text>
              <Text style={styles.progressLabel}>Complete</Text>
            </View>
            <View style={styles.progressBarContainer}>
              <ProgressBar
                progress={journeyProgress / 100}
                color={getProgressColor()}
                style={styles.progressBar}
              />
            </View>
          </View>

          {journeyProgress === 100 && (
            <View style={styles.completedBadge}>
              <Badge style={styles.masterBadge}>🏆 Journey Master</Badge>
              <Text style={styles.masterText}>
                Congratulations! You've completed your TrendCollab journey!
              </Text>
            </View>
          )}
        </Card.Content>
      </Card>

      {/* Next Steps */}
      {nextSteps.length > 0 && (
        <Card style={styles.stepsCard}>
          <Card.Content>
            <View style={styles.stepsHeader}>
              <Icon name="rocket-launch" size={24} color="#dc2626" />
              <Text style={styles.stepsTitle}>Next Steps</Text>
              <Badge style={styles.stepsBadge}>{nextSteps.length}</Badge>
            </View>
            
            {nextSteps.map((step, index) => (
              <TouchableOpacity
                key={step.id}
                style={styles.stepItem}
                onPress={() => handleStepAction(step)}
                activeOpacity={0.7}
              >
                <View style={styles.stepLeft}>
                  <View style={styles.stepIconContainer}>
                    <Icon name={getStepIcon(step.id)} size={20} color="#dc2626" />
                  </View>
                  <View style={styles.stepContent}>
                    <Text style={styles.stepTitle}>{step.title}</Text>
                    <Text style={styles.stepDescription}>{step.description}</Text>
                  </View>
                </View>
                <View style={styles.stepRight}>
                  <View style={styles.stepWeight}>
                    <Text style={styles.weightText}>+{step.weight}%</Text>
                  </View>
                  <Icon name="chevron-right" size={20} color="#9ca3af" />
                </View>
              </TouchableOpacity>
            ))}
          </Card.Content>
        </Card>
      )}

      {/* Quick Actions */}
      <Card style={styles.actionsCard}>
        <Card.Content>
          <Text style={styles.actionsTitle}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            {user.userType === 'creator' ? (
              <>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => onNavigate('Browse RFP')}
                >
                  <Icon name="file-search" size={24} color="#dc2626" />
                  <Text style={styles.actionText}>Browse Campaigns</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => onNavigate('Profile')}
                >
                  <Icon name="account-edit" size={24} color="#dc2626" />
                  <Text style={styles.actionText}>Edit Profile</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => onNavigate('Search')}
                >
                  <Icon name="account-search" size={24} color="#dc2626" />
                  <Text style={styles.actionText}>Find Creators</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => onNavigate('Home')}
                >
                  <Icon name="plus-circle" size={24} color="#dc2626" />
                  <Text style={styles.actionText}>Post Campaign</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </Card.Content>
      </Card>
    </ScrollView>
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
    marginTop: 10,
    fontSize: 16,
    color: '#6b7280',
  },
  
  // Welcome Card
  welcomeCard: {
    margin: 16,
    elevation: 2,
    borderRadius: 12,
  },
  welcomeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    marginRight: 16,
  },
  welcomeText: {
    flex: 1,
  },
  welcomeTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  welcomeMessage: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
  },
  
  // Progress Card
  progressCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    elevation: 2,
    borderRadius: 12,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  progressTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressInfo: {
    alignItems: 'center',
    marginRight: 16,
  },
  progressPercentage: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#dc2626',
  },
  progressLabel: {
    fontSize: 12,
    color: '#6b7280',
  },
  progressBarContainer: {
    flex: 1,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
  },
  completedBadge: {
    marginTop: 16,
    alignItems: 'center',
  },
  masterBadge: {
    backgroundColor: '#10b981',
    marginBottom: 8,
  },
  masterText: {
    fontSize: 14,
    color: '#10b981',
    textAlign: 'center',
    fontWeight: '500',
  },
  
  // Steps Card
  stepsCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    elevation: 2,
    borderRadius: 12,
  },
  stepsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  stepsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
    flex: 1,
  },
  stepsBadge: {
    backgroundColor: '#dc2626',
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  stepLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#fef2f2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  stepDescription: {
    fontSize: 12,
    color: '#6b7280',
    lineHeight: 16,
  },
  stepRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepWeight: {
    backgroundColor: '#fef2f2',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
  },
  weightText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#dc2626',
  },
  
  // Actions Card
  actionsCard: {
    marginHorizontal: 16,
    marginBottom: 32,
    elevation: 2,
    borderRadius: 12,
  },
  actionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionButton: {
    width: (width - 64) / 2,
    backgroundColor: '#fef2f2',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#dc2626',
    marginTop: 8,
    textAlign: 'center',
  },
});

export default WelcomeDashboard;