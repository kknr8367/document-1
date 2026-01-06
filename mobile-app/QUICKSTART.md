# Navodaya PDF Mobile App - Quick Start Guide

## 🚀 Get Started in 5 Minutes

### Step 1: Install Dependencies

```bash
cd mobile-app
npm install
```

### Step 2: Start Development Server

```bash
npm start
```

This will open Expo Developer Tools in your browser.

### Step 3: Run on Your Phone

**Option A: Using Expo Go App (Easiest)**

1. Install "Expo Go" app on your phone from:
   - Android: Google Play Store
   - iOS: App Store

2. Scan the QR code shown in terminal with:
   - Android: Expo Go app
   - iOS: Camera app

3. App will load on your phone!

**Option B: Using Emulator**

Android:
```bash
npm run android
```

iOS (Mac only):
```bash
npm run ios
```

---

## 📱 Testing the App

### Test Credentials (use real mobile for OTP):

1. **Login**:
   - Enter your mobile number: +91XXXXXXXXXX
   - Receive OTP (check backend logs if SMS not configured)
   - Enter OTP: Check Cloud Run logs for OTP

2. **First Time**:
   - Complete profile with Name, School, Village, Class
   - Navigate to Home

3. **Browse Courses**:
   - View categories
   - Search courses
   - Click to view details

4. **Purchase** (payment in test mode):
   - Select course → Purchase Now
   - Choose Razorpay/UPI
   - Opens browser for payment
   - Return to app to check orders

---

## 🏗️ Building for Production

### Create Production APK

```bash
# Install EAS CLI globally
npm install -g eas-cli

# Login to your Expo account (create one if needed)
eas login

# Configure build
eas build:configure

# Build APK for testing
eas build --platform android --profile preview
```

This creates an installable APK you can share.

### Build for Play Store

```bash
# Build AAB (required for Play Store)
eas build --platform android --profile production
```

Download the AAB from https://expo.dev and upload to Play Store.

---

## 🎨 Customizing the App

### Change App Name & Icon

1. **Edit app.json**:
```json
{
  "expo": {
    "name": "Your App Name",
    "icon": "./assets/icon.png"
  }
}
```

2. **Replace icon**:
   - Replace `assets/icon.png` (1024x1024 PNG)
   - Replace `assets/adaptive-icon.png` (Android)
   - Replace `assets/splash.png` (Splash screen)

### Change Colors

Edit each screen's StyleSheet or create a theme file.

Primary color: `#667eea` (purple)
Change in all styles files.

### Modify Backend URL

Edit `src/services/api.js`:
```javascript
const API_BASE_URL = 'your-backend-url/api';
```

---

## 🐛 Common Issues

### 1. Module not found
```bash
rm -rf node_modules
npm install
```

### 2. Metro bundler cache issues
```bash
npm start -- --clear
```

### 3. Android build fails
- Ensure Java 11 installed
- Check Android SDK installed
- Run `eas build:configure` again

### 4. OTP not received
- Check backend logs for generated OTP
- SMS provider needs to be configured
- For testing, check Cloud Run logs

### 5. Payment not working
- Ensure Razorpay is configured in backend
- Payment opens in browser (not in-app)
- Check backend payment endpoints

---

## 📦 What's Included

✅ **13 Screens**:
- Login (Mobile number)
- OTP Verification
- Profile Setup
- Home (Dashboard)
- Courses (Browse & Search)
- Course Details
- Profile (Edit)
- Orders
- Downloads

✅ **Features**:
- OTP Authentication
- Profile Management
- Course Browsing
- Payment Integration (Razorpay/UPI/Cards)
- Order Tracking
- PDF Downloads
- Edit Profile Fields
- Change Mobile Number

✅ **Backend Integration**:
- All APIs connected
- Token-based auth
- Automatic refresh
- Error handling

---

## 🎯 Next Steps

1. **Test Thoroughly**:
   - Login flow
   - Profile editing
   - Course browsing
   - Purchase flow
   - Download PDFs

2. **Customize**:
   - Change colors/branding
   - Update app icon
   - Modify text content

3. **Build & Deploy**:
   - Create production build
   - Test on real devices
   - Submit to Play Store

4. **Optional Enhancements**:
   - Add Firebase Analytics
   - Add Push Notifications
   - Add Offline Mode
   - Add Dark Theme

---

## 📞 Need Help?

### Check Logs

**Expo Logs**:
```bash
# In development
# Logs appear in terminal
```

**Backend Logs**:
```bash
gcloud run logs read pdf-platform-backend \
  --region=us-central1 \
  --limit=50
```

### Verify Backend

Test APIs with curl:
```bash
# Test OTP send
curl -X POST https://pdf-platform-backend-15713977719.us-central1.run.app/api/auth/send-otp \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber":"+919876543210"}'
```

---

## 🎉 You're Ready!

Your mobile app is complete and ready to use. Start the development server and test on your phone!

```bash
npm start
```

Scan QR code with Expo Go app and start testing! 🚀
