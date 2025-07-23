# TrendCollab Mobile App Setup Guide

## ✅ Current Status

Your mobile app is **ready for testing** with the following completed updates:

### What's Working:
- **API Configuration**: Centralized endpoint management
- **Firebase Authentication**: Properly configured for both iOS and Android
- **Database Integration**: Connected to live TrendCollab database
- **User Profiles**: Real user data fetching from server
- **Modern UI**: Clean web-inspired design

### Test User Available:
- **Email**: `kapil@atulsave.info`
- **Password**: [Use existing web password]
- **Profile**: 85% complete creator profile with 750 coins

## 🚀 Quick Start

1. **Download the mobile folder** from this Replit project
2. **Install dependencies**:
   ```bash
   cd mobile
   npm install
   ```
3. **Start development server**:
   ```bash
   npx expo start
   ```
4. **Test on your phone**:
   - Install Expo Go app
   - Scan QR code from terminal
   - Login with test credentials

## 🔧 If Connection Fails

### URL Issue Fixed
**CORRECTED SERVER URL**: `https://ff1daa64-f681-441f-96aa-c77f280640e5-00-3fu0t7jjaw80g.kirk.replit.dev/`

### Quick Fix Options:

1. **Test Server Access**: Open the correct URL in your phone's browser:
   `https://ff1daa64-f681-441f-96aa-c77f280640e5-00-3fu0t7jjaw80g.kirk.replit.dev/`
2. **Try Mobile Data**: Switch phone to mobile data instead of WiFi
3. **Use Local Development**: Edit `mobile/src/config/api.ts`:
   ```typescript
   // Find your computer's IP address and replace below
   const LOCAL_API_URL = 'http://192.168.1.XXX:5000/api';
   export const API_BASE_URL = LOCAL_API_URL;
   ```

## 📱 App Features Ready

- **Authentication**: Email/password and Google OAuth
- **Dashboard**: Role-based creator/business dashboards
- **Profile Management**: Complete profile with real data
- **Wallet**: Live coin balance and transactions
- **Creator Search**: AI-powered creator discovery
- **Notifications**: Real-time notification system

## 🛠️ Debug Tools

If issues occur:
1. **Check console logs** in Expo Go (shake device → Remote JS Debugging)
2. **Test API connectivity** with `mobile/scripts/test-connection.js`
3. **Review troubleshooting guide** in `mobile/TROUBLESHOOTING.md`

## 🎯 Next Steps

1. Test login with existing web credentials
2. Verify profile data loads correctly
3. Test creator search functionality
4. Check wallet balance synchronization
5. Test notifications and real-time features

Your mobile app is now a complete companion to the TrendCollab web platform!