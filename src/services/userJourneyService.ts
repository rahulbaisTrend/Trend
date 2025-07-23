import AsyncStorage from '@react-native-async-storage/async-storage';

export interface UserJourneyStep {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  weight: number; // Weight for progress calculation
  action?: string; // Navigation action
}

export interface CreatorJourney {
  profileCompletion: UserJourneyStep;
  firstRFPUnlock: UserJourneyStep;
  firstProposal: UserJourneyStep;
  firstConnection: UserJourneyStep;
  firstContract: UserJourneyStep;
  firstEarning: UserJourneyStep;
}

export interface BusinessJourney {
  profileCompletion: UserJourneyStep;
  firstRFPPost: UserJourneyStep;
  firstCreatorConnection: UserJourneyStep;
  firstProposalReceived: UserJourneyStep;
  firstContract: UserJourneyStep;
  firstCampaignComplete: UserJourneyStep;
}

const CREATOR_JOURNEY_STEPS: CreatorJourney = {
  profileCompletion: {
    id: 'profile_completion',
    title: 'Complete Your Profile',
    description: 'Add your bio, niche, and social media details',
    completed: false,
    weight: 25,
    action: 'Profile'
  },
  firstRFPUnlock: {
    id: 'first_rfp_unlock',
    title: 'Unlock Your First Campaign',
    description: 'Browse and unlock an RFP to see full details',
    completed: false,
    weight: 15,
    action: 'Browse RFP'
  },
  firstProposal: {
    id: 'first_proposal',
    title: 'Submit Your First Proposal',
    description: 'Apply to a campaign that matches your niche',
    completed: false,
    weight: 20,
    action: 'Browse RFP'
  },
  firstConnection: {
    id: 'first_connection',
    title: 'Get Your First Connection',
    description: 'Have a business connect with you directly',
    completed: false,
    weight: 15,
    action: 'Connections'
  },
  firstContract: {
    id: 'first_contract',
    title: 'Accept Your First Contract',
    description: 'Start your first collaboration',
    completed: false,
    weight: 15,
    action: 'Connections'
  },
  firstEarning: {
    id: 'first_earning',
    title: 'Complete Your First Campaign',
    description: 'Deliver content and receive payment',
    completed: false,
    weight: 10,
    action: 'Home'
  }
};

const BUSINESS_JOURNEY_STEPS: BusinessJourney = {
  profileCompletion: {
    id: 'profile_completion',
    title: 'Complete Business Profile',
    description: 'Add company details and contact information',
    completed: false,
    weight: 20,
    action: 'Profile'
  },
  firstRFPPost: {
    id: 'first_rfp_post',
    title: 'Post Your First Campaign',
    description: 'Create an RFP to find creators',
    completed: false,
    weight: 25,
    action: 'Home'
  },
  firstCreatorConnection: {
    id: 'first_creator_connection',
    title: 'Connect with a Creator',
    description: 'Find and connect with your ideal creator',
    completed: false,
    weight: 20,
    action: 'Search'
  },
  firstProposalReceived: {
    id: 'first_proposal_received',
    title: 'Receive Your First Proposal',
    description: 'Creators will start applying to your campaigns',
    completed: false,
    weight: 15,
    action: 'Home'
  },
  firstContract: {
    id: 'first_contract',
    title: 'Create Your First Contract',
    description: 'Send a contract to a creator',
    completed: false,
    weight: 15,
    action: 'Connections'
  },
  firstCampaignComplete: {
    id: 'first_campaign_complete',
    title: 'Complete Your First Campaign',
    description: 'Receive content and make final payment',
    completed: false,
    weight: 5,
    action: 'Home'
  }
};

export class UserJourneyService {
  private static STORAGE_KEY = 'user_journey_progress';

  static async getJourneySteps(userType: 'creator' | 'business'): Promise<CreatorJourney | BusinessJourney> {
    try {
      const storedProgress = await AsyncStorage.getItem(this.STORAGE_KEY);
      const progress = storedProgress ? JSON.parse(storedProgress) : {};
      
      const defaultSteps = userType === 'creator' ? CREATOR_JOURNEY_STEPS : BUSINESS_JOURNEY_STEPS;
      
      // Merge stored progress with default steps
      const mergedSteps = { ...defaultSteps };
      Object.keys(mergedSteps).forEach(key => {
        if (progress[key]) {
          mergedSteps[key] = { ...mergedSteps[key], ...progress[key] };
        }
      });
      
      return mergedSteps;
    } catch (error) {
      console.error('Error loading journey progress:', error);
      return userType === 'creator' ? CREATOR_JOURNEY_STEPS : BUSINESS_JOURNEY_STEPS;
    }
  }

  static async updateStepCompletion(stepId: string, completed: boolean): Promise<void> {
    try {
      const storedProgress = await AsyncStorage.getItem(this.STORAGE_KEY);
      const progress = storedProgress ? JSON.parse(storedProgress) : {};
      
      if (!progress[stepId]) {
        progress[stepId] = {};
      }
      progress[stepId].completed = completed;
      
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(progress));
    } catch (error) {
      console.error('Error updating journey progress:', error);
    }
  }

  static async calculateProgress(userType: 'creator' | 'business'): Promise<number> {
    const steps = await this.getJourneySteps(userType);
    const stepArray = Object.values(steps);
    
    const totalWeight = stepArray.reduce((sum, step) => sum + step.weight, 0);
    const completedWeight = stepArray
      .filter(step => step.completed)
      .reduce((sum, step) => sum + step.weight, 0);
    
    return Math.round((completedWeight / totalWeight) * 100);
  }

  static async getNextSteps(userType: 'creator' | 'business', limit: number = 3): Promise<UserJourneyStep[]> {
    const steps = await this.getJourneySteps(userType);
    const stepArray = Object.values(steps);
    
    return stepArray
      .filter(step => !step.completed)
      .slice(0, limit);
  }

  static async autoDetectProgress(userData: any): Promise<void> {
    // Auto-detect completed steps based on user data
    const { userType, profileScore, unlockedRfps, proposals, contracts } = userData;
    
    // Profile completion (80%+ profile score)
    if (profileScore >= 80) {
      await this.updateStepCompletion('profile_completion', true);
    }
    
    if (userType === 'creator') {
      // First RFP unlock
      if (unlockedRfps > 0) {
        await this.updateStepCompletion('first_rfp_unlock', true);
      }
      
      // First proposal
      if (proposals > 0) {
        await this.updateStepCompletion('first_proposal', true);
      }
      
      // First contract
      if (contracts > 0) {
        await this.updateStepCompletion('first_contract', true);
      }
    } else if (userType === 'business') {
      // Business-specific auto-detection would be added here
      // Based on RFPs posted, connections made, etc.
    }
  }
}