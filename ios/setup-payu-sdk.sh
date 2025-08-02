#!/bin/bash

# PayU iOS SDK Setup Script for TrendCollab Mobile
# This script automates the PayU SDK installation and configuration

echo "🚀 Setting up PayU iOS SDK for TrendCollab Mobile..."

# Check if we're in the correct directory
if [ ! -f "Podfile" ]; then
    echo "❌ Error: Podfile not found. Please run this script from mobile/ios/ directory"
    exit 1
fi

# Step 1: Install CocoaPods dependencies
echo "📦 Installing CocoaPods dependencies..."
pod install --repo-update

if [ $? -ne 0 ]; then
    echo "❌ Error: Pod install failed"
    exit 1
fi

echo "✅ CocoaPods dependencies installed successfully"

# Step 2: Check if workspace was created
if [ ! -f "trendcollabmobile.xcworkspace" ]; then
    echo "❌ Error: Workspace file not created. Check Podfile configuration"
    exit 1
fi

# Step 3: Create preprocessor macro file for PayU SDK flag
echo "🔧 Configuring PayU SDK build settings..."

# Create a simple xcconfig file for PayU SDK flag
cat > PayU-SDK-Config.xcconfig << EOF
// PayU SDK Configuration
// Enable PayU SDK availability flag

PAYU_SDK_AVAILABLE = 1
GCC_PREPROCESSOR_DEFINITIONS = \$(inherited) PAYU_SDK_AVAILABLE=1

// PayU SDK Build Settings
IPHONEOS_DEPLOYMENT_TARGET = 11.0
ENABLE_BITCODE = NO
BUILD_LIBRARY_FOR_DISTRIBUTION = YES
CLANG_WARN_QUOTED_INCLUDE_IN_FRAMEWORK_HEADER = NO
EOF

echo "✅ PayU SDK configuration file created"

# Step 4: Display next steps
echo ""
echo "🎯 PayU SDK Setup Complete!"
echo "============================================"
echo ""
echo "📋 Next Steps:"
echo "1. Open trendcollabmobile.xcworkspace in Xcode"
echo "2. Add PAYU_SDK_AVAILABLE=1 to Preprocessor Macros in Build Settings"
echo "3. Verify PayU frameworks are linked in Build Phases"
echo "4. Add UPI app schemes to Info.plist (see PayU-iOS-SDK-Setup.md)"
echo "5. Configure PayU merchant credentials"
echo ""
echo "🔍 To verify installation:"
echo "   pod list | grep PayU"
echo ""
echo "📚 Full setup guide: PayU-iOS-SDK-Setup.md"
echo ""
echo "🚀 Ready to build and test native PayU payments!"

# Step 5: Check installed PayU pods
echo ""
echo "📦 Installed PayU Pods:"
pod list | grep -i payu || echo "⚠️  No PayU pods found - check Podfile configuration"

echo ""
echo "✅ Setup script completed successfully!"