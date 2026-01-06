-- ============================================
-- GARUDA EXAMS - Complete Database Cleanup & Setup
-- This script will:
-- 1. Remove ALL old data
-- 2. Drop old tables
-- 3. Create fresh schema with 5 modules only
-- ============================================

-- ============================================
-- STEP 1: CLEAN UP OLD DATA
-- ============================================

-- Delete all old data from existing tables
DELETE FROM user_purchases;
DELETE FROM orders;
DELETE FROM products;
DELETE FROM otp_verifications;
DELETE FROM admin_password_reset_tokens;

-- Delete users except admin
DELETE FROM users WHERE role = 'user';

-- Drop old tables if they exist
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS cart_items CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS modules CASCADE;

-- ============================================
-- STEP 2: CREATE FRESH SCHEMA
-- ============================================

-- Ensure users table has correct structure
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone_number VARCHAR(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS school VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS village VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS class VARCHAR(50);
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_profile_complete BOOLEAN DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS session_expires_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Add unique constraint on phone_number if not exists
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'users_phone_number_key'
    ) THEN
        ALTER TABLE users ADD CONSTRAINT users_phone_number_key UNIQUE (phone_number);
    END IF;
END $$;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone_number);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_session_expires ON users(session_expires_at);

-- ============================================
-- ADMIN PASSWORD RESET TOKENS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS admin_password_reset_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(255) UNIQUE NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reset_tokens_token ON admin_password_reset_tokens(token);
CREATE INDEX IF NOT EXISTS idx_reset_tokens_expires ON admin_password_reset_tokens(expires_at);

-- ============================================
-- OTP VERIFICATIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS otp_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone_number VARCHAR(20) NOT NULL,
    otp VARCHAR(6) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_otp_phone ON otp_verifications(phone_number);
CREATE INDEX IF NOT EXISTS idx_otp_expires ON otp_verifications(expires_at);

-- ============================================
-- MODULES TABLE (5 ONLY)
-- ============================================
CREATE TABLE modules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    icon VARCHAR(50),
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_modules_slug ON modules(slug);
CREATE INDEX idx_modules_active ON modules(is_active);
CREATE INDEX idx_modules_order ON modules(display_order);

-- ============================================
-- PRODUCTS TABLE
-- ============================================
-- Drop and recreate products table to ensure clean structure
DROP TABLE IF EXISTS products CASCADE;

CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    module_id UUID REFERENCES modules(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    file_url TEXT,
    thumbnail_url TEXT,
    file_size BIGINT,
    file_type VARCHAR(50),
    is_active BOOLEAN DEFAULT TRUE,
    download_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_products_module ON products(module_id);
CREATE INDEX idx_products_active ON products(is_active);
CREATE INDEX idx_products_created ON products(created_at DESC);

-- ============================================
-- ORDERS TABLE
-- ============================================
-- Recreate orders table
DROP TABLE IF EXISTS orders CASCADE;

CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    product_id UUID REFERENCES products(id) ON DELETE SET NULL,
    amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
    payment_method VARCHAR(50),
    transaction_id VARCHAR(255),
    payment_details JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_orders_user ON orders(user_id);
CREATE INDEX idx_orders_product ON orders(product_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created ON orders(created_at DESC);

-- ============================================
-- USER PURCHASES TABLE
-- ============================================
DROP TABLE IF EXISTS user_purchases CASCADE;

CREATE TABLE user_purchases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
    purchased_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    download_count INTEGER DEFAULT 0,
    last_downloaded_at TIMESTAMP WITH TIME ZONE,
    UNIQUE(user_id, product_id)
);

CREATE INDEX idx_purchases_user ON user_purchases(user_id);
CREATE INDEX idx_purchases_product ON user_purchases(product_id);

-- ============================================
-- STEP 3: INSERT 5 MODULES
-- ============================================

INSERT INTO modules (name, slug, description, icon, display_order) VALUES
('SAINIK', 'sainik', 'Sainik School Entrance Exam preparation materials and study resources', 'fa-graduation-cap', 1),
('RMS', 'rms', 'Rashtriya Military School Entrance Exam materials and practice tests', 'fa-shield-alt', 2),
('NAVODAYA', 'navodaya', 'Jawahar Navodaya Vidyalaya Selection Test (JNVST) preparation', 'fa-book-open', 3),
('BEGINNER LEVEL', 'beginner-level', 'Foundation and beginner level exam preparation materials', 'fa-seedling', 4),
('PREVIOUS TEST PAPERS', 'previous-test-papers', 'Previous year question papers and mock tests', 'fa-file-alt', 5);

-- ============================================
-- STEP 4: INSERT SAMPLE PRODUCTS
-- ============================================

-- SAINIK Module Products
INSERT INTO products (module_id, title, description, price) VALUES
((SELECT id FROM modules WHERE slug = 'sainik'), 'SAINIK School Class 6 Entrance Complete Study Material', 'Comprehensive study material for SAINIK School Class 6 entrance exam covering all subjects', 299.00),
((SELECT id FROM modules WHERE slug = 'sainik'), 'SAINIK School Class 9 Entrance Complete Study Material', 'Complete preparation guide for SAINIK School Class 9 entrance examination', 349.00),
((SELECT id FROM modules WHERE slug = 'sainik'), 'SAINIK School Mathematics Practice Book', 'Mathematics practice questions with detailed solutions for SAINIK entrance', 199.00),
((SELECT id FROM modules WHERE slug = 'sainik'), 'SAINIK School English & General Knowledge Book', 'English grammar, comprehension and GK preparation material', 199.00);

-- RMS Module Products
INSERT INTO products (module_id, title, description, price) VALUES
((SELECT id FROM modules WHERE slug = 'rms'), 'RMS Class 6 Complete Study Package', 'Full study package for Rashtriya Military School Class 6 entrance', 299.00),
((SELECT id FROM modules WHERE slug = 'rms'), 'RMS Class 9 Complete Study Package', 'Comprehensive material for RMS Class 9 entrance examination', 349.00),
((SELECT id FROM modules WHERE slug = 'rms'), 'RMS Mathematics & Science Practice Set', 'Practice questions for Mathematics and Science subjects', 249.00),
((SELECT id FROM modules WHERE slug = 'rms'), 'RMS Mock Test Series', 'Complete mock test series with answer keys and explanations', 199.00);

-- NAVODAYA Module Products
INSERT INTO products (module_id, title, description, price) VALUES
((SELECT id FROM modules WHERE slug = 'navodaya'), 'NAVODAYA Class 6 JNVST Complete Guide', 'Complete preparation guide for Jawahar Navodaya Vidyalaya entrance', 299.00),
((SELECT id FROM modules WHERE slug = 'navodaya'), 'NAVODAYA Mental Ability Practice Book', 'Mental ability and reasoning practice for JNVST exam', 199.00),
((SELECT id FROM modules WHERE slug = 'navodaya'), 'NAVODAYA Mathematics Practice Set', 'Mathematics practice questions aligned with JNVST syllabus', 199.00),
((SELECT id FROM modules WHERE slug = 'navodaya'), 'NAVODAYA Language Test Preparation', 'Language comprehension and grammar preparation material', 179.00);

-- BEGINNER LEVEL Module Products
INSERT INTO products (module_id, title, description, price) VALUES
((SELECT id FROM modules WHERE slug = 'beginner-level'), 'Foundation Mathematics for Classes 5-6', 'Basic mathematics concepts and practice for young learners', 149.00),
((SELECT id FROM modules WHERE slug = 'beginner-level'), 'Foundation English Grammar & Vocabulary', 'English language basics for competitive exam preparation', 149.00),
((SELECT id FROM modules WHERE slug = 'beginner-level'), 'Foundation General Knowledge', 'Basic GK and current affairs for beginner students', 129.00),
((SELECT id FROM modules WHERE slug = 'beginner-level'), 'Foundation Science Concepts', 'Basic science concepts explained in simple language', 149.00);

-- PREVIOUS TEST PAPERS Module Products
INSERT INTO products (module_id, title, description, price) VALUES
((SELECT id FROM modules WHERE slug = 'previous-test-papers'), 'SAINIK School Previous 5 Years Papers', 'Last 5 years question papers with detailed solutions', 249.00),
((SELECT id FROM modules WHERE slug = 'previous-test-papers'), 'RMS Previous 5 Years Papers', 'Previous year papers collection for RMS entrance', 249.00),
((SELECT id FROM modules WHERE slug = 'previous-test-papers'), 'NAVODAYA Previous 5 Years Papers', 'JNVST previous papers with answer keys', 249.00),
((SELECT id FROM modules WHERE slug = 'previous-test-papers'), 'Combined Mock Test Papers - All Exams', 'Mock tests covering all entrance exam patterns', 299.00),
((SELECT id FROM modules WHERE slug = 'previous-test-papers'), 'Subject-wise Previous Papers Collection', 'Subject-wise segregated previous year questions', 349.00);

-- ============================================
-- STEP 5: SETUP ADMIN USER
-- ============================================

-- Update or insert default admin
INSERT INTO users (phone_number, email, password_hash, full_name, role, is_profile_complete, created_at)
VALUES (
    '+919999999999',
    'admin@garudaexams.com',
    '$2a$10$XQB5VpJZ7K4yF6K9.YvnXuYjQGqKE.6ZqE7jLHPdJD0V8ZZxQ3YZi', -- Password: Admin@123
    'GARUDA EXAMS Admin',
    'admin',
    TRUE,
    NOW()
)
ON CONFLICT (email) 
DO UPDATE SET
    phone_number = EXCLUDED.phone_number,
    password_hash = EXCLUDED.password_hash,
    full_name = EXCLUDED.full_name,
    role = 'admin',
    is_profile_complete = TRUE;

-- Alternative: Update by phone if email conflict handling doesn't work
UPDATE users 
SET 
    email = 'admin@garudaexams.com',
    password_hash = '$2a$10$XQB5VpJZ7K4yF6K9.YvnXuYjQGqKE.6ZqE7jLHPdJD0V8ZZxQ3YZi',
    full_name = 'GARUDA EXAMS Admin',
    role = 'admin',
    is_profile_complete = TRUE
WHERE phone_number = '+919999999999';

-- If no admin exists, insert one
INSERT INTO users (phone_number, email, password_hash, full_name, role, is_profile_complete)
SELECT '+919999999999', 'admin@garudaexams.com', '$2a$10$XQB5VpJZ7K4yF6K9.YvnXuYjQGqKE.6ZqE7jLHPdJD0V8ZZxQ3YZi', 'GARUDA EXAMS Admin', 'admin', TRUE
WHERE NOT EXISTS (SELECT 1 FROM users WHERE role = 'admin');

-- ============================================
-- STEP 6: CREATE TRIGGERS
-- ============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_modules_updated_at ON modules;
CREATE TRIGGER update_modules_updated_at BEFORE UPDATE ON modules
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_products_updated_at ON products;
CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_orders_updated_at ON orders;
CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- STEP 7: VERIFICATION QUERIES
-- ============================================

-- Show all modules
SELECT 
    name,
    slug,
    display_order,
    is_active,
    (SELECT COUNT(*) FROM products WHERE products.module_id = modules.id) as product_count
FROM modules 
ORDER BY display_order;

-- Show all products by module
SELECT 
    m.name as module,
    p.title as product,
    p.price,
    p.is_active
FROM products p
JOIN modules m ON p.module_id = m.id
ORDER BY m.display_order, p.title;

-- Show admin user
SELECT id, email, phone_number, full_name, role FROM users WHERE role = 'admin';

-- ============================================
-- CLEANUP COMPLETE!
-- ============================================

-- Summary
SELECT 
    'Modules Created' as item, 
    COUNT(*)::text as count 
FROM modules
UNION ALL
SELECT 
    'Products Created' as item, 
    COUNT(*)::text as count 
FROM products
UNION ALL
SELECT 
    'Admin Users' as item, 
    COUNT(*)::text as count 
FROM users WHERE role = 'admin'
UNION ALL
SELECT 
    'Regular Users' as item, 
    COUNT(*)::text as count 
FROM users WHERE role = 'user';
