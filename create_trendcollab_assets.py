#!/usr/bin/env python3
"""
TrendCollab Mobile App Assets Generator
Creates app icon and splash screen from the TrendCollab brand image
"""

from PIL import Image, ImageDraw, ImageFont
import os

def create_app_icon():
    """Create app icon from TrendCollab brand image"""
    print("🎨 Creating TrendCollab App Icon...")
    
    # Load the source image
    source_path = "assets/trendcollab-source.png"
    if not os.path.exists(source_path):
        print(f"❌ Source image not found: {source_path}")
        return
    
    source_img = Image.open(source_path)
    
    # Create 1024x1024 icon (standard size)
    icon_size = (1024, 1024)
    icon_img = source_img.resize(icon_size, Image.Resampling.LANCZOS)
    
    # Save as main icon
    icon_img.save("assets/icon.png", "PNG", quality=100)
    print("✅ Created icon.png (1024x1024)")
    
    # Create adaptive icon (Android) - same as main icon
    adaptive_img = source_img.resize(icon_size, Image.Resampling.LANCZOS)
    adaptive_img.save("assets/adaptive-icon.png", "PNG", quality=100)
    print("✅ Created adaptive-icon.png (1024x1024)")

def create_splash_screen():
    """Create splash screen with TrendCollab branding"""
    print("🎨 Creating TrendCollab Splash Screen...")
    
    # Create splash screen dimensions (1125x2436 - iPhone 12/13/14 Pro)
    splash_width, splash_height = 1125, 2436
    
    # Create image with TrendCollab red background
    trendcollab_red = (255, 67, 54)  # TrendCollab brand red color
    splash_img = Image.new('RGB', (splash_width, splash_height), trendcollab_red)
    draw = ImageDraw.Draw(splash_img)
    
    # Add TrendCollab text in center
    try:
        # Try to use a system font
        font_size = 120
        try:
            font = ImageFont.truetype("/System/Library/Fonts/Arial.ttc", font_size)
        except:
            try:
                font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", font_size)
            except:
                font = ImageFont.load_default()
                font_size = 60
        
        text = "TrendCollab"
        
        # Get text dimensions
        bbox = draw.textbbox((0, 0), text, font=font)
        text_width = bbox[2] - bbox[0]
        text_height = bbox[3] - bbox[1]
        
        # Center the text
        text_x = (splash_width - text_width) // 2
        text_y = (splash_height - text_height) // 2
        
        # Draw white text
        draw.text((text_x, text_y), text, fill='white', font=font)
        
        print(f"✅ Added TrendCollab text (font size: {font_size})")
        
    except Exception as e:
        print(f"⚠️ Could not add text: {e}")
    
    # Save splash screen
    splash_img.save("assets/splash.png", "PNG", quality=100)
    print("✅ Created splash.png (1125x2436)")

def main():
    print("🚀 TrendCollab Mobile App Assets Generator")
    print("=========================================")
    
    # Change to mobile directory
    os.chdir("mobile")
    
    # Create assets
    create_app_icon()
    create_splash_screen()
    
    print("\n🎉 TrendCollab mobile app assets created successfully!")
    print("📱 Assets generated:")
    print("   • icon.png (1024x1024) - Main app icon")
    print("   • adaptive-icon.png (1024x1024) - Android adaptive icon") 
    print("   • splash.png (1125x2436) - Splash screen")
    print("\n📋 Next steps:")
    print("   • Assets are ready for Expo build")
    print("   • Run 'npx expo start' to test in development")
    print("   • Run 'eas build' for production builds")

if __name__ == "__main__":
    main()