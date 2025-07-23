// API Configuration for TrendCollab Mobile App

// Production deployment URL - Mobile app always connects to production
const PRODUCTION_URL = 'https://trendcollab.com';

// Mobile app always uses production server to avoid confusion with development data
const SERVER_URLS = [PRODUCTION_URL];

// Currently active URL - always production URL
let currentActiveUrl = PRODUCTION_URL;

// Test server connectivity - Mobile app always connects to production
export const testServerConnectivity = async (): Promise<string> => {
  console.log('🔗 Mobile app connecting to production server...');
  
  try {
    console.log(`🔗 Testing ${PRODUCTION_URL}...`);
    
    // Create a timeout promise for network requests
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Request timeout after 5 seconds')), 5000);
    });
    
    // Test with a public endpoint that doesn't require authentication
    const fetchPromise = fetch(`${PRODUCTION_URL}/api/test/server`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    });
    
    const response = await Promise.race([fetchPromise, timeoutPromise]) as Response;
    
    if (response.ok) {
      const data = await response.json();
      console.log(`✅ Production server is accessible:`, data);
      currentActiveUrl = PRODUCTION_URL;
      return PRODUCTION_URL;
    } else {
      console.log(`⚠️ Production server returned HTTP ${response.status}`);
    }
  } catch (error: any) {
    console.log(`❌ Production server failed:`, error?.message || 'Unknown error');
  }
  
  console.log('📱 Mobile app will use production URL regardless');
  currentActiveUrl = PRODUCTION_URL;
  return PRODUCTION_URL;
};

// Get the current active URL
export const getActiveApiUrl = (): string => {
  return currentActiveUrl;
};

// Mobile app always uses production URL to avoid confusion with development data
export const API_BASE_URL = PRODUCTION_URL;

// Helper function to make robust API calls with retry logic optimized for React Native
export const makeApiCall = async (endpoint: string, options: RequestInit = {}): Promise<Response> => {
  const maxRetries = 2; // Reduced retries for faster response
  const retryDelay = 1500; // 1.5 second delay
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
      console.log(`🌐 Attempt ${attempt}: Making API call to: ${url}`);
      
      // Use Promise.race for timeout instead of AbortController for React Native compatibility
      const fetchPromise = fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache',
          ...options.headers,
        },
      });
      
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Request timeout')), 8000); // 8 second timeout
      });
      
      const response = await Promise.race([fetchPromise, timeoutPromise]);
      
      if (response.ok) {
        console.log(`✅ API call successful (attempt ${attempt}): ${response.status}`);
        return response;
      } else {
        console.log(`⚠️ API call failed with status ${response.status} (attempt ${attempt})`);
        if (attempt === maxRetries) {
          return response; // Return the response even if not ok, let caller handle it
        }
      }
    } catch (error: any) {
      console.log(`❌ Network error (attempt ${attempt}): ${error.message}`);
      
      if (attempt === maxRetries) {
        throw error;
      }
      
      // Exponential backoff with randomization
      const delay = retryDelay * attempt + Math.random() * 1000;
      console.log(`⏳ Waiting ${Math.round(delay)}ms before retry...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw new Error('All retry attempts failed');
};

// Helper function to create full API URLs
export const createApiUrl = (endpoint: string): string => {
  const baseUrl = getActiveApiUrl();
  return `${baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
};

// Function for POST requests - Mobile app always uses production URL
export const createPostApiUrl = (endpoint: string): string => {
  // Mobile app always uses production URL to avoid confusion with development data
  return `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
};

// Export endpoints for easy use
export const API_ENDPOINTS = {
  AUTH_USER: '/api/auth/user',
  AUTH_REGISTER: '/api/auth/register',
  CREATORS_PROFILE: '/api/creator/profile',
  BUSINESS_PROFILE: '/api/business-profile',
  BUSINESS_PROFILE_CREATE_GET: '/api/business-profile/create', // GET-based workaround for POST routing issues
  BUSINESSES_PROFILE_TEST: '/api/test/business-profile', // Testing endpoint
  SIMPLE_TEST: '/api/test/simple', // Simple test without auth
  WALLETS_BALANCE: '/api/wallets/balance',
  RFPS_UNLOCKED: '/api/rfps/unlocked',
  PROPOSALS_MY: '/api/proposals/my-proposals',
  CONTRACTS_CREATOR: '/api/contracts/creator',
  // Bio Generation Endpoints (No authentication required)
  BIO_GENERATE: '/api/generate-bio-public',
  BIO_TEST: '/api/test-bio',
};