# GARUDA EXAMS - Complete Course System Deployment Guide

## 🎯 What Changed

This is a complete production-ready course system with:
- ✅ 5 Course categories (SAINIK, RMS, NAVODAYA, Beginner Level, Previous Tests)
- ✅ Documents and Videos for each course
- ✅ Cloud storage with signed URLs (secure access)
- ✅ Purchase system with permanent access
- ✅ Payment gateway integration
- ✅ Admin upload functionality
- ✅ Mobile app with locked/unlocked states

## 📊 New Database Schema

**Run this in Supabase SQL Editor:**
```bash
backend/database-schema-complete-v3.sql
```

This creates:
- `courses` table (5 main categories)
- `documents` table (PDF files)
- `videos` table (Video files)
- `purchases` table (user purchases for permanent access)
- `orders` and `order_items` tables (payment tracking)

## 🔧 Backend Changes

### New Controllers
- `course.controller.js` - Manage courses
- `document.controller.js` - Handle documents with signed URLs
- `video.controller.js` - Handle videos with streaming URLs
- `purchase.controller.js` - Track user purchases
- `payment-enhanced.controller.js` - Enhanced payment flow

### New Routes
```
/api/courses - Course management
/api/documents - Document operations
/api/videos - Video operations
/api/purchases - Purchase tracking
/api/payment-v2 - Enhanced payment flow
```

### Enhanced Storage Service
- Uploads to: `courses/{COURSE}/documents/` or `courses/{COURSE}/videos/`
- Generates time-limited signed URLs
- No public access to files
- Automatic cleanup

## 🚀 Deployment Steps

### 1. Update Database
```bash
# Go to: https://app.supabase.com/project/YOUR_PROJECT/sql
# Copy and run: backend/database-schema-complete-v3.sql
```

### 2. Redeploy Backend
```bash
cd backend
# Backend is already deployed, changes will take effect on next deployment
# Or redeploy now:
gcloud run deploy pdf-platform-backend \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --memory 2Gi \
  --cpu 2 \
  --timeout 300 \
  --project=kamal-test-322704
```

### 3. Configure Environment Variables
Add these to Cloud Run service:
```
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_anon_key
JWT_SECRET=your_jwt_secret
RAZORPAY_KEY_ID=your_razorpay_key
RAZORPAY_KEY_SECRET=your_razorpay_secret
GCS_BUCKET_NAME=document-8367
GCP_PROJECT_ID=kamal-test-322704
NODE_ENV=production
```

### 4. Test APIs

#### Get Courses
```bash
curl https://YOUR_BACKEND_URL/api/courses
```

#### Upload Document (Admin)
```bash
curl -X POST https://YOUR_BACKEND_URL/api/documents \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -F "file=@document.pdf" \
  -F "course_id=COURSE_UUID" \
  -F "title=Sample Document" \
  -F "price=99.00"
```

#### Get Documents by Course
```bash
curl https://YOUR_BACKEND_URL/api/documents/course/sainik
```

#### Purchase Content
```bash
# 1. Create order
curl -X POST https://YOUR_BACKEND_URL/api/payment-v2/create-order \
  -H "Authorization: Bearer USER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "items": [
      {"content_id": "DOC_UUID", "content_type": "DOCUMENT"}
    ]
  }'

# 2. Verify payment
curl -X POST https://YOUR_BACKEND_URL/api/payment-v2/verify \
  -H "Authorization: Bearer USER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "order_id": "ORDER_UUID",
    "razorpay_payment_id": "pay_xxx",
    "razorpay_signature": "xxx"
  }'
```

#### Access Purchased Content
```bash
# Get signed URL for document
curl https://YOUR_BACKEND_URL/api/documents/DOC_UUID/access \
  -H "Authorization: Bearer USER_TOKEN"

# Get stream URL for video
curl https://YOUR_BACKEND_URL/api/videos/VIDEO_UUID/stream \
  -H "Authorization: Bearer USER_TOKEN"
```

## 📱 Mobile App Integration

### Update API Base URL
Update `mobile-app/src/services/api.js`:
```javascript
const API_URL = 'https://pdf-platform-backend-15713977719.us-central1.run.app/api';
```

### New API Functions Needed
```javascript
// Get courses
export const getCourses = async () => {
  const response = await api.get('/courses');
  return response.data;
};

// Get documents by course
export const getDocumentsByCourse = async (slug) => {
  const response = await api.get(`/documents/course/${slug}`);
  return response.data;
};

// Get videos by course
export const getVideosByCourse = async (slug) => {
  const response = await api.get(`/videos/course/${slug}`);
  return response.data;
};

// Create purchase order
export const createPurchaseOrder = async (items) => {
  const response = await api.post('/payment-v2/create-order', { items });
  return response.data;
};

// Verify payment
export const verifyPayment = async (paymentData) => {
  const response = await api.post('/payment-v2/verify', paymentData);
  return response.data;
};

// Get document access URL
export const getDocumentAccessUrl = async (documentId) => {
  const response = await api.get(`/documents/${documentId}/access`);
  return response.data;
};

// Get video stream URL
export const getVideoStreamUrl = async (videoId) => {
  const response = await api.get(`/videos/${videoId}/stream`);
  return response.data;
};

// Get user purchases
export const getUserPurchases = async () => {
  const response = await api.get('/purchases/my-purchases');
  return response.data;
};
```

## 🎨 Admin UI

The admin dashboard now includes:
- **Course Management** - View all courses
- **Upload Documents** - Upload PDFs to specific courses
- **Upload Videos** - Upload videos to specific courses
- **View Purchases** - Track all user purchases
- **Analytics** - Revenue and purchase statistics

## 🔐 Security Features

1. **Signed URLs** - All files use time-limited signed URLs
2. **Purchase Verification** - Content only accessible after purchase
3. **Admin Authentication** - Only admins can upload content
4. **Cloud Storage** - Files stored in private GCP bucket
5. **JWT Tokens** - Secure authentication

## 📊 Course Hierarchy

```
courses/
├─ SAINIK/
│   ├─ documents/
│   │   └─ file1.pdf
│   └─ videos/
│       └─ video1.mp4
├─ RMS/
│   ├─ documents/
│   └─ videos/
├─ NAVODAYA/
│   ├─ documents/
│   └─ videos/
├─ Beginner-Level/
│   ├─ documents/
│   └─ videos/
└─ Previous-Tests/
    ├─ documents/
    └─ videos/
```

## 🎯 User Flow

1. User browses courses
2. Selects course (SAINIK, RMS, etc.)
3. Views documents/videos (locked state)
4. Clicks "Purchase"
5. Payment gateway (Razorpay)
6. Payment successful → Content unlocked
7. Access document/video with signed URL
8. Content remains accessible forever

## 🔧 Troubleshooting

### Files not uploading
- Check GCP bucket exists: `document-8367`
- Verify Cloud Run has storage permissions
- Check file size limits (1GB max)

### Signed URLs not working
- Verify GCP credentials in Cloud Run
- Check bucket permissions
- Ensure files exist in storage

### Purchases not working
- Run database schema v3
- Check trigger: `create_purchase_from_order`
- Verify order status updates to 'completed'

## 📝 Next Steps

1. Deploy updated backend
2. Run database migration
3. Test file upload
4. Test purchase flow
5. Update mobile app with new APIs
6. Test complete user journey
7. Configure payment gateway
8. Add video thumbnails
9. Implement video player in mobile app
10. Add download tracking

## 🌐 URLs

- **Backend**: https://pdf-platform-backend-15713977719.us-central1.run.app
- **Admin UI**: https://pdf-platform-admin-ui-15713977719.us-central1.run.app
- **Supabase**: https://app.supabase.com/project/gjbmhkdptfmoackhloyp

## 📞 Support

For issues or questions, check:
1. Cloud Run logs
2. Supabase database
3. GCP Storage console
4. API response errors
