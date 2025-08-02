//
//  PayUNativeModule.h
//  TrendCollab Mobile
//
//  PayU iOS Core SDK integration for native payment processing
//  iOS-only implementation
//

#import <React/RCTBridgeModule.h>
#import <React/RCTEventEmitter.h>

// PayU SDK Core Imports - Available after pod install
#ifdef PAYU_SDK_AVAILABLE
#import <PayUBizCoreKit/PayUBizCoreKit.h>
#import <PayUParamsKit/PayUParamsKit.h>
#endif

@interface PayUNativeModule : RCTEventEmitter <RCTBridgeModule>

#ifdef PAYU_SDK_AVAILABLE
// PayU SDK delegate methods
- (void)handlePayUResponse:(NSDictionary *)response;
- (void)handlePayUError:(NSError *)error;
#endif

@end