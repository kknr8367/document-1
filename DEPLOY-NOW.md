# 🚀 QUICK DEPLOYMENT GUIDE

## Step 1: Setup Supabase Database (5 minutes)

### 1.1 Go to Supabase Dashboard
Visit: https://app.supabase.com/project/gjbmhkdptfmoackhloyp/sql

### 1.2 Run the Database Schema
1. Open the SQL Editor in Supabase
2. Copy the ENTIRE content from: `backend/database-schema-v2.sql`
3. Paste it into the SQL Editor
4. Click "Run" button

This will create:
- ✅ Users table with OTP authentication
- ✅ 5 Course modules (SAINIK, RMS, NAVODAYA, BEGINNER LEVEL, TEST PAPERS)
- ✅ Products table (supports PDFs and Videos)
- ✅ Orders and purchases tracking
- ✅ Admin user (email: admin@garudaexams.com, password: Admin@123)

### 1.3 Verify Database Setup
Run this query in Supabase to verify:
```sql
SELECT * FROM modules;
-- Should return 5 rows
```

---

## Step 2: Deploy Backend to Google Cloud Run (10 minutes)

### Option A: Using Windows (Recommended for Windows users)

1. **Install Google Cloud SDK** (if not installed)
   - Download: https://cloud.google.com/sdk/docs/install
   - Run the installer
   - Restart your terminal

2. **Authenticate with Google Cloud**
   ```cmd
   gcloud auth login
   ```

3. **Run the deployment script**
   ```cmd
   cd C:\Users\Kamal\Downloads\document-1
   deploy-windows.bat
   ```

### Option B: Using Git Bash/Linux

1. **Install Google Cloud SDK**
   ```bash
   # Follow: https://cloud.google.com/sdk/docs/install
   ```

2. **Make script executable and run**
   ```bash
   cd /c/Users/Kamal/Downloads/document-1
   chmod +x deploy-quick.sh
   ./deploy-quick.sh
   ```

### Option C: Manual Deployment

```bash
# 1. Set project
gcloud config set project kamal-test-322704

# 2. Navigate to backend
cd backend

# 3. Deploy to Cloud Run
gcloud run deploy pdf-platform-backend \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --memory 2Gi \
  --cpu 2 \
  --timeout 300 \
  --port 8080 \
  --set-env-vars "NODE_ENV=production,PORT=8080"
```

### 2.1 Set Required Environment Variables

After deployment, set the JWT_SECRET:

```bash
# Generate a strong secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Create secret in Google Secret Manager
echo "YOUR_GENERATED_SECRET" | gcloud secrets create jwt-secret --data-file=-

# Update Cloud Run service
gcloud run services update pdf-platform-backend \
  --region us-central1 \
  --set-secrets JWT_SECRET=jwt-secret:latest
```

### 2.2 Get Your Backend URL

After deployment completes, you'll see:
```
Service URL: https://pdf-platform-backend-XXXXX.run.app
```

**Copy this URL** - you'll need it for Step 3!

---

## Step 3: Update Frontend Configuration (2 minutes)

### 3.1 Update Mobile App

Edit: `mobile-app/src/services/api.js`
```javascript
const API_URL = 'https://pdf-platform-backend-XXXXX.run.app/api';
```

### 3.2 Update Admin UI

Edit: `admin-ui/index.html`
Find the line (around line 1450):
```javascript
const API_URL = 'https://pdf-platform-backend-XXXXX.run.app/api';
```

---

## Step 4: Test the Deployment (2 minutes)

### 4.1 Test Backend API
```bash
# Get courses/modules
curl https://YOUR-BACKEND-URL/api/modules

# Should return JSON with 5 courses
```

### 4.2 Test Admin Login
1. Open admin-ui/index.html in browser
2. Login with:
   - Email: admin@garudaexams.com
   - Password: Admin@123

### 4.3 Test Mobile App
```bash
cd mobile-app
npm start
```
Press 'w' to open in browser

---

## 🔒 Production Security Setup (IMPORTANT!)

### Set SMS API Key (for OTP)
```bash
# Create SMS secret
echo "YOUR_MSG91_API_KEY" | gcloud secrets create sms-api-key --data-file=-

# Update service
gcloud run services update pdf-platform-backend \
  --region us-central1 \
  --set-secrets SMS_API_KEY=sms-api-key:latest
```

### Change Admin Password
1. Login to admin-ui
2. Go to Settings
3. Change password from default

---

## 📋 Deployment Checklist

- [ ] Supabase database schema executed successfully
- [ ] Backend deployed to Cloud Run
- [ ] JWT_SECRET set in Cloud Run
- [ ] SMS_API_KEY set for OTP (optional for development)
- [ ] Mobile app updated with backend URL
- [ ] Admin UI updated with backend URL
- [ ] Admin login works
- [ ] Mobile app connects to backend

---

## 🐛 Troubleshooting

### Error: "gcloud: command not found"
- Install Google Cloud SDK: https://cloud.google.com/sdk/docs/install
- Restart terminal after installation

### Error: "Permission denied"
- Run: `gcloud auth login`
- Select your Google account

### Backend returns 500 error
- Check logs: `gcloud run services logs read pdf-platform-backend --region us-central1`
- Verify JWT_SECRET is set
- Check Supabase credentials in .env

### Mobile app shows "Network Error"
- Verify backend URL in `mobile-app/src/services/api.js`
- Check backend is running: `curl YOUR_BACKEND_URL/api/modules`

### OTP not received
- SMS_API_KEY needs to be set
- For development, OTP is logged in Cloud Run logs
- Check logs: `gcloud run services logs read pdf-platform-backend`

---

## 📊 Monitor Your Deployment

### View Logs
```bash
gcloud run services logs read pdf-platform-backend \
  --region us-central1 \
  --limit 50
```

### Check Service Status
```bash
gcloud run services describe pdf-platform-backend \
  --region us-central1 \
  --format="value(status.url,status.conditions)"
```

### Update Environment Variables
```bash
gcloud run services update pdf-platform-backend \
  --region us-central1 \
  --set-env-vars "NEW_VAR=value"
```

---

## 🎯 Next Steps

1. **Configure SMS**: Set up MSG91 for OTP delivery
2. **Upload Content**: Use admin-ui to upload PDFs and videos
3. **Test Purchases**: Add products and test the purchase flow
4. **Deploy Mobile App**: Build and submit to app stores
5. **Setup Monitoring**: Enable Cloud Run monitoring

---

## 📞 Support

If you encounter issues:
1. Check the logs: `gcloud run services logs read pdf-platform-backend`
2. Verify database connection in Supabase
3. Ensure all secrets are set correctly

Deployment should take ~15-20 minutes total!
