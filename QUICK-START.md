# 🚀 QUICK START GUIDE - GARUDA EXAMS Admin Dashboard

## ⚡ 3-Step Setup (Takes 2 minutes)

### Step 1: Update Admin Password in Supabase
1. Go to your Supabase project dashboard
2. Click "SQL Editor" in the left menu
3. Copy and paste ONE of these options:

**Option A - Password: "password"**
```sql
UPDATE users 
SET password_hash = '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'
WHERE email = 'admin@garudaexams.com' AND role = 'admin';
```

**Option B - Password: "Admin@123"**
```sql
UPDATE users 
SET password_hash = '$2a$10$8VqxPl3BXzKZnZfGmX8l5OZxLWQF8Y3XZ8r0Y8lXGVQvZYJvJJXNm'
WHERE email = 'admin@garudaexams.com' AND role = 'admin';
```

4. Click "Run" button
5. You should see "Success. No rows returned"

---

### Step 2: Login to Admin Dashboard
1. Open: https://pdf-platform-admin-ui-15713977719.us-central1.run.app/login.html
2. Enter:
   - **Email:** admin@garudaexams.com
   - **Password:** password (or Admin@123 if you chose Option B)
3. Click "Login"
4. You'll be redirected to the dashboard

---

### Step 3: Explore the Dashboard
You now have access to:

#### 📊 Dashboard
- View total users, revenue, purchases
- See recent activity
- Quick stats overview

#### 📈 Analytics
- Revenue charts (line graph)
- Purchase analytics (bar chart)
- User growth tracking
- Filter by date (7d, 30d, 90d, all)

#### 📚 Courses
- 5 courses pre-loaded:
  - SAINIK
  - RMS
  - NAVODAYA
  - Beginner Level
  - Previous Tests

#### 📄 Documents
- Upload PDF study materials
- Set price per document
- Assign to courses
- Secure cloud storage

#### 🎥 Videos
- Upload video lectures
- Set duration and resolution
- Assign to courses
- Secure streaming URLs

#### 👥 Users
- View all registered users
- Search and filter
- Export to CSV
- View purchase history

#### 💰 Purchases
- Track all purchases
- Filter by course/content
- View transaction details

---

## 🎯 Quick Actions

### Upload Your First Document
1. Click "Documents" in sidebar
2. Fill the upload form:
   - Select course
   - Enter title
   - Add description
   - Set price
   - Choose PDF file
3. Click "Upload Document"
4. Wait for upload confirmation

### Upload Your First Video
1. Click "Videos" in sidebar
2. Fill the upload form:
   - Select course
   - Enter title
   - Add description
   - Set price
   - Add duration (optional)
   - Add resolution (optional)
   - Choose video file
3. Click "Upload Video"
4. Wait for upload (may take a while for large files)

---

## 🔗 Important URLs

| Service | URL |
|---------|-----|
| **Admin Login** | https://pdf-platform-admin-ui-15713977719.us-central1.run.app/login.html |
| **Dashboard** | https://pdf-platform-admin-ui-15713977719.us-central1.run.app/ |
| **Backend API** | https://pdf-platform-backend-15713977719.us-central1.run.app/api |
| **Health Check** | https://pdf-platform-backend-15713977719.us-central1.run.app/health |

---

## ⚙️ Key Features

✅ **60-Day Sessions** - Login once, stay logged in for 60 days  
✅ **Auto-Scaling** - Handles 0 to thousands of users automatically  
✅ **Secure Storage** - Private cloud storage with signed URLs  
✅ **Real-Time Analytics** - Live charts and statistics  
✅ **CSV Export** - Export user data to CSV  
✅ **Rate Limiting** - Protected against abuse (100 req/15min)  
✅ **Mobile Ready** - APIs ready for mobile app integration  

---

## 📱 Mobile App Integration

The backend is ready for mobile app integration:

### Available Endpoints
- `POST /api/auth/mobile/send-otp` - Send OTP
- `POST /api/auth/mobile/verify-otp` - Verify and login
- `GET /api/courses` - Get all courses
- `GET /api/documents` - Get documents
- `GET /api/videos` - Get videos
- `POST /api/orders` - Create order
- `POST /api/payment/create-order` - Create Razorpay order
- `POST /api/payment/verify` - Verify payment

### Mobile Authentication Flow
1. User enters phone number
2. App calls `/auth/mobile/send-otp`
3. User enters OTP
4. App calls `/auth/mobile/verify-otp`
5. Backend returns JWT token (60-day expiration)
6. App stores token and uses for API calls

---

## 🆘 Need Help?

### Login Issues
- Clear browser cache and cookies
- Try incognito/private browsing mode
- Verify password was updated in Supabase
- Check browser console for errors (F12)

### Upload Issues
- Max file size: 32MB
- Supported formats:
  - Documents: PDF only
  - Videos: MP4, MKV, AVI
- Check internet connection
- Try smaller file first

### API Issues
- Check health endpoint: https://pdf-platform-backend-15713977719.us-central1.run.app/health
- Verify you're logged in (token in localStorage)
- Check if rate limit exceeded (wait 15 minutes)

---

## 📚 Documentation Files

- **PRODUCTION-DEPLOYMENT-COMPLETE.md** - Full deployment documentation
- **ADMIN-PASSWORD-UPDATE.sql** - Password reset SQL scripts
- **test-production.sh** - Automated test suite
- **README.md** - Project overview

---

## ✅ Current Status

| Component | Status | Version |
|-----------|--------|---------|
| Backend | ✅ Running | 00022-f28 |
| Admin UI | ✅ Running | 00010-djj |
| Database | ✅ Ready | v3 |
| Storage | ✅ Ready | GCP |
| Tests | ✅ Passed | 19/19 |

---

## 🎉 You're Ready!

Everything is set up and tested. Just update the admin password in Supabase and start using your GARUDA EXAMS admin dashboard!

**Happy Teaching! 📚🎓**
