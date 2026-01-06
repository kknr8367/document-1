#!/bin/bash

echo "🚀 Setting up Navodaya PDF Mobile App..."
echo ""

cd "$(dirname "$0")"

echo "📦 Installing dependencies..."
npm install

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Setup complete!"
    echo ""
    echo "🎯 Next steps:"
    echo ""
    echo "1. Start development server:"
    echo "   npm start"
    echo ""
    echo "2. Install 'Expo Go' app on your phone"
    echo ""
    echo "3. Scan QR code to test the app"
    echo ""
    echo "📱 Or build production APK:"
    echo "   npm install -g eas-cli"
    echo "   eas login"
    echo "   eas build --platform android --profile preview"
    echo ""
else
    echo "❌ Installation failed. Please check errors above."
    exit 1
fi
