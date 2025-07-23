# TrendCollab Mobile App Troubleshooting Guide

## Problem: App doesn't connect to server when testing via Expo Go

### Root Cause
The mobile app tries to connect to `https://trendcollab.replit.app/api/` but this might not be accessible from your phone's network.

### Solutions (Try in Order):

## 1. Check Network Connectivity
First test if the Replit server is accessible from your phone:

```bash
# Open your phone's browser and visit:
https://trendcollab.replit.app/

# You should see the TrendCollab web app
# If this doesn't load, the issue is network connectivity
```

## 2. Test API Connectivity
Visit this URL in your phone's browser:
```
https://trendcollab.replit.app/api/auth/user
```
You should get a JSON response with `{"message":"Unauthorized"}` - this means the API is reachable.

## 3. Enable Expo Go Development Mode
When you run `npx expo start`, make sure to:
- Press `m` to open the Developer menu in Expo Go
- Enable "Fast Refresh" and "Remote JS Debugging" if needed

## 4. Check Expo Go Console Logs
In Expo Go app:
- Shake your device to open Developer menu
- Tap "Remote JS Debugging" to see console logs in your browser
- Look for network errors or authentication failures

## 5. Alternative: Use Expo Dev Client
If Expo Go doesn't work, build a development client:

```bash
# Install Expo Dev Client
npx expo install expo-dev-client

# Create development build
npx expo run:ios --device
# or
npx expo run:android --device
```

## 6. Local Network Testing
If Replit server isn't accessible, you can test with local network:

1. Find your computer's IP address:
   ```bash
   # On Mac/Linux:
   ifconfig | grep "inet " | grep -v 127.0.0.1
   
   # On Windows:
   ipconfig
   ```

2. Update `mobile/src/config/api.ts`:
   ```typescript
   // Replace with your computer's IP
   const LOCAL_API_URL = 'http://YOUR_IP_ADDRESS:5000/api';
   export const API_BASE_URL = LOCAL_API_URL;
   ```

3. Make sure your phone and computer are on the same WiFi network

## 7. Firebase Configuration Check
Ensure Firebase is properly configured:

```bash
# Check if these files exist and have correct content:
mobile/src/services/firebase.ts
mobile/google-services.json (Android)
mobile/ios/GoogleService-Info.plist (iOS)
```

## 8. Server Not Found Issue (SOLVED)

**Problem**: "Not found" when accessing trendcollab.replit.app
**Solution**: The Replit server was temporarily down but is now restarted and working.

**To verify server is working**:
1. Open `https://trendcollab.replit.app/` in your phone browser
2. You should see the TrendCollab web application
3. Run the test script: `node mobile/scripts/test-server.js`

## 9. Debug Network Requests
Add network debugging to see what's happening:

In `mobile/src/contexts/AuthContext.tsx`, add more logging:

```typescript
console.log('🌐 API Base URL:', createApiUrl('/test'));
console.log('📱 Network info:', await fetch('https://httpbin.org/ip'));
```

## Common Error Messages and Solutions:

### "Network request failed"
- ✅ **Server Status**: TrendCollab server is now running and accessible
- Check internet connection on your phone
- Try using device mobile data instead of WiFi
- Restart your mobile app after server restart

### "Firebase/auth errors"
- Check Firebase configuration files
- Verify Firebase project ID matches

### "Unauthorized" errors
- This is expected for unauthenticated requests
- The API is working, authentication flow needs proper tokenmplete

### "Could not connect to development server"
- Restart Expo development server
- Clear Expo cache: `npx expo start --clear`
- Restart Expo Go app

## Current Status:
✅ Database connection working  
✅ API endpoints functional  
✅ Firebase authentication configured  
✅ Mobile app code updated with correct endpoints  

The issue is likely network connectivity between your phone and the Replit server.