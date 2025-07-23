# TrendCollab Mobile App

A React Native mobile application for the TrendCollab platform, built with Expo and TypeScript.

## 🚀 Quick Start

### Prerequisites
- Node.js (v16 or higher)
- Expo CLI: `npm install -g @expo/cli`
- iOS Simulator (for iOS testing) or Android Studio (for Android testing)

### Installation
1. Navigate to the mobile directory:
   ```bash
   cd mobile
   ```

2. Install dependencies:
   ```bash
   npm install --legacy-peer-deps
   ```

3. Start the development server:
   ```bash
   npx expo start
   ```

4. Run on device/simulator:
   - Press `i` for iOS simulator
   - Press `a` for Android emulator
   - Scan QR code with Expo Go app on physical device

## 📱 Current Status

✅ **Basic Setup Complete:**
- Package.json with all necessary dependencies
- App.json Expo configuration
- TypeScript configuration
- Babel configuration
- Basic App.tsx component

📋 **Ready for Development:**
The mobile app is now ready for full development. Once dependencies are installed, you can:

1. **Run the app**: `npx expo start`
2. **Add screens**: Create the full navigation and screen components
3. **Integrate APIs**: Connect to the TrendCollab backend
4. **Test on devices**: Use iOS/Android simulators or physical devices

## 🛠 Dependencies Included

**Core Framework:**
- expo ~51.0.28
- react 18.2.0
- react-native 0.74.5

**Navigation & UI:**
- @react-navigation/native ^6.0.2
- @react-navigation/stack ^6.0.3
- react-native-paper ^5.10.4
- react-native-safe-area-context 4.10.5
- @expo/vector-icons ^14.0.2

**Authentication & Storage:**
- @react-native-async-storage/async-storage 1.23.1
- expo-auth-session ~5.5.2
- expo-web-browser ~13.0.3
- firebase ^10.13.0

**Supporting Libraries:**
- react-native-screens 3.31.1
- react-native-gesture-handler ~2.16.1
- expo-status-bar ~1.12.1

## 📁 Project Structure

```
mobile/
├── App.tsx               # Main app component
├── app.json              # Expo configuration
├── package.json          # Dependencies and scripts
├── babel.config.js       # Babel configuration
├── tsconfig.json         # TypeScript configuration
└── README.md            # This file
```

## 🎯 Next Steps

1. **Install dependencies** using `npm install --legacy-peer-deps`
2. **Create navigation structure** with React Navigation
3. **Build authentication screens** with Firebase
4. **Develop core screens**: Home, Creators, Campaigns, Wallet, Profile
5. **Integrate with backend** APIs from main TrendCollab platform
6. **Add Material Design** components using React Native Paper
7. **Test on devices** and optimize performance

## 🔄 Integration with Main Platform

The mobile app will integrate with the existing TrendCollab backend:
- Same Firebase authentication system
- Same PostgreSQL database via API endpoints
- Shared user data and business logic
- Consistent branding and user experience

## 📱 Target Platforms

- **iOS**: iOS 11.0 and above
- **Android**: Android 6.0 (API level 23) and above
- **Development**: Expo Go app for testing

This mobile app provides the foundation for a complete native mobile experience of the TrendCollab platform.