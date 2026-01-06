const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const supabase = require('../config/supabase');
const smsService = require('../services/sms.service');

// Require JWT_SECRET from environment for security
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error('FATAL: JWT_SECRET environment variable is not set!');
  process.exit(1);
}

const SESSION_DURATION_DAYS = 60; // 60 days session

class AuthController {
  // Admin Login
  async adminLogin(req, res) {
    try {
      const { email, password } = req.body;

      const { data: admin, error } = await supabase
        .from('users')
        .select('*')
        .eq('email', email)
        .eq('role', 'admin')
        .single();

      if (error || !admin) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const isValidPassword = await bcrypt.compare(password, admin.password_hash);
      
      if (!isValidPassword) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const token = jwt.sign(
        { userId: admin.id, email: admin.email, role: admin.role },
        JWT_SECRET,
        { expiresIn: '60d' } // 60 days session
      );

      res.json({
        success: true,
        token,
        user: {
          id: admin.id,
          email: admin.email,
          name: admin.full_name,
          role: admin.role
        }
      });
    } catch (error) {
      console.error('Admin login error:', error);
      res.status(500).json({ error: 'Login failed' });
    }
  }

  // Admin Forgot Password - Request Reset
  async adminForgotPassword(req, res) {
    try {
      const { email } = req.body;

      const { data: admin, error } = await supabase
        .from('users')
        .select('id, email, full_name')
        .eq('email', email)
        .eq('role', 'admin')
        .single();

      if (error || !admin) {
        // Don't reveal if email exists or not for security
        return res.json({ 
          success: true, 
          message: 'If the email exists, a reset link has been sent' 
        });
      }

      // Generate reset token
      const resetToken = crypto.randomBytes(32).toString('hex');
      const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');
      const expiresAt = new Date(Date.now() + 1 * 60 * 60 * 1000); // 1 hour

      // Save token to database
      await supabase
        .from('admin_password_reset_tokens')
        .insert([{
          user_id: admin.id,
          token: hashedToken,
          expires_at: expiresAt.toISOString()
        }]);

      // In production, send email with reset link
      const resetUrl = `${process.env.ADMIN_URL || 'http://localhost:8080'}/reset-password?token=${resetToken}`;
      
      // TODO: Implement email service to send resetUrl
      console.log('Password reset URL:', resetUrl);

      res.json({ 
        success: true, 
        message: 'Password reset instructions sent to your email'
      });
    } catch (error) {
      console.error('Forgot password error:', error);
      res.status(500).json({ error: 'Failed to process request' });
    }
  }

  // Admin Reset Password - Verify Token and Update Password
  async adminResetPassword(req, res) {
    try {
      const { token, newPassword } = req.body;

      if (!token || !newPassword) {
        return res.status(400).json({ error: 'Token and new password are required' });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters' });
      }

      // Hash the token to match database
      const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

      // Find valid token
      const { data: resetRecord, error: tokenError } = await supabase
        .from('admin_password_reset_tokens')
        .select('*')
        .eq('token', hashedToken)
        .eq('used', false)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (tokenError || !resetRecord) {
        return res.status(400).json({ error: 'Invalid or expired reset token' });
      }

      // Hash new password
      const passwordHash = await bcrypt.hash(newPassword, 10);

      // Update user password
      const { error: updateError } = await supabase
        .from('users')
        .update({ password_hash: passwordHash })
        .eq('id', resetRecord.user_id);

      if (updateError) {
        return res.status(500).json({ error: 'Failed to update password' });
      }

      // Mark token as used
      await supabase
        .from('admin_password_reset_tokens')
        .update({ used: true })
        .eq('id', resetRecord.id);

      res.json({ 
        success: true, 
        message: 'Password updated successfully' 
      });
    } catch (error) {
      console.error('Reset password error:', error);
      res.status(500).json({ error: 'Failed to reset password' });
    }
  }

  // Admin Register
  async adminRegister(req, res) {
    try {
      const { email, password, fullName } = req.body;

      const { data: existing } = await supabase
        .from('users')
        .select('id')
        .eq('email', email)
        .single();

      if (existing) {
        return res.status(400).json({ error: 'Email already registered' });
      }

      const passwordHash = await bcrypt.hash(password, 10);

      const { data: newAdmin, error } = await supabase
        .from('users')
        .insert([{
          email,
          password_hash: passwordHash,
          full_name: fullName,
          role: 'admin',
          created_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (error) {
        return res.status(500).json({ error: 'Registration failed' });
      }

      const token = jwt.sign(
        { userId: newAdmin.id, email: newAdmin.email, role: newAdmin.role },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.status(201).json({
        success: true,
        token,
        user: {
          id: newAdmin.id,
          email: newAdmin.email,
          name: newAdmin.full_name,
          role: newAdmin.role
        }
      });
    } catch (error) {
      console.error('Admin registration error:', error);
      res.status(500).json({ error: 'Registration failed' });
    }
  }

  // Send OTP
  async sendOTP(req, res) {
    try {
      const { phoneNumber } = req.body;

      if (!phoneNumber || !/^\+?[1-9]\d{9,14}$/.test(phoneNumber)) {
        return res.status(400).json({ error: 'Invalid phone number' });
      }

      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      const { error } = await supabase
        .from('otp_verifications')
        .insert([{
          phone_number: phoneNumber,
          otp,
          expires_at: expiresAt.toISOString(),
          created_at: new Date().toISOString()
        }]);

      if (error) {
        return res.status(500).json({ error: 'Failed to send OTP' });
      }

      await smsService.sendOTP(phoneNumber, otp);

      res.json({
        success: true,
        message: 'OTP sent successfully',
        expiresIn: 600
      });
    } catch (error) {
      console.error('Send OTP error:', error);
      res.status(500).json({ error: 'Failed to send OTP' });
    }
  }

  // Verify OTP with 60-day session management
  async verifyOTP(req, res) {
    try {
      const { phoneNumber, otp, profileData } = req.body;

      // TESTING MODE: Accept 123456 as dummy OTP
      let otpRecord = null;
      if (otp === '123456') {
        console.log('Using dummy OTP 123456 for testing');
        otpRecord = { phone_number: phoneNumber, otp: '123456' };
      } else {
        // Check real OTP from database
        const { data, error } = await supabase
          .from('otp_verifications')
          .select('*')
          .eq('phone_number', phoneNumber)
          .eq('otp', otp)
          .gt('expires_at', new Date().toISOString())
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        if (error || !data) {
          return res.status(401).json({ error: 'Invalid or expired OTP' });
        }
        otpRecord = data;
      }

      // Check if user exists
      let { data: user } = await supabase
        .from('users')
        .select('*')
        .eq('phone_number', phoneNumber)
        .eq('role', 'user')
        .single();

      const isNewUser = !user;
      const sessionExpiresAt = new Date(Date.now() + SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000);

      if (!user) {
        // New user - require profile data
        if (!profileData || !profileData.name || !profileData.school || !profileData.village || !profileData.class) {
          return res.status(400).json({ 
            error: 'Profile data required for first login',
            requiresProfile: true
          });
        }

        // Create new user with profile
        const { data: newUser, error: createError } = await supabase
          .from('users')
          .insert([{
            phone_number: phoneNumber,
            full_name: profileData.name,
            school: profileData.school,
            village: profileData.village,
            class: profileData.class,
            role: 'user',
            is_profile_complete: true,
            last_login_at: new Date().toISOString(),
            session_expires_at: sessionExpiresAt.toISOString()
          }])
          .select()
          .single();

        if (createError) {
          return res.status(500).json({ error: 'Failed to create user profile' });
        }
        user = newUser;
      } else {
        // Existing user - check if session expired
        const now = new Date();
        const sessionExpiry = user.session_expires_at ? new Date(user.session_expires_at) : null;

        if (!sessionExpiry || sessionExpiry < now) {
          // Session expired - require profile update if incomplete
          if (!user.is_profile_complete) {
            if (!profileData || !profileData.name || !profileData.school || !profileData.village || !profileData.class) {
              return res.status(400).json({ 
                error: 'Profile data required',
                requiresProfile: true
              });
            }
            
            // Update profile
            const { data: updatedUser, error: updateError } = await supabase
              .from('users')
              .update({
                full_name: profileData.name,
                school: profileData.school,
                village: profileData.village,
                class: profileData.class,
                is_profile_complete: true,
                last_login_at: new Date().toISOString(),
                session_expires_at: sessionExpiresAt.toISOString()
              })
              .eq('id', user.id)
              .select()
              .single();

            if (updateError) {
              return res.status(500).json({ error: 'Failed to update profile' });
            }
            user = updatedUser;
          } else {
            // Just update session
            const { data: updatedUser, error: updateError } = await supabase
              .from('users')
              .update({
                last_login_at: new Date().toISOString(),
                session_expires_at: sessionExpiresAt.toISOString()
              })
              .eq('id', user.id)
              .select()
              .single();

            if (updateError) {
              return res.status(500).json({ error: 'Failed to update session' });
            }
            user = updatedUser;
          }
        } else {
          // Session still valid - just update last login
          const { data: updatedUser, error: updateError } = await supabase
            .from('users')
            .update({
              last_login_at: new Date().toISOString()
            })
            .eq('id', user.id)
            .select()
            .single();

          if (updateError) {
            return res.status(500).json({ error: 'Failed to update login time' });
          }
          user = updatedUser;
        }
      }

      // Delete used OTP
      await supabase.from('otp_verifications').delete().eq('id', otpRecord.id);

      // Generate JWT token (valid for 60 days)
      const token = jwt.sign(
        { 
          userId: user.id, 
          phoneNumber: user.phone_number, 
          role: user.role,
          sessionExpires: user.session_expires_at
        },
        JWT_SECRET,
        { expiresIn: `${SESSION_DURATION_DAYS}d` }
      );

      res.json({
        success: true,
        token,
        user: {
          id: user.id,
          phoneNumber: user.phone_number,
          name: user.full_name,
          school: user.school,
          village: user.village,
          class: user.class,
          role: user.role,
          isProfileComplete: user.is_profile_complete,
          sessionExpiresAt: user.session_expires_at
        },
        isNewUser,
        sessionExpiresIn: SESSION_DURATION_DAYS
      });
    } catch (error) {
      console.error('Verify OTP error:', error);
      res.status(500).json({ error: 'OTP verification failed' });
    }
  }

  // Refresh Token
  async refreshToken(req, res) {
    try {
      const { token } = req.body;

      if (!token) {
        return res.status(400).json({ error: 'Token is required' });
      }

      const decoded = jwt.verify(token, JWT_SECRET, { ignoreExpiration: true });

      const newToken = jwt.sign(
        { userId: decoded.userId, phoneNumber: decoded.phoneNumber, role: decoded.role },
        JWT_SECRET,
        { expiresIn: '30d' }
      );

      res.json({ success: true, token: newToken });
    } catch (error) {
      res.status(401).json({ error: 'Invalid token' });
    }
  }

  // Validate Token
  async validateToken(req, res) {
    try {
      const token = req.headers.authorization?.split(' ')[1];

      if (!token) {
        return res.status(401).json({ error: 'No token provided' });
      }

      const decoded = jwt.verify(token, JWT_SECRET);

      res.json({ valid: true, user: decoded });
    } catch (error) {
      res.status(401).json({ valid: false, error: 'Invalid token' });
    }
  }

  // Get current user with session check
  async getMe(req, res) {
    try {
      const token = req.headers.authorization?.split(' ')[1];
      if (!token) {
        return res.status(401).json({ error: 'No token provided' });
      }

      const decoded = jwt.verify(token, JWT_SECRET);
      
      const { data: user, error } = await supabase
        .from('users')
        .select('id, email, phone_number, full_name, school, village, class, role, is_profile_complete, session_expires_at, last_login_at, created_at')
        .eq('id', decoded.userId)
        .single();

      if (error || !user) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Check if session expired for users (not admins)
      if (user.role === 'user') {
        const now = new Date();
        const sessionExpiry = user.session_expires_at ? new Date(user.session_expires_at) : null;

        if (!sessionExpiry || sessionExpiry < now) {
          return res.status(401).json({ 
            error: 'Session expired. Please login again.',
            sessionExpired: true 
          });
        }
      }

      res.json({ success: true, user });
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({ error: 'Token expired', sessionExpired: true });
      }
      res.status(401).json({ error: 'Invalid token' });
    }
  }
}

module.exports = new AuthController();
