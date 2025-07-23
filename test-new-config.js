// Test the new mobile app configuration
const { API_BASE_URL, testServerConnectivity } = require('./src/config/api.ts');

console.log('🔧 Testing new mobile app configuration...');
console.log('📱 API_BASE_URL:', API_BASE_URL);

testServerConnectivity().then(url => {
  console.log('✅ testServerConnectivity returned:', url);
  console.log('🎯 Mobile app will now use:', url);
}).catch(error => {
  console.log('❌ Error testing connectivity:', error);
});