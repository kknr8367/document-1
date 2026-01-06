-- ============================================
-- GARUDA EXAMS - Complete Course System Schema V3
-- Production-ready schema with documents, videos, and purchases
-- ============================================

-- ============================================
-- 1. USERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone_number VARCHAR(20) UNIQUE NOT NULL,
    full_name VARCHAR(255),
    email VARCHAR(255),
    password_hash VARCHAR(255), -- Only for admin
    role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    
    -- User profile details
    school VARCHAR(255),
    village VARCHAR(255),
    class VARCHAR(50),
    is_profile_complete BOOLEAN DEFAULT FALSE,
    
    -- Session management
    last_login_at TIMESTAMP WITH TIME ZONE,
    session_expires_at TIMESTAMP WITH TIME ZONE,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone_number);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- ============================================
-- 2. OTP VERIFICATIONS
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
-- 3. COURSES TABLE (Module categories)
-- ============================================
CREATE TABLE IF NOT EXISTS courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    thumbnail_url TEXT,
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_courses_slug ON courses(slug);
CREATE INDEX IF NOT EXISTS idx_courses_active ON courses(is_active);
CREATE INDEX IF NOT EXISTS idx_courses_order ON courses(display_order);

-- Insert the 5 required courses
INSERT INTO courses (name, slug, description, display_order) VALUES
('SAINIK', 'sainik', 'Sainik School Entrance Exam materials', 1),
('RMS', 'rms', 'Rashtriya Military School Entrance Exam materials', 2),
('NAVODAYA', 'navodaya', 'Jawahar Navodaya Vidyalaya Selection Test materials', 3),
('Beginner Level', 'beginner-level', 'Foundation and beginner level exam preparation', 4),
('Previous Tests', 'previous-tests', 'Practice test papers and previous year tests', 5)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    display_order = EXCLUDED.display_order;

-- ============================================
-- 4. DOCUMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    
    -- Cloud storage details
    storage_path TEXT NOT NULL, -- e.g., courses/SAINIK/documents/doc1.pdf
    file_size BIGINT,
    mime_type VARCHAR(100),
    
    -- Metadata
    thumbnail_url TEXT,
    page_count INTEGER,
    is_active BOOLEAN DEFAULT TRUE,
    download_count INTEGER DEFAULT 0,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_documents_course ON documents(course_id);
CREATE INDEX IF NOT EXISTS idx_documents_active ON documents(is_active);
CREATE INDEX IF NOT EXISTS idx_documents_created ON documents(created_at DESC);

-- ============================================
-- 5. VIDEOS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS videos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    
    -- Cloud storage details
    storage_path TEXT NOT NULL, -- e.g., courses/SAINIK/videos/video1.mp4
    file_size BIGINT,
    mime_type VARCHAR(100),
    duration_seconds INTEGER,
    
    -- Metadata
    thumbnail_url TEXT,
    resolution VARCHAR(20), -- e.g., 1080p, 720p
    is_active BOOLEAN DEFAULT TRUE,
    view_count INTEGER DEFAULT 0,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_videos_course ON videos(course_id);
CREATE INDEX IF NOT EXISTS idx_videos_active ON videos(is_active);
CREATE INDEX IF NOT EXISTS idx_videos_created ON videos(created_at DESC);

-- ============================================
-- 6. PURCHASES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS purchases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
    content_id UUID NOT NULL, -- document_id or video_id
    content_type VARCHAR(20) NOT NULL CHECK (content_type IN ('DOCUMENT', 'VIDEO')),
    
    -- Payment details
    amount DECIMAL(10, 2) NOT NULL,
    transaction_id VARCHAR(255),
    payment_method VARCHAR(50),
    payment_status VARCHAR(50) DEFAULT 'completed' CHECK (payment_status IN ('pending', 'completed', 'failed', 'refunded')),
    
    -- Access tracking
    purchase_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    access_count INTEGER DEFAULT 0,
    last_accessed_at TIMESTAMP WITH TIME ZONE,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure one purchase per user per content
    UNIQUE(user_id, content_id, content_type)
);

CREATE INDEX IF NOT EXISTS idx_purchases_user ON purchases(user_id);
CREATE INDEX IF NOT EXISTS idx_purchases_content ON purchases(content_id, content_type);
CREATE INDEX IF NOT EXISTS idx_purchases_course ON purchases(course_id);
CREATE INDEX IF NOT EXISTS idx_purchases_date ON purchases(purchase_date DESC);

-- ============================================
-- 7. ORDERS TABLE (Payment tracking)
-- ============================================
CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    
    -- Order details
    total_amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'refunded')),
    
    -- Payment gateway details
    payment_gateway VARCHAR(50), -- razorpay, stripe, etc.
    payment_gateway_order_id VARCHAR(255),
    payment_gateway_payment_id VARCHAR(255),
    payment_gateway_signature VARCHAR(255),
    payment_details JSONB,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);

-- ============================================
-- 8. ORDER ITEMS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
    content_id UUID NOT NULL,
    content_type VARCHAR(20) NOT NULL CHECK (content_type IN ('DOCUMENT', 'VIDEO')),
    content_title VARCHAR(255),
    price DECIMAL(10, 2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

-- ============================================
-- 9. ADMIN PASSWORD RESET TOKENS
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

-- ============================================
-- 10. FUNCTIONS & TRIGGERS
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

DROP TRIGGER IF EXISTS update_courses_updated_at ON courses;
CREATE TRIGGER update_courses_updated_at BEFORE UPDATE ON courses
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_documents_updated_at ON documents;
CREATE TRIGGER update_documents_updated_at BEFORE UPDATE ON documents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_videos_updated_at ON videos;
CREATE TRIGGER update_videos_updated_at BEFORE UPDATE ON videos
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_orders_updated_at ON orders;
CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to clean expired OTPs
CREATE OR REPLACE FUNCTION clean_expired_otps()
RETURNS void AS $$
BEGIN
    DELETE FROM otp_verifications WHERE expires_at < NOW() - INTERVAL '1 hour';
    DELETE FROM admin_password_reset_tokens WHERE expires_at < NOW() AND used = FALSE;
END;
$$ language 'plpgsql';

-- Function to create purchase after successful payment
CREATE OR REPLACE FUNCTION create_purchase_from_order()
RETURNS TRIGGER AS $$
BEGIN
    -- When order status changes to 'completed', create purchases for all items
    IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
        INSERT INTO purchases (user_id, course_id, content_id, content_type, amount, transaction_id, payment_method, payment_status)
        SELECT 
            NEW.user_id,
            oi.course_id,
            oi.content_id,
            oi.content_type,
            oi.price,
            NEW.payment_gateway_payment_id,
            NEW.payment_gateway,
            'completed'
        FROM order_items oi
        WHERE oi.order_id = NEW.id
        ON CONFLICT (user_id, content_id, content_type) DO NOTHING;
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS trigger_create_purchase_from_order ON orders;
CREATE TRIGGER trigger_create_purchase_from_order
    AFTER UPDATE ON orders
    FOR EACH ROW
    EXECUTE FUNCTION create_purchase_from_order();

-- ============================================
-- 11. VIEWS FOR ANALYTICS
-- ============================================

-- View: Course statistics
CREATE OR REPLACE VIEW course_stats AS
SELECT 
    c.id,
    c.name,
    c.slug,
    COUNT(DISTINCT d.id) as document_count,
    COUNT(DISTINCT v.id) as video_count,
    COUNT(DISTINCT p.id) as total_purchases,
    COALESCE(SUM(p.amount), 0) as total_revenue
FROM courses c
LEFT JOIN documents d ON d.course_id = c.id AND d.is_active = true
LEFT JOIN videos v ON v.course_id = c.id AND v.is_active = true
LEFT JOIN purchases p ON p.course_id = c.id AND p.payment_status = 'completed'
GROUP BY c.id, c.name, c.slug;

-- View: User purchases summary
CREATE OR REPLACE VIEW user_purchase_summary AS
SELECT 
    u.id as user_id,
    u.full_name,
    u.phone_number,
    COUNT(p.id) as total_purchases,
    SUM(p.amount) as total_spent,
    MAX(p.purchase_date) as last_purchase_date
FROM users u
LEFT JOIN purchases p ON p.user_id = u.id
WHERE u.role = 'user'
GROUP BY u.id, u.full_name, u.phone_number;

-- ============================================
-- 12. SEED ADMIN USER
-- ============================================
-- Password: Admin@123 (hashed with bcryptjs)
-- First ensure admin user exists
DO $$
BEGIN
    -- Check if admin user exists by phone or email
    IF NOT EXISTS (SELECT 1 FROM users WHERE phone_number = '9999999999' OR email = 'admin@garudaexams.com') THEN
        INSERT INTO users (phone_number, full_name, email, password_hash, role, is_profile_complete)
        VALUES (
            '9999999999',
            'Admin User',
            'admin@garudaexams.com',
            '$2a$10$8VqxPl3BXzKZnZfGmX8l5OZxLWQF8Y3XZ8r0Y8lXGVQvZYJvJJXNm',
            'admin',
            true
        );
    ELSE
        -- Update existing admin user
        UPDATE users 
        SET role = 'admin',
            password_hash = '$2a$10$8VqxPl3BXzKZnZfGmX8l5OZxLWQF8Y3XZ8r0Y8lXGVQvZYJvJJXNm',
            is_profile_complete = true
        WHERE phone_number = '9999999999' OR email = 'admin@garudaexams.com';
    END IF;
END $$;

-- ============================================
-- 13. COMMENTS
-- ============================================
COMMENT ON TABLE courses IS 'Main course categories (SAINIK, RMS, NAVODAYA, Beginner Level, Previous Tests)';
COMMENT ON TABLE documents IS 'PDF documents for each course, stored in cloud storage';
COMMENT ON TABLE videos IS 'Video content for each course, stored in cloud storage with streaming support';
COMMENT ON TABLE purchases IS 'Tracks user purchases for permanent access control';
COMMENT ON TABLE orders IS 'Payment gateway orders before conversion to purchases';
COMMENT ON COLUMN documents.storage_path IS 'GCP Storage path: courses/{courseName}/documents/{filename}';
COMMENT ON COLUMN videos.storage_path IS 'GCP Storage path: courses/{courseName}/videos/{filename}';
