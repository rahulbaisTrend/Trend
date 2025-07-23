/**
 * Test TrendCollab API Connection
 * Run this to verify the mobile app can reach the server
 */

const API_BASE_URL = 'https://ff1daa64-f681-441f-96aa-c77f280640e5-00-3fu0t7jjaw80g.kirk.replit.dev/api';

async function testConnection() {
  console.log('🔧 Testing TrendCollab API Connection...\n');
  
  // Test 1: Basic server connectivity
  console.log('1️⃣ Testing basic server connectivity...');
  try {
    const response = await fetch(`${API_BASE_URL}/auth/user`);
    console.log(`✅ Server reachable! Status: ${response.status}`);
    
    if (response.status === 401) {
      console.log('✅ Expected 401 Unauthorized - API is working correctly');
    }
  } catch (error) {
    console.error('❌ Server not reachable:', error.message);
    console.log('💡 This means your phone cannot connect to the Replit server');
    return false;
  }
  
  // Test 2: Check if it's a CORS issue
  console.log('\n2️⃣ Testing CORS and response format...');
  try {
    const response = await fetch(`${API_BASE_URL}/auth/user`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    });
    
    const text = await response.text();
    console.log(`✅ Response received: ${text.substring(0, 100)}...`);
    
    try {
      const json = JSON.parse(text);
      console.log('✅ Valid JSON response received');
    } catch (e) {
      console.log('⚠️ Response is not valid JSON');
    }
  } catch (error) {
    console.error('❌ CORS or network error:', error.message);
    return false;
  }
  
  // Test 3: Network diagnostics
  console.log('\n3️⃣ Network diagnostics...');
  try {
    // Test external connectivity
    const ipResponse = await fetch('https://httpbin.org/ip');
    const ipData = await ipResponse.json();
    console.log(`✅ Your IP: ${ipData.origin}`);
    
    // Test DNS resolution
    const dnsResponse = await fetch('https://httpbin.org/get');
    console.log('✅ DNS resolution working');
    
  } catch (error) {
    console.error('❌ Network issue detected:', error.message);
    return false;
  }
  
  console.log('\n🎉 All tests passed! Your mobile app should be able to connect to TrendCollab API');
  return true;
}

// Run the test
testConnection().then(success => {
  if (!success) {
    console.log('\n🔍 Troubleshooting suggestions:');
    console.log('1. Check if you\'re on the same network as your development machine');
    console.log('2. Try using mobile data instead of WiFi');
    console.log('3. Check if your firewall/router blocks external connections');
    console.log('4. Consider using a local development server setup');
    console.log('\nRefer to TROUBLESHOOTING.md for detailed solutions');
  }
});