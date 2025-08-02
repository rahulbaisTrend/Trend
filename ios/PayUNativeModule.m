//
//  PayUNativeModule.m
//  TrendCollab Mobile
//
//  PayU iOS Core SDK integration for native payment processing
//  iOS-only implementation
//

#import "PayUNativeModule.h"
#import <React/RCTLog.h>

// PayU iOS SDK imports - Available after pod install
#ifdef PAYU_SDK_AVAILABLE
#import <PayUBizCoreKit/PayUBizCoreKit.h>
#import <PayUParamsKit/PayUParamsKit.h>
#endif

@implementation PayUNativeModule

RCT_EXPORT_MODULE(PayUNative);

// Support event emission
- (NSArray<NSString *> *)supportedEvents {
    return @[@"PayUPaymentResult", @"PayUPaymentProgress"];
}

// Initialize PayU SDK
RCT_EXPORT_METHOD(initializePayU:(NSString *)merchantKey
                  environment:(NSString *)environment
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject) {
    
    RCTLogInfo(@"[PayU-Native] Initializing PayU SDK for iOS");
    
#ifdef PAYU_SDK_AVAILABLE
    // Initialize PayU SDK with actual implementation
    @try {
        PayUModelPaymentParams *paymentParam = [PayUModelPaymentParams new];
        paymentParam.environment = [environment isEqualToString:@"production"] ? PayUEnvironmentProduction : PayUEnvironmentSandbox;
        paymentParam.merchantKey = merchantKey;
        
        // Set PayU SDK configuration
        [[PayUBizCoreKit sharedInstance] setPaymentParam:paymentParam];
        
        RCTLogInfo(@"[PayU-Native] PayU SDK initialized successfully");
        resolve(@{@"success": @YES, @"message": @"PayU SDK initialized successfully"});
    }
    @catch (NSException *exception) {
        RCTLogError(@"[PayU-Native] Failed to initialize PayU SDK: %@", exception.reason);
        reject(@"PAYU_INIT_ERROR", exception.reason, nil);
    }
#else
    // Fallback when PayU SDK is not available
    RCTLogWarn(@"[PayU-Native] PayU SDK not available, falling back to WebView");
    reject(@"PAYU_SDK_NOT_AVAILABLE", @"PayU SDK framework not installed", nil);
#endif
}

// Start payment with PayU native SDK
RCT_EXPORT_METHOD(startPayment:(NSDictionary *)paymentData
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject) {
    
    RCTLogInfo(@"[PayU-Native] Starting native payment with data: %@", paymentData);
    
    // Extract payment parameters
    NSString *txnId = paymentData[@"txnid"];
    NSString *amount = paymentData[@"amount"];
    NSString *productInfo = paymentData[@"productinfo"];
    NSString *firstName = paymentData[@"firstname"];
    NSString *email = paymentData[@"email"];
    NSString *phone = paymentData[@"phone"];
    NSString *hash = paymentData[@"hash"];
    NSString *merchantKey = paymentData[@"key"];
    
#ifdef PAYU_SDK_AVAILABLE
    // Implement actual PayU SDK payment
    @try {
        PayUModelPaymentParams *paymentParam = [PayUModelPaymentParams new];
        paymentParam.txnId = txnId;
        paymentParam.amount = amount;
        paymentParam.productInfo = productInfo;
        paymentParam.firstName = firstName;
        paymentParam.email = email;
        paymentParam.phone = phone;
        paymentParam.hash = hash;
        paymentParam.merchantKey = merchantKey;
        
        // Set native callback URLs for TrendCollab
        paymentParam.surl = @"https://trendcollab.com/api/public/payment/native-success";
        paymentParam.furl = @"https://trendcollab.com/api/public/payment/native-failure";
        
        // Get root view controller
        UIViewController *rootVC = [[[UIApplication sharedApplication] keyWindow] rootViewController];
        
        // Start native PayU payment
        [[PayUBizCoreKit sharedInstance] startPaymentWithPaymentParam:paymentParam
                                                               overVC:rootVC
                                                      withCompletionBlock:^(id result, NSString *paymentId, id error) {
            
            dispatch_async(dispatch_get_main_queue(), ^{
                if (error) {
                    RCTLogError(@"[PayU-Native] Payment failed: %@", [error localizedDescription]);
                    [self sendEventWithName:@"PayUPaymentResult" body:@{
                        @"success": @NO,
                        @"error": [error localizedDescription],
                        @"paymentId": paymentId ?: @"",
                        @"txnId": txnId
                    }];
                } else {
                    RCTLogInfo(@"[PayU-Native] Payment completed successfully: %@", result);
                    [self sendEventWithName:@"PayUPaymentResult" body:@{
                        @"success": @YES,
                        @"result": result,
                        @"paymentId": paymentId ?: @"",
                        @"txnId": txnId
                    }];
                }
            });
        }];
        
        resolve(@{@"success": @YES, @"message": @"Native payment initiated"});
    }
    @catch (NSException *exception) {
        RCTLogError(@"[PayU-Native] Payment initiation failed: %@", exception.reason);
        reject(@"PAYU_PAYMENT_ERROR", exception.reason, nil);
    }
#else
    // Fallback when PayU SDK is not available
    RCTLogWarn(@"[PayU-Native] PayU SDK not available, cannot start native payment");
    reject(@"PAYU_SDK_NOT_AVAILABLE", @"PayU SDK framework not installed", nil);
#endif
}

// Check payment status
RCT_EXPORT_METHOD(checkPaymentStatus:(NSString *)txnId
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject) {
    
    RCTLogInfo(@"[PayU-Native] Checking payment status for: %@", txnId);
    
    // TODO: Implement actual PayU status check
    // For now, return placeholder response
    resolve(@{
        @"success": @YES,
        @"status": @"success",
        @"txnId": txnId
    });
}

@end