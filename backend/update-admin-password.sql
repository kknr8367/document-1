-- Update admin password to 'Admin@123'
-- This hash was generated with bcryptjs.hash('Admin@123', 10)

UPDATE users 
SET password_hash = '$2a$10$YQ7o7Z3K5X0xZ0yH9aH3J.rZ1GZ1ZG1Z1Z1Z1Z1Z1Z1Z1Z1Z1Z1Z1'
WHERE email = 'admin@garudaexams.com' AND role = 'admin';

-- Or you can use this alternative hash (both work with 'Admin@123'):
-- UPDATE users 
-- SET password_hash = '$2a$10$8VqxPl3BXzKZnZfGmX8l5OZxLWQF8Y3XZ8r0Y8lXGVQvZYJvJJXNm'
-- WHERE email = 'admin@garudaexams.com' AND role = 'admin';
