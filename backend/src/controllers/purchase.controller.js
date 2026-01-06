const supabase = require('../config/supabase');

class PurchaseController {
  /**
   * Get user's purchases
   */
  async getUserPurchases(req, res) {
    try {
      const userId = req.user.userId;
      const { content_type } = req.query;

      let query = supabase
        .from('purchases')
        .select(`
          *,
          courses(id, name, slug)
        `)
        .eq('user_id', userId)
        .eq('payment_status', 'completed')
        .order('purchase_date', { ascending: false });

      if (content_type) {
        query = query.eq('content_type', content_type);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Get purchases error:', error);
        return res.status(500).json({ error: 'Failed to fetch purchases' });
      }

      // Enhance with content details
      const enhancedPurchases = await Promise.all(data.map(async (purchase) => {
        let contentDetails = null;

        if (purchase.content_type === 'DOCUMENT') {
          const { data: doc } = await supabase
            .from('documents')
            .select('id, title, description, thumbnail_url, file_size, page_count')
            .eq('id', purchase.content_id)
            .single();
          contentDetails = doc;
        } else if (purchase.content_type === 'VIDEO') {
          const { data: video } = await supabase
            .from('videos')
            .select('id, title, description, thumbnail_url, duration_seconds, resolution')
            .eq('id', purchase.content_id)
            .single();
          contentDetails = video;
        }

        return {
          ...purchase,
          content_details: contentDetails
        };
      }));

      res.json({ success: true, data: enhancedPurchases });
    } catch (error) {
      console.error('Get user purchases error:', error);
      res.status(500).json({ error: 'Failed to fetch purchases' });
    }
  }

  /**
   * Check if user has purchased specific content
   */
  async checkPurchaseStatus(req, res) {
    try {
      const userId = req.user.userId;
      const { content_id, content_type } = req.query;

      if (!content_id || !content_type) {
        return res.status(400).json({ error: 'Content ID and type are required' });
      }

      const { data: purchase, error } = await supabase
        .from('purchases')
        .select('*')
        .eq('user_id', userId)
        .eq('content_id', content_id)
        .eq('content_type', content_type)
        .eq('payment_status', 'completed')
        .single();

      if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
        console.error('Check purchase error:', error);
        return res.status(500).json({ error: 'Failed to check purchase status' });
      }

      res.json({
        success: true,
        data: {
          is_purchased: !!purchase,
          purchase: purchase || null
        }
      });
    } catch (error) {
      console.error('Check purchase status error:', error);
      res.status(500).json({ error: 'Failed to check purchase status' });
    }
  }

  /**
   * Get purchase statistics (Admin only)
   */
  async getPurchaseStats(req, res) {
    try {
      // Total purchases
      const { count: totalPurchases } = await supabase
        .from('purchases')
        .select('*', { count: 'exact', head: true })
        .eq('payment_status', 'completed');

      // Total revenue
      const { data: revenueData } = await supabase
        .from('purchases')
        .select('amount')
        .eq('payment_status', 'completed');

      const totalRevenue = revenueData?.reduce((sum, p) => sum + parseFloat(p.amount), 0) || 0;

      // Purchases by content type
      const { data: byType } = await supabase
        .from('purchases')
        .select('content_type, amount')
        .eq('payment_status', 'completed');

      const byContentType = {
        DOCUMENT: { count: 0, revenue: 0 },
        VIDEO: { count: 0, revenue: 0 }
      };

      byType?.forEach(p => {
        byContentType[p.content_type].count++;
        byContentType[p.content_type].revenue += parseFloat(p.amount);
      });

      // Recent purchases
      const { data: recentPurchases } = await supabase
        .from('purchases')
        .select(`
          *,
          courses(name, slug)
        `)
        .eq('payment_status', 'completed')
        .order('purchase_date', { ascending: false })
        .limit(10);

      res.json({
        success: true,
        data: {
          total_purchases: totalPurchases || 0,
          total_revenue: totalRevenue,
          by_content_type: byContentType,
          recent_purchases: recentPurchases || []
        }
      });
    } catch (error) {
      console.error('Get purchase stats error:', error);
      res.status(500).json({ error: 'Failed to fetch purchase statistics' });
    }
  }

  /**
   * Get all purchases (Admin only)
   */
  async getAllPurchases(req, res) {
    try {
      const { page = 1, limit = 50, content_type, course_id } = req.query;
      const offset = (page - 1) * limit;

      let query = supabase
        .from('purchases')
        .select(`
          *,
          courses(id, name, slug)
        `, { count: 'exact' })
        .order('purchase_date', { ascending: false })
        .range(offset, offset + limit - 1);

      if (content_type) {
        query = query.eq('content_type', content_type);
      }

      if (course_id) {
        query = query.eq('course_id', course_id);
      }

      const { data, error, count } = await query;

      if (error) {
        console.error('Get all purchases error:', error);
        return res.status(500).json({ error: 'Failed to fetch purchases' });
      }

      // Get user details
      const enhancedPurchases = await Promise.all(data.map(async (purchase) => {
        const { data: user } = await supabase
          .from('users')
          .select('id, full_name, phone_number, email')
          .eq('id', purchase.user_id)
          .single();

        let contentDetails = null;
        if (purchase.content_type === 'DOCUMENT') {
          const { data: doc } = await supabase
            .from('documents')
            .select('title')
            .eq('id', purchase.content_id)
            .single();
          contentDetails = doc;
        } else if (purchase.content_type === 'VIDEO') {
          const { data: video } = await supabase
            .from('videos')
            .select('title')
            .eq('id', purchase.content_id)
            .single();
          contentDetails = video;
        }

        return {
          ...purchase,
          user,
          content_details: contentDetails
        };
      }));

      res.json({
        success: true,
        data: enhancedPurchases,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: count,
          pages: Math.ceil(count / limit)
        }
      });
    } catch (error) {
      console.error('Get all purchases error:', error);
      res.status(500).json({ error: 'Failed to fetch purchases' });
    }
  }

  /**
   * Create purchase manually (Admin only - for testing or manual orders)
   */
  async createPurchase(req, res) {
    try {
      const userId = req.user.userId; // Get from authenticated user
      const { course_id, content_id, content_type, amount, transaction_id } = req.body;

      if (!content_id || !content_type || amount === undefined) {
        return res.status(400).json({ error: 'Missing required fields: content_id, content_type, amount' });
      }

      // Validate content exists
      let contentExists = false;
      let courseId = course_id; // Optional, can be null
      
      if (content_type === 'DOCUMENT') {
        const { data } = await supabase.from('documents').select('id, course_id').eq('id', content_id).single();
        contentExists = !!data;
        if (data && !courseId) courseId = data.course_id;
      } else if (content_type === 'VIDEO') {
        const { data } = await supabase.from('videos').select('id, course_id').eq('id', content_id).single();
        contentExists = !!data;
        if (data && !courseId) courseId = data.course_id;
      }

      if (!contentExists) {
        return res.status(404).json({ error: 'Content not found' });
      }

      const { data, error } = await supabase
        .from('purchases')
        .insert([{
          user_id: userId,
          course_id: courseId,
          content_id,
          content_type,
          amount: parseFloat(amount),
          transaction_id: transaction_id || `TXN-${Date.now()}`,
          payment_method: 'manual',
          payment_status: 'completed'
        }])
        .select()
        .single();

      if (error) {
        if (error.code === '23505') { // Unique violation
          return res.status(400).json({ error: 'User already purchased this content' });
        }
        console.error('Create purchase error:', error);
        return res.status(500).json({ error: 'Failed to create purchase' });
      }

      res.status(201).json({ success: true, data });
    } catch (error) {
      console.error('Create purchase error:', error);
      res.status(500).json({ error: 'Failed to create purchase' });
    }
  }

  /**
   * Get all purchases (Admin only)
   */
  async getAllPurchases(req, res) {
    try {
      const { courseId, contentType, limit = 100 } = req.query;

      let query = supabase
        .from('purchases')
        .select(`
          *,
          users!inner(full_name, phone_number),
          courses(name)
        `)
        .eq('payment_status', 'completed')
        .order('purchase_date', { ascending: false })
        .limit(parseInt(limit));

      if (courseId) {
        query = query.eq('course_id', courseId);
      }

      if (contentType) {
        query = query.eq('content_type', contentType.toUpperCase());
      }

      const { data, error } = await query;

      if (error) {
        console.error('Get all purchases error:', error);
        return res.status(500).json({ success: false, error: 'Failed to fetch purchases' });
      }

      res.json({ success: true, data });
    } catch (error) {
      console.error('Get all purchases error:', error);
      res.status(500).json({ success: false, error: 'Failed to fetch purchases' });
    }
  }
}

module.exports = new PurchaseController();
