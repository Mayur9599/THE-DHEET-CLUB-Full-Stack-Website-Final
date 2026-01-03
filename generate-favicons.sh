#!/bin/bash

# Favicon Generation Script for THE DHEET CLUB
# This script downloads the logo and creates favicon files in various sizes

LOGO_URL="https://customer-assets.emergentagent.com/job_silent-power-1/artifacts/vdv6kd2k_UPSCALED%20ICON.png"
OUTPUT_DIR="/app/frontend/public"

echo "🎨 Generating favicons for THE DHEET CLUB..."

# Check if ImageMagick is installed
if ! command -v convert &> /dev/null; then
    echo "Installing ImageMagick..."
    apt-get update && apt-get install -y imagemagick
fi

# Download the logo
echo "📥 Downloading logo..."
wget -O /tmp/logo.png "$LOGO_URL"

# Generate favicon.ico (multi-size)
echo "🔨 Creating favicon.ico..."
convert /tmp/logo.png -resize 16x16 /tmp/favicon-16.png
convert /tmp/logo.png -resize 32x32 /tmp/favicon-32.png
convert /tmp/favicon-16.png /tmp/favicon-32.png "$OUTPUT_DIR/favicon.ico"

# Generate PNG favicons
echo "🔨 Creating PNG favicons..."
convert /tmp/logo.png -resize 16x16 "$OUTPUT_DIR/favicon-16x16.png"
convert /tmp/logo.png -resize 32x32 "$OUTPUT_DIR/favicon-32x32.png"
convert /tmp/logo.png -resize 180x180 "$OUTPUT_DIR/apple-touch-icon.png"
convert /tmp/logo.png -resize 192x192 "$OUTPUT_DIR/android-chrome-192x192.png"
convert /tmp/logo.png -resize 512x512 "$OUTPUT_DIR/android-chrome-512x512.png"

# Cleanup
rm /tmp/logo.png /tmp/favicon-16.png /tmp/favicon-32.png

echo "✅ Favicons generated successfully!"
echo ""
echo "Generated files:"
echo "  - favicon.ico (16x16, 32x32)"
echo "  - favicon-16x16.png"
echo "  - favicon-32x32.png"
echo "  - apple-touch-icon.png (180x180)"
echo "  - android-chrome-192x192.png"
echo "  - android-chrome-512x512.png"
echo ""
echo "🎉 All favicon files are ready!"
