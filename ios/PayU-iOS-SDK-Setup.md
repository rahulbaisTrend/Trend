# PayU iOS Core SDK Setup Guide

## Installation Instructions

### Step 1: Install CocoaPods Dependencies

```bash
cd mobile/ios
pod install
```

### Step 2: Open Workspace in Xcode

After pod install, always use the `.xcworkspace` file:

```bash
open trendcollabmobile.xcworkspace
```

### Step 3: Configure PayU SDK

1. **Add PayU SDK to Build Phases**
   - In Xcode, select your project target
   - Go to "Build Phases" > "Link Binary With Libraries"
   - Verify PayU frameworks are linked:
     - `PayUBizCoreKit.framework`
     - `PayUParamsKit.framework`
     - `PayUCustomBrowser.framework`

2. **Enable PayU SDK Flag**
   - Go to "Build Settings" > "Preprocessor Macros"
   - Add `PAYU_SDK_AVAILABLE=1` to both Debug and Release

3. **Configure Info.plist**
   - Add UPI app schemes to `LSApplicationQueriesSchemes`:
   ```xml
   <key>LSApplicationQueriesSchemes</key>
   <array>
       <string>phonepe</string>
       <string>paytm</string>
       <string>googlepay</string>
       <string>gpay</string>
       <string>tez</string>
       <string>bhim</string>
       <string>credpay</string>
       <string>icici</string>
       <string>myairtel</string>
       <string>payzapp</string>
       <string>axismobile</string>
       <string>freecharge</string>
       <string>slice-upi</string>
       <string>olamoney</string>
       <string>sbiyono</string>
       <string>kmb</string>
   </array>
   ```

### Step 4: PayU Merchant Configuration

1. **Get PayU Credentials**
   - Merchant Key: `YOUR_PAYU_MERCHANT_KEY`
   - Salt: `YOUR_PAYU_SALT`
   - Environment: `production` or `test`

2. **Update Environment Variables**
   - Add PayU credentials to your environment configuration
   - Ensure server endpoints match PayU callback URLs

### Step 5: Build and Test

1. **Clean Build**
   ```bash
   # Clean derived data
   rm -rf ~/Library/Developer/Xcode/DerivedData
   
   # Clean project
   # Product > Clean Build Folder in Xcode
   ```

2. **Build for Device**
   - Select an iOS device (not simulator)
   - Build and run the project
   - Test native payment flow

## Verification Steps

### 1. Check Native Module Availability

In the React Native app, the native module should be available:

```javascript
import { PayUNativeService } from '../services/payuNativeService';

// This should not throw "Native module not available" error
const isAvailable = await PayUNativeService.isNativePayUAvailable();
```

### 2. Test Payment Flow

1. Navigate to Add Coins screen
2. Select a coin package
3. The app should attempt native PayU payment (iOS only)
4. If native fails, it should fallback to WebView

### 3. Monitor Logs

Look for these log patterns:
- `[PayU-Native] PayU SDK initialized successfully`
- `[PayU-Native] Native payment initiated`
- `[PayU-Native] Payment completed successfully`

## Troubleshooting

### Common Issues

1. **"Native module not available"**
   - Verify pod install completed successfully
   - Check PAYU_SDK_AVAILABLE flag is set
   - Ensure .xcworkspace is used, not .xcodeproj

2. **Build errors with PayU frameworks**
   - Check iOS deployment target is 11.0+
   - Verify ENABLE_BITCODE is set to NO
   - Clean derived data and rebuild

3. **UPI apps not opening**
   - Verify LSApplicationQueriesSchemes in Info.plist
   - Test on physical device (not simulator)
   - Check UPI apps are installed

### Debug Commands

```bash
# Check pod installation
pod list | grep PayU

# Verify framework linking
otool -L path/to/app.app/app | grep PayU

# Check bundle ID and certificates
codesign -dv --verbose=4 path/to/app.app
```

## Production Deployment

1. **Update PayU Environment**
   - Change environment to `production`
   - Use production merchant key and salt
   - Update callback URLs to production domains

2. **TestFlight Build**
   - Archive project for App Store distribution
   - Upload to TestFlight
   - Test native payments on real devices

3. **App Store Submission**
   - Ensure PayU Privacy Manifest is included
   - Test all payment flows
   - Submit for App Store review

## Support

- **PayU Documentation**: https://docs.payu.in/docs/ios-coresdk-seamless-integration
- **PayU SDK Issues**: https://github.com/payu-intrepos/iOS-SDK/issues
- **TrendCollab Support**: Internal development team