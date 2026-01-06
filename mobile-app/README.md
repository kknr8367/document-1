# Navodaya PDF Platform - React Native Mobile App

Complete mobile application for Navodaya & Sainik Schools PDF platform with mobile number OTP authentication, course browsing, purchasing, and downloading.

## ✨ Features

### Authentication
- ✅ Mobile number + OTP login (no password)
- ✅ First-time user profile setup (Name, School, Village, Class)
- ✅ Change mobile number with OTP verification
- ✅ Secure token-based authentication
- ✅ Auto-login on app restart

### User Features
- ✅ Browse courses by category
- ✅ Search courses
- ✅ View course details with sample PDFs
- ✅ Purchase courses via Razorpay/UPI/Cards
- ✅ Payment redirects to web (not in-app)
- ✅ View order history
- ✅ Download purchased PDFs
- ✅ Edit profile (name, school, village, class, mobile)

### Performance
- ✅ Fast loading with optimized API calls
- ✅ Offline data caching with AsyncStorage
- ✅ Pull-to-refresh on all screens
- ✅ Smooth navigation with React Navigation
- ✅ Native performance with React Native

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ installed
- npm or yarn
- Expo CLI
- Android Studio (for Android) or Xcode (for iOS)

### Installation

```bash
cd mobile-app

# Install dependencies
npm install

# or
yarn install
```

### Run Development

```bash
# Start Expo development server
npm start

# Run on Android
npm run android

# Run on iOS (Mac only)
npm run ios

# Run on web browser
npm run web
```

## 📱 Building for Production

### Android APK/AAB

1. **Install EAS CLI**
```bash
npm install -g eas-cli
```

2. **Login to Expo**
```bash
eas login
```

3. **Configure EAS Build**
```bash
eas build:configure
```

4. **Build APK (for testing)**
```bash
eas build --platform android --profile preview
```

5. **Build AAB (for Play Store)**
```bash
eas build --platform android --profile production
```

6. **Download the build**
- Go to https://expo.dev
- Download APK/AAB from your project builds

### Google Play Store Submission

1. **Create Google Play Developer Account** ($25 one-time fee)
   - Visit: https://play.google.com/console

2. **Create New App**
   - App name: "Navodaya PDF Platform"
   - Default language: English
   - App/Game: App
   - Free/Paid: Free

3. **Upload AAB**
   - Go to Release → Production
   - Upload the AAB file from EAS build
   - Complete store listing

4. **Store Listing Requirements**
   - App icon (512x512 PNG)
   - Feature graphic (1024x500 PNG)
   - Screenshots (at least 2)
   - Short description (80 chars)
   - Full description (4000 chars)
   - Privacy policy URL

5. **Content Rating**
   - Fill questionnaire
   - Educational content

6. **Submit for Review**
   - Can take 3-7 days

## 🎨 App Structure

```
mobile-app/
├── src/
│   ├── context/
│   │   └── AuthContext.js          # Authentication state management
│   ├── services/
│   │   ├── api.js                  # API calls to backend
│   │   └── storage.js              # AsyncStorage wrapper
│   ├── navigation/
│   │   └── AppNavigator.js         # Navigation setup
│   ├── screens/
│   │   ├── LoginScreen.js          # Mobile number input
│   │   ├── OTPVerifyScreen.js      # OTP verification
│   │   ├── ProfileSetupScreen.js   # First-time profile
│   │   ├── HomeScreen.js           # Dashboard
│   │   ├── CoursesScreen.js        # Browse courses
│   │   ├── CourseDetailScreen.js   # Course details + purchase
│   │   ├── ProfileScreen.js        # User profile + edit
│   │   ├── OrdersScreen.js         # Order history
│   │   └── DownloadsScreen.js      # Downloaded PDFs
│   └── components/                 # Reusable components
├── assets/                         # Images, icons
├── App.js                          # Root component
├── app.json                        # Expo configuration
├── package.json                    # Dependencies
└── README.md                       # This file
```

## 🔧 Configuration

### Backend API URL
Located in `src/services/api.js`:

```javascript
const API_BASE_URL = 'https://pdf-platform-backend-15713977719.us-central1.run.app/api';
```

### App Name & Icon
Edit `app.json`:

```json
{
  "expo": {
    "name": "Navodaya PDF Platform",
    "slug": "navodaya-pdf-app",
    "icon": "./assets/icon.png",
    "android": {
      "package": "com.navodaya.pdfapp"
    }
  }
}
```

## 📦 Dependencies

### Core
- **React Native**: 0.73.0
- **Expo**: ~50.0.0
- **React Navigation**: 6.x

### Networking
- **axios**: API calls
- **expo-web-browser**: External payment pages

### Storage
- **@react-native-async-storage/async-storage**: Offline data

### UI
- **react-native-gesture-handler**: Touch gestures
- **react-native-reanimated**: Smooth animations
- **react-native-safe-area-context**: Safe areas

## 🎯 User Flow

### First Time User:
1. Enter mobile number → Send OTP
2. Enter OTP → Verify
3. Complete profile (Name, School, Village, Class)
4. Navigate to Home

### Returning User:
1. Enter mobile number → Send OTP
2. Enter OTP → Auto-login
3. Navigate to Home

### Purchase Flow:
1. Browse courses → Select course
2. View details → Click "Purchase Now"
3. Choose payment method (Razorpay/UPI/Cards)
4. Redirect to payment page (external browser)
5. Complete payment
6. Return to app → View in Orders
7. Download PDF from Orders/Downloads

### Profile Edit:
1. Go to Profile tab
2. Click "Edit" → Modify fields
3. Save → Profile updated
4. Change mobile → Logout & re-login with new number

## 🔐 Security

- ✅ Token-based authentication
- ✅ Secure storage with AsyncStorage
- ✅ HTTPS API calls only
- ✅ OTP expires in 10 minutes
- ✅ Automatic token refresh
- ✅ Logout on token expiry

## 🚀 Performance Optimizations

1. **API Caching**
   - Profile data cached locally
   - Reduces repeated API calls

2. **Lazy Loading**
   - Screens loaded on demand
   - Faster app startup

3. **Image Optimization**
   - Compressed icons
   - Progressive loading

4. **Code Splitting**
   - Navigation-based code splitting
   - Smaller initial bundle

## 📱 Testing

### Test on Real Device
```bash
# Install Expo Go app on your phone
# Scan QR code from terminal
npm start
```

### Build Test APK
```bash
# Creates installable APK
eas build --platform android --profile preview
```

## 🐛 Troubleshooting

### Metro bundler errors
```bash
# Clear cache
expo start -c
```

### Module not found
```bash
# Reinstall dependencies
rm -rf node_modules
npm install
```

### Android build fails
```bash
# Check Java version (needs JDK 11)
java -version

# Update Expo SDK
expo upgrade
```

## 📝 Customization

### Change App Colors
Edit styles in each screen file, or create a theme:

```javascript
// src/constants/theme.js
export const COLORS = {
  primary: '#667eea',
  secondary: '#764ba2',
  success: '#10b981',
  danger: '#ef4444',
};
```

### Add New Screen
1. Create file in `src/screens/NewScreen.js`
2. Add to navigation in `src/navigation/AppNavigator.js`
3. Create Tab.Screen or Stack.Screen

### Modify API Calls
Edit `src/services/api.js` to add endpoints:

```javascript
export const newAPI = {
  getData: () => api.get('/new-endpoint'),
};
```

## 🎓 Backend Integration

### Required Backend APIs

1. **Auth**
   - POST `/api/auth/send-otp` - Send OTP
   - POST `/api/auth/verify-otp` - Verify OTP & login
   - GET `/api/auth/me` - Get current user

2. **User**
   - GET `/api/users/profile` - Get profile
   - PUT `/api/users/profile` - Update profile
   - GET `/api/users/downloads` - Get downloads

3. **Products**
   - GET `/api/products` - List all
   - GET `/api/products/:id` - Get one

4. **Categories**
   - GET `/api/categories` - List all

5. **Orders**
   - POST `/api/orders` - Create order
   - GET `/api/orders/my-orders` - User's orders
   - GET `/api/orders/:id` - Get one

6. **Payment**
   - POST `/api/payments/razorpay/create-order`
   - POST `/api/payments/razorpay/verify`

All APIs already exist in the backend!

## 📊 Analytics (Optional)

Add Firebase Analytics:

```bash
expo install expo-firebase-analytics
```

## 🔔 Push Notifications (Optional)

Add Expo Notifications:

```bash
expo install expo-notifications
```

## 🌐 App Links

- **Backend API**: https://pdf-platform-backend-15713977719.us-central1.run.app
- **Admin Dashboard**: https://pdf-platform-admin-15713977719.us-central1.run.app

## 📄 License

Proprietary - Navodaya PDF Platform

## 👨‍💻 Support

For issues or questions:
1. Check backend logs in Google Cloud Console
2. Check app logs in Expo developer tools
3. Verify API responses in network tab

## 🎉 Ready to Deploy!

Your React Native app is complete and ready for Google Play Store submission. Follow the build instructions above to create production APK/AAB.
