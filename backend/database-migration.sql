-- Add new columns to users table for customer profile information
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS school VARCHAR(255),
ADD COLUMN IF NOT EXISTS village VARCHAR(255),
ADD COLUMN IF NOT EXISTS class VARCHAR(50),
ADD COLUMN IF NOT EXISTS is_profile_complete BOOLEAN DEFAULT FALSE;

-- Update existing users to mark profiles as incomplete
UPDATE users SET is_profile_complete = FALSE WHERE role = 'user';

-- Create index for faster phone number lookups
CREATE INDEX IF NOT EXISTS idx_users_phone_number ON users(phone_number);

-- Create index for profile completion status
CREATE INDEX IF NOT EXISTS idx_users_profile_complete ON users(is_profile_complete);
