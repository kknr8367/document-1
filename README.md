# 🎓 GARUDA EXAMS - Deployment Ready

## 📁 Project Structure

```
document-1/
├── admin-ui/          # Admin Dashboard (HTML/CSS/JS)
├── backend/           # Node.js API Server
├── mobile-app/        # React Native Mobile App
├── DEPLOY-CHECKLIST.txt    # ⭐ START HERE - Step-by-step checklist
├── SUPABASE-SETUP.md       # Database setup instructions
├── DEPLOY-NOW.md           # Detailed deployment guide
└── deploy-windows.bat      # Windows deployment script
```

## 🚀 Quick Start (3 Steps)

### Step 1: Setup Database (5 mins)
1. Open [SUPABASE-SETUP.md](SUPABASE-SETUP.md)
2. Copy the SQL script
3. Run in Supabase SQL Editor

### Step 2: Deploy Backend (15 mins)
```cmd
deploy-windows.bat
```

### Step 3: Update Frontend
- Update `mobile-app/src/services/api.js` with backend URL
- Update `admin-ui/index.html` (line ~1450) with backend URL

## 📋 What You Need

**Before deploying:**
- [ ] Supabase account (free tier is fine)
- [ ] Google Cloud account
- [ ] Google Cloud SDK installed

**Get Started:** Open [DEPLOY-CHECKLIST.txt](DEPLOY-CHECKLIST.txt) and follow each step!

## 🔑 Key Features

- **5 Course Categories**: SAINIK, RMS, NAVODAYA, BEGINNER LEVEL, TEST PAPERS
- **Video Support**: Upload and stream videos (not downloadable)
- **PDF Documents**: Preview, purchase, and download
- **OTP Authentication**: 60-day sessions for users
- **Admin Dashboard**: Manage courses, products, orders, and users

## 📞 Admin Login

After deployment:
- Email: `admin@garudaexams.com`
- Password: `Admin@123`

⚠️ Change password after first login!

## 🆘 Need Help?

1. Follow [DEPLOY-CHECKLIST.txt](DEPLOY-CHECKLIST.txt) - simple step-by-step
2. Read [DEPLOY-NOW.md](DEPLOY-NOW.md) - detailed guide
3. Check logs: `gcloud run services logs read pdf-platform-backend`

---

**Total Deployment Time**: ~45 minutes
**Start Here**: [DEPLOY-CHECKLIST.txt](DEPLOY-CHECKLIST.txt) ⭐
# document-1
