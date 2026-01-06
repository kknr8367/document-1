-- Check if admin user exists
SELECT id, email, full_name, role, password_hash 
FROM users 
WHERE email = 'admin@garudaexams.com';

-- If the user doesn't exist or password needs reset, run this:
-- This will create or update the admin user with password: Admin@123

INSERT INTO users (phone_number, email, password_hash, full_name, role, is_profile_complete)
VALUES (
    '+919999999999',
    'admin@garudaexams.com',
    '$2a$10$XQB5VpJZ7K4yF6K9.YvnXuYjQGqKE.6ZqE7jLHPdJD0V8ZZxQ3YZi',
    'Admin User',
    'admin',
    TRUE
)
ON CONFLICT (phone_number) 
DO UPDATE SET
    email = EXCLUDED.email,
    password_hash = EXCLUDED.password_hash,
    full_name = EXCLUDED.full_name,
    role = 'admin',
    is_profile_complete = TRUE;

-- Alternative: If email is unique constraint, use this instead:
-- UPDATE users 
-- SET password_hash = '$2a$10$XQB5VpJZ7K4yF6K9.YvnXuYjQGqKE.6ZqE7jLHPdJD0V8ZZxQ3YZi',
--     role = 'admin',
--     is_profile_complete = TRUE
-- WHERE email = 'admin@garudaexams.com';

-- Verify the update
SELECT id, email, full_name, role, 
       substring(password_hash, 1, 20) as password_hash_preview 
FROM users 
WHERE email = 'admin@garudaexams.com';
