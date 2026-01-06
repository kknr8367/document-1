-- ============================================
-- UPDATE ADMIN PASSWORD FOR LOGIN
-- Run this in Supabase SQL Editor
-- ============================================

-- Option 1: Set password to 'password' (simple and easy to remember)
UPDATE users 
SET password_hash = '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'
WHERE email = 'admin@garudaexams.com' AND role = 'admin';

-- Then login at: https://pdf-platform-admin-ui-15713977719.us-central1.run.app/login.html
-- Email: admin@garudaexams.com
-- Password: password

-- ============================================
-- Option 2: Set password to 'Admin@123' (if you prefer the original)
-- Uncomment the lines below to use this option instead:
-- ============================================

-- UPDATE users 
-- SET password_hash = '$2a$10$8VqxPl3BXzKZnZfGmX8l5OZxLWQF8Y3XZ8r0Y8lXGVQvZYJvJJXNm'
-- WHERE email = 'admin@garudaexams.com' AND role = 'admin';

-- Then login with:
-- Email: admin@garudaexams.com
-- Password: Admin@123

-- ============================================
-- VERIFY THE UPDATE
-- ============================================
SELECT 
    id, 
    email, 
    full_name, 
    role, 
    created_at,
    CASE 
        WHEN password_hash = '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi' THEN 'Password: password'
        WHEN password_hash = '$2a$10$8VqxPl3BXzKZnZfGmX8l5OZxLWQF8Y3XZ8r0Y8lXGVQvZYJvJJXNm' THEN 'Password: Admin@123'
        ELSE 'Password: unknown'
    END as password_status
FROM users 
WHERE role = 'admin';
