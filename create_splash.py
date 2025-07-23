#!/usr/bin/env python3
from PIL import Image, ImageDraw, ImageFont
import os

# Create a 1024x1024 image with TrendCollab branding
img = Image.new('RGB', (1024, 1024), color='#dc2626')  # Red background
draw = ImageDraw.Draw(img)

# Add TrendCollab text
try:
    # Try to use a default font
    font = ImageFont.truetype("/System/Library/Fonts/Arial.ttf", 80)
except:
    # Fallback to default font
    font = ImageFont.load_default()

# Center the text
text = "TrendCollab"
bbox = draw.textbbox((0, 0), text, font=font)
text_width = bbox[2] - bbox[0]
text_height = bbox[3] - bbox[1]
x = (1024 - text_width) // 2
y = (1024 - text_height) // 2

draw.text((x, y), text, font=font, fill='white')

# Save the image
img.save('mobile/assets/splash.png')
print("Splash screen created successfully!")