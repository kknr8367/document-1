const supabase = require('../config/supabase');

class UserController {
  // Get user profile
  async getProfile(req, res) {
    try {
      const userId = req.user.userId;

      const { data, error } = await supabase
        .from('users')
        .select('id, email, phone_number, full_name, school, village, class, is_profile_complete, created_at')
        .eq('id', userId)
        .single();

      if (error || !data) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json({ success: true, data });
    } catch (error) {
      console.error('Get profile error:', error);
      res.status(500).json({ error: 'Failed to fetch profile' });
    }
  }

  // Update user profile
  async updateProfile(req, res) {
    try {
      const userId = req.user.userId;
      const { fullName, email, school, village, class: userClass } = req.body;

      const updateData = {
        updated_at: new Date().toISOString()
      };

      if (fullName) updateData.full_name = fullName;
      if (email) updateData.email = email;
      if (school) updateData.school = school;
      if (village) updateData.village = village;
      if (userClass) updateData.class = userClass;

      // Mark profile as complete if all required fields are provided
      if (fullName && school && village && userClass) {
        updateData.is_profile_complete = true;
      }

      const { data, error } = await supabase
        .from('users')
        .update(updateData)
        .eq('id', userId)
        .select()
        .single();

      if (error) {
        return res.status(500).json({ error: 'Failed to update profile' });
      }

      res.json({ success: true, data });
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({ error: 'Failed to update profile' });
    }
  }

  // Get user downloads
  async getUserDownloads(req, res) {
    try {
      const userId = req.user.userId;

      const { data, error } = await supabase
        .from('downloads')
        .select('*, products(id, title, thumbnail_url, pdf_url)')
        .eq('user_id', userId)
        .order('downloaded_at', { ascending: false });

      if (error) {
        return res.status(500).json({ error: 'Failed to fetch downloads' });
      }

      res.json({ success: true, data });
    } catch (error) {
      console.error('Get downloads error:', error);
      res.status(500).json({ error: 'Failed to fetch downloads' });
    }
  }

  // Get all users (Admin)
  async getAllUsers(req, res) {
    try {
      const { role, page = 1, limit = 100 } = req.query;
      const offset = (page - 1) * limit;

      let query = supabase
        .from('users')
        .select('id, email, phone_number, full_name, school, village, class, role, status, is_profile_complete, created_at, updated_at', { count: 'exact' });

      if (role) {
        query = query.eq('role', role);
      }

      const { data, error, count } = await query
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        return res.status(500).json({ error: 'Failed to fetch users' });
      }

      res.json({
        success: true,
        data,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: count,
          pages: Math.ceil(count / limit)
        }
      });
    } catch (error) {
      console.error('Get all users error:', error);
      res.status(500).json({ error: 'Failed to fetch users' });
    }
  }

  // Get user stats (Admin)
  async getUserStats(req, res) {
    try {
      const { data: totalUsers } = await supabase
        .from('users')
        .select('role', { count: 'exact', head: true });

      const { data: activeUsers } = await supabase
        .from('users')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'active');

      res.json({
        success: true,
        data: {
          totalUsers: totalUsers?.count || 0,
          activeUsers: activeUsers?.count || 0
        }
      });
    } catch (error) {
      console.error('Get user stats error:', error);
      res.status(500).json({ error: 'Failed to fetch user stats' });
    }
  }

  // Get user by ID (Admin)
  async getUserById(req, res) {
    try {
      const { id } = req.params;

      const { data, error } = await supabase
        .from('users')
        .select('*, orders(id, amount, status, created_at)')
        .eq('id', id)
        .single();

      if (error || !data) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json({ success: true, data });
    } catch (error) {
      console.error('Get user by ID error:', error);
      res.status(500).json({ error: 'Failed to fetch user' });
    }
  }

  // Update user status (Admin)
  async updateUserStatus(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const { data, error } = await supabase
        .from('users')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();

      if (error) {
        return res.status(500).json({ error: 'Failed to update user status' });
      }

      res.json({ success: true, data });
    } catch (error) {
      console.error('Update user status error:', error);
      res.status(500).json({ error: 'Failed to update user status' });
    }
  }
}

module.exports = new UserController();
