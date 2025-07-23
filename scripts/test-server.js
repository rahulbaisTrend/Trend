/**
 * Quick Server Test for TrendCollab Mobile App
 * Run this to verify the server is accessible
 */

const testServerConnection = async () => {
  console.log('🚀 Testing TrendCollab Server Connection...\n');
  
  try {
    // Test basic server health (CORRECT URL)
    const response = await fetch('https://ff1daa64-f681-441f-96aa-c77f280640e5-00-3fu0t7jjaw80g.kirk.replit.dev/api/auth/user');
    console.log(`✅ Server Response: ${response.status} ${response.statusText}`);
    
    if (response.status === 401) {
      console.log('✅ Expected 401 - Server is working correctly!');
      console.log('📱 Your mobile app should now be able to connect');
      
      // Test response format
      const text = await response.text();
      console.log(`📋 Response: ${text.substring(0, 100)}`);
      
      return true;
    } else {
      console.log('⚠️  Unexpected response, but server is reachable');
      return true;
    }
    
  } catch (error) {
    console.error('❌ Server connection failed:', error.message);
    console.log('💡 Suggestions:');
    console.log('   - Check your internet connection');
    console.log('   - Try again in a few moments');
    console.log('   - Contact support if issue persists');
    return false;
  }
};

// Run the test
testServerConnection();