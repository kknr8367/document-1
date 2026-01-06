const supabase = require('../config/supabase');

/**
 * Dashboard Controller
 * Provides comprehensive dashboard statistics and analytics
 */

// Get dashboard summary statistics
exports.getDashboardStats = async (req, res) => {
  try {
    // Total users
    const { count: totalUsers } = await supabase
      .from('users')
      .select('*', { count: 'exact', head: true })
      .eq('role', 'user');

    // Active users (logged in last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const { count: activeUsers } = await supabase
      .from('users')
      .select('*', { count: 'exact', head: true })
      .eq('role', 'user')
      .gte('last_login_at', thirtyDaysAgo.toISOString());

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

    // Today's purchases
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const { count: todayPurchases } = await supabase
      .from('purchases')
      .select('*', { count: 'exact', head: true })
      .eq('payment_status', 'completed')
      .gte('purchase_date', today.toISOString());

    // Today's revenue
    const { data: todayRevenueData } = await supabase
      .from('purchases')
      .select('amount')
      .eq('payment_status', 'completed')
      .gte('purchase_date', today.toISOString());
    
    const todayRevenue = todayRevenueData?.reduce((sum, p) => sum + parseFloat(p.amount), 0) || 0;

    // Course statistics
    const { data: courseStats } = await supabase
      .from('course_stats')
      .select('*');

    // Content statistics
    const { count: totalDocuments } = await supabase
      .from('documents')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true);

    const { count: totalVideos } = await supabase
      .from('videos')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true);

    res.json({
      success: true,
      data: {
        totalUsers: totalUsers || 0,
        activeUsers: activeUsers || 0,
        totalPurchases: totalPurchases || 0,
        totalRevenue: parseFloat(totalRevenue.toFixed(2)),
        todayPurchases: todayPurchases || 0,
        todayRevenue: parseFloat(todayRevenue.toFixed(2)),
        totalDocuments: totalDocuments || 0,
        totalVideos: totalVideos || 0,
        courseStats: courseStats || []
      }
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch dashboard statistics'
    });
  }
};

// Get recent users (last 20 logins)
exports.getRecentUsers = async (req, res) => {
  try {
    const { data: users, error } = await supabase
      .from('users')
      .select(`
        id,
        full_name,
        phone_number,
        email,
        last_login_at,
        created_at
      `)
      .eq('role', 'user')
      .order('last_login_at', { ascending: false, nullsFirst: false })
      .limit(20);

    if (error) throw error;

    // Get purchase counts for each user
    const userIds = users.map(u => u.id);
    const { data: purchaseCounts } = await supabase
      .from('purchases')
      .select('user_id')
      .in('user_id', userIds)
      .eq('payment_status', 'completed');

    // Count purchases per user
    const purchaseMap = {};
    purchaseCounts?.forEach(p => {
      purchaseMap[p.user_id] = (purchaseMap[p.user_id] || 0) + 1;
    });

    // Add purchase count to users
    const usersWithPurchases = users.map(user => ({
      ...user,
      purchase_count: purchaseMap[user.id] || 0
    }));

    res.json({
      success: true,
      data: usersWithPurchases
    });
  } catch (error) {
    console.error('Recent users error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch recent users'
    });
  }
};

// Get recent purchases (last 20)
exports.getRecentPurchases = async (req, res) => {
  try {
    const { data: purchases, error } = await supabase
      .from('purchases')
      .select(`
        id,
        user_id,
        course_id,
        content_id,
        content_type,
        amount,
        purchase_date,
        users!inner(full_name, phone_number),
        courses(name)
      `)
      .eq('payment_status', 'completed')
      .order('purchase_date', { ascending: false })
      .limit(20);

    if (error) throw error;

    // Get content titles
    const enrichedPurchases = await Promise.all(
      purchases.map(async (purchase) => {
        let contentTitle = 'Unknown';
        
        if (purchase.content_type === 'DOCUMENT') {
          const { data: doc } = await supabase
            .from('documents')
            .select('title')
            .eq('id', purchase.content_id)
            .single();
          contentTitle = doc?.title || 'Document';
        } else if (purchase.content_type === 'VIDEO') {
          const { data: video } = await supabase
            .from('videos')
            .select('title')
            .eq('id', purchase.content_id)
            .single();
          contentTitle = video?.title || 'Video';
        }

        return {
          id: purchase.id,
          user_name: purchase.users.full_name,
          user_phone: purchase.users.phone_number,
          course_name: purchase.courses?.name || 'N/A',
          content_type: purchase.content_type,
          content_title: contentTitle,
          amount: purchase.amount,
          purchase_date: purchase.purchase_date
        };
      })
    );

    res.json({
      success: true,
      data: enrichedPurchases
    });
  } catch (error) {
    console.error('Recent purchases error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch recent purchases'
    });
  }
};

module.exports = exports;
