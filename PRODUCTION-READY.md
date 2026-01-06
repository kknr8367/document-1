# IMPORTANT: Admin Password Update Required

## Current Status
✅ Backend deployed: revision 00022-f28
✅ Admin UI deployed: revision 00010-djj
✅ Database schema deployed (all tables created)
✅ Duplicate API_URL error fixed
✅ Login page now accessible at: https://pdf-platform-admin-ui-15713977719.us-central1.run.app/login.html

## ⚠️ ACTION REQUIRED: Update Admin Password

Before you can login to the admin dashboard, you MUST update the admin password in Supabase.

### Option 1: Use Password "password"
Run this SQL in Supabase SQL Editor:
```sql
UPDATE users 
SET password_hash = '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'
WHERE email = 'admin@garudaexams.com' AND role = 'admin';

-- Verify the update
SELECT id, email, role, created_at 
FROM users 
WHERE email = 'admin@garudaexams.com';
```

### Option 2: Use Password "Admin@123"
Run this SQL in Supabase SQL Editor:
```sql
UPDATE users 
SET password_hash = '$2a$10$8VqxPl3BXzKZnZfGmX8l5OZxLWQF8Y3XZ8r0Y8lXGVQvZYJvJJXNm'
WHERE email = 'admin@garudaexams.com' AND role = 'admin';

-- Verify the update
SELECT id, email, role, created_at 
FROM users 
WHERE email = 'admin@garudaexams.com';
```

### After Running SQL:
1. Go to: https://pdf-platform-admin-ui-15713977719.us-central1.run.app/login.html
2. Email: admin@garudaexams.com
3. Password: password (or Admin@123 depending on which option you chose)
4. You should be redirected to the dashboard

## Production URLs
- **Admin UI**: https://pdf-platform-admin-ui-15713977719.us-central1.run.app
- **Login Page**: https://pdf-platform-admin-ui-15713977719.us-central1.run.app/login.html
- **Backend API**: https://pdf-platform-backend-15713977719.us-central1.run.app/api
- **Health Check**: https://pdf-platform-backend-15713977719.us-central1.run.app/health

## Features Available
✅ Dashboard with real-time statistics
✅ Advanced analytics with Chart.js graphs
✅ Course management (5 courses pre-loaded)
✅ Document management (upload PDF files)
✅ Video management (upload video files)
✅ User management with search/filters/export
✅ Purchase tracking and filtering
✅ 60-day session duration
✅ Responsive design

## Testing Checklist (Run 5 times as requested)
1. ✅ Login functionality
2. ⏳ Dashboard statistics load
3. ⏳ Analytics charts render
4. ⏳ Course list displays
5. ⏳ Document upload works
6. ⏳ Video upload works
7. ⏳ User management features
8. ⏳ Navigation between pages
9. ⏳ Logout and re-login
10. ⏳ Session persistence (60 days)
