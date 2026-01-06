# Mobile App Updates - Course Content System

## Overview
The mobile app has been completely updated to integrate with the new backend API that supports documents and videos uploaded by admins. Users can now browse, purchase, and access content directly from their mobile devices.

## Key Changes

### 1. API Service Updates (`src/services/api.js`)
Added new API endpoints:
- **coursesAPI**: Fetch all courses and course details by slug
- **documentsAPI**: Get documents, fetch by course, and get download URLs
- **videosAPI**: Get videos, fetch by course, and get streaming URLs
- **purchasesAPI**: Check purchase status, create purchases, and get user's purchases

### 2. Updated Screens

#### **CourseDetailScreen.js** (Complete Rewrite)
- **Features**:
  - Tabbed interface for Documents (📄) and Videos (🎥)
  - Display all content for a course
  - Shows price, file size, and duration
  - Purchase buttons for unpurchased content
  - Download/Watch buttons for purchased content
  - "PURCHASED" badges on owned content
  - Pull-to-refresh functionality
  
- **Navigation**: Receives `courseSlug` and `courseName` as params
- **Purchase Flow**: Alert confirmation → API call → Success/Error feedback

#### **CoursesScreen.js** (Updated)
- Changed from modules-based to courses-based listing
- Shows total materials count (documents + videos) per course
- Updated navigation to pass `courseSlug` instead of `moduleId`
- Renamed functions: `loadModules` → `loadCourses`

#### **HomeScreen.js** (Updated)
- Displays course categories with material counts
- Stats cards show total materials and course count
- Updated all navigation to use `courseSlug` parameter
- Changed from products-based to courses-based display

#### **OrdersScreen.js** (Updated)
- Now displays purchases instead of old orders
- Shows purchased documents and videos with icons
- Status badges: ACTIVE (green), PENDING (orange), EXPIRED (red)
- Download/Watch buttons for active purchases
- Integrated with purchasesAPI

#### **DownloadsScreen.js** (Updated)
- Shows all active purchases (documents and videos)
- Displays course name, file size, duration
- Download/Watch functionality
- Filters only active purchases
- Clean card-based UI

## User Flow

### Browse Content
1. User opens app → HomeScreen shows course categories
2. User navigates to Courses tab → CoursesScreen lists all courses
3. User selects a course → CourseDetailScreen shows all documents and videos

### Purchase Content
1. User views unpurchased content in CourseDetailScreen
2. User clicks "Buy Now ₹XXX" button
3. Alert confirmation dialog appears
4. User confirms → Purchase API is called
5. Success: Content refreshes, shows "PURCHASED" badge
6. Error: Alert shows error message

### Access Content
1. User sees "Download" or "Watch" button on purchased content
2. User clicks button → API fetches signed URL
3. URL opens in browser/player for download/streaming

### View Purchases
1. User goes to Profile → My Orders
2. OrdersScreen shows all purchases with status
3. User can download/watch from this screen

### My Downloads
1. User goes to Profile → My Downloads
2. DownloadsScreen shows active purchases
3. Quick access to download/watch content

## API Integration

### Authentication
- JWT token stored in AsyncStorage
- Automatically included in API headers via Axios interceptor

### Endpoints Used
```
GET  /api/courses - List all courses
GET  /api/courses/{slug} - Get course details
GET  /api/documents - List all documents
GET  /api/documents/course/{slug} - Documents for a course
GET  /api/documents/{id}/access - Get signed download URL
GET  /api/videos - List all videos
GET  /api/videos/course/{slug} - Videos for a course
GET  /api/videos/{id}/stream - Get signed streaming URL
GET  /api/purchases/my-purchases - User's purchases
POST /api/purchases/check-status - Check if content is purchased
POST /api/purchases/create - Create new purchase
```

## UI/UX Improvements

### Visual Elements
- 📄 Document icon for PDFs and files
- 🎥 Video icon for video content
- 📚 Course/category icons
- Color-coded status badges
- Material Design card layouts

### User Feedback
- Loading indicators during API calls
- Pull-to-refresh on all list screens
- Empty state messages with emojis
- Success/Error alerts for purchases
- Purchased badges for visual clarity

### Information Display
- File sizes in MB format
- Video duration in MM:SS format
- Purchase dates formatted
- Course names and descriptions
- Prices in Indian Rupees (₹)

## Testing Checklist

- [ ] Browse courses from HomeScreen
- [ ] View course details with documents and videos
- [ ] Purchase a document (with real payment integration)
- [ ] Purchase a video
- [ ] Download purchased document
- [ ] Watch purchased video
- [ ] View purchases in OrdersScreen
- [ ] Access content from DownloadsScreen
- [ ] Refresh content using pull-to-refresh
- [ ] Navigate between tabs
- [ ] Check purchased status persistence
- [ ] Verify error handling for API failures

## Future Enhancements

1. **Offline Downloads**: Save content locally for offline access
2. **Search Functionality**: Search documents and videos by title
3. **Filters**: Filter by course, content type, price range
4. **Wishlist**: Save items to purchase later
5. **Ratings & Reviews**: Rate and review content
6. **Payment Integration**: Integrate Razorpay/Paytm for actual payments
7. **Progress Tracking**: Track video watch progress
8. **Notifications**: Push notifications for new content

## Migration Notes

### Old System → New System
- `modules` → `courses`
- `products` → `documents` + `videos`
- `orders` → `purchases`
- `moduleId` → `courseSlug`
- `pdf_url` → signed GCS URLs

### Breaking Changes
- Navigation parameters changed
- API endpoints completely different
- Data structure changed in state management
- Purchase flow simplified

## Backend Requirements

Ensure backend has:
- ✅ Courses API with slug-based fetching
- ✅ Documents API with course filtering
- ✅ Videos API with course filtering
- ✅ Purchases API with status checking
- ✅ Signed URL generation for GCS
- ✅ JWT authentication
- ✅ CORS enabled for mobile app domain

## Deployment

### Testing
1. Install dependencies: `npm install`
2. Start Expo: `npx expo start`
3. Scan QR code with Expo Go app
4. Test all user flows

### Building APK
```bash
# Install EAS CLI
npm install -g eas-cli

# Login to Expo
eas login

# Build Android APK
eas build --platform android --profile preview
```

### Publishing
```bash
# Publish to Expo
expo publish

# Or build standalone app
eas build --platform android --profile production
```

## Support

For issues or questions:
- Check backend API logs in Cloud Run
- Review mobile app console logs
- Verify JWT token in AsyncStorage
- Check network requests in browser DevTools
- Test API endpoints with Postman

---

**Last Updated**: December 2024
**Version**: 2.0.0
**Backend URL**: https://backend-1069994128916.us-central1.run.app
