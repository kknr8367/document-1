# 📋 SUPABASE DATABASE SETUP - COPY & PASTE GUIDE

## 🎯 Quick Setup (5 minutes)

### Step 1: Open Supabase SQL Editor
1. Go to: https://app.supabase.com/
2. Select your project (or create one)
3. Click on "SQL Editor" in the left sidebar
4. Click "New Query"

### Step 2: Copy and Paste This ENTIRE Script

```sql
-- ============================================
-- GARUDA EXAMS - Complete Database Setup
-- ============================================

-- Drop existing tables if needed (CAUTION!)
-- Uncomment these lines if you want to start fresh
-- DROP TABLE IF EXISTS user_purchases CASCADE;
-- DROP TABLE IF EXISTS orders CASCADE;
-- DROP TABLE IF EXISTS products CASCADE;
-- DROP TABLE IF EXISTS modules CASCADE;
-- DROP TABLE IF EXISTS otp_verifications CASCADE;
-- DROP TABLE IF EXISTS admin_password_reset_tokens CASCADE;
-- DROP TABLE IF EXISTS users CASCADE;

-- ============================================
-- 1. USERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone_number VARCHAR(20) UNIQUE NOT NULL,
    full_name VARCHAR(255),
    email VARCHAR(255),
    password_hash VARCHAR(255),
    role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    school VARCHAR(255),
    village VARCHAR(255),
    class VARCHAR(50),
    is_profile_complete BOOLEAN DEFAULT FALSE,
    last_login_at TIMESTAMP WITH TIME ZONE,
    session_expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone_number);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_session_expires ON users(session_expires_at);

-- ============================================
-- 2. ADMIN PASSWORD RESET TOKENS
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
-- 3. OTP VERIFICATIONS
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
-- 4. MODULES (5 Fixed Courses)
-- ============================================
CREATE TABLE IF NOT EXISTS modules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_modules_slug ON modules(slug);
CREATE INDEX IF NOT EXISTS idx_modules_active ON modules(is_active);

-- Insert 5 course modules
INSERT INTO modules (name, slug, description, display_order) VALUES
('SAINIK', 'sainik', 'Sainik School Entrance Exam materials', 1),
('RMS', 'rms', 'Rashtriya Military School Entrance Exam materials', 2),
('NAVODAYA', 'navodaya', 'Jawahar Navodaya Vidyalaya Selection Test materials', 3),
('BEGINNER LEVEL', 'beginner-level', 'Foundation and beginner level exam preparation', 4),
('TEST PAPERS', 'test-papers', 'Practice test papers and mock tests', 5)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    display_order = EXCLUDED.display_order;

-- ============================================
-- 5. PRODUCTS (PDFs and Videos)
-- ============================================
CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    module_id UUID REFERENCES modules(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    file_url TEXT,
    thumbnail_url TEXT,
    sample_url TEXT,
    file_size BIGINT,
    file_type VARCHAR(50),
    is_active BOOLEAN DEFAULT TRUE,
    download_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_module ON products(module_id);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);
CREATE INDEX IF NOT EXISTS idx_products_created ON products(created_at DESC);

-- ============================================
-- 6. ORDERS
-- ============================================
CREATE TABLE IF NOT EXISTS orders (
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

CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_product ON orders(product_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);

-- ============================================
-- 7. USER PURCHASES
-- ============================================
CREATE TABLE IF NOT EXISTS user_purchases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
    purchased_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    download_count INTEGER DEFAULT 0,
    last_downloaded_at TIMESTAMP WITH TIME ZONE,
    UNIQUE(user_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_purchases_user ON user_purchases(user_id);
CREATE INDEX IF NOT EXISTS idx_purchases_product ON user_purchases(product_id);

-- ============================================
-- 8. FUNCTIONS & TRIGGERS
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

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
-- 9. ADMIN USER
-- ============================================
-- Default Admin Login:
-- Email: admin@garudaexams.com
-- Password: Admin@123
INSERT INTO users (phone_number, email, password_hash, full_name, role, is_profile_complete)
VALUES (
    '+919999999999',
    'admin@garudaexams.com',
    '$2a$10$XQB5VpJZ7K4yF6K9.YvnXuYjQGqKE.6ZqE7jLHPdJD0V8ZZxQ3YZi',
    'Admin User',
    'admin',
    TRUE
)
ON CONFLICT (phone_number) DO UPDATE SET
    email = EXCLUDED.email,
    password_hash = EXCLUDED.password_hash,
    full_name = EXCLUDED.full_name,
    role = 'admin';

-- ============================================
-- 10. VERIFICATION QUERIES
-- ============================================
-- Run these to verify setup:
SELECT 'Users Table' as table_name, COUNT(*) as count FROM users
UNION ALL
SELECT 'Modules Table', COUNT(*) FROM modules
UNION ALL
SELECT 'Products Table', COUNT(*) FROM products;

-- View all modules:
SELECT * FROM modules ORDER BY display_order;

-- ============================================
-- SETUP COMPLETE! ✅
-- ============================================
```

### Step 3: Click "RUN" Button

### Step 4: Verify Success
You should see a result showing:
- Users Table: 1 row (admin user)
- Modules Table: 5 rows (courses)
- Products Table: 0 rows (empty initially)

## ✅ Verification Queries

Run these one by one to verify everything:

```sql
-- Check all courses
SELECT * FROM modules ORDER BY display_order;
```

Expected result:
| name | slug | description | display_order |
|------|------|-------------|---------------|
| SAINIK | sainik | Sainik School... | 1 |
| RMS | rms | Rashtriya Military... | 2 |
| NAVODAYA | navodaya | Jawahar Navodaya... | 3 |
| BEGINNER LEVEL | beginner-level | Foundation... | 4 |
| TEST PAPERS | test-papers | Practice test... | 5 |

```sql
-- Check admin user
SELECT phone_number, email, role FROM users;
```

Expected result:
| phone_number | email | role |
|--------------|-------|------|
| +919999999999 | admin@garudaexams.com | admin |

## 🔐 Admin Login Credentials

After deployment, login to admin-ui with:
- **Email**: admin@garudaexams.com
- **Password**: Admin@123

⚠️ **IMPORTANT**: Change this password after first login!

## 🎯 Next: Deploy Backend

After database setup is complete, proceed with backend deployment:

### Windows Users:
```cmd
cd C:\Users\Kamal\Downloads\document-1
deploy-windows.bat
```

### Linux/Mac/Git Bash:
```bash
cd /c/Users/Kamal/Downloads/document-1
chmod +x deploy-quick.sh
./deploy-quick.sh
```

## 📋 Supabase Configuration Checklist

- [ ] Database schema executed successfully
- [ ] 5 modules visible in modules table
- [ ] 1 admin user created
- [ ] All indexes created
- [ ] Triggers set up for updated_at

## 🔧 Troubleshooting

**Error: "relation already exists"**
- Tables already exist. Either:
  - Skip and proceed to backend deployment
  - OR uncomment the DROP statements at the top and re-run

**Error: "permission denied"**
- You don't have admin access to the database
- Contact your Supabase project admin

**No results after verification queries**
- Check for error messages in the output
- Ensure you clicked "RUN" not just "Format"

## 📞 Support

If you see errors:
1. Copy the entire error message
2. Check if tables already exist: `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';`
3. Contact support with the error details

---

**DATABASE SETUP TIME**: ~2 minutes
**NEXT STEP**: Deploy backend to Cloud Run (see DEPLOY-NOW.md)
