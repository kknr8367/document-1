const supabase = require('../config/supabase');

/**
 * Analytics Controller
 * Provides advanced analytics with date filtering and graph data
 */

// Get revenue analytics with date filtering
exports.getRevenueAnalytics = async (req, res) => {
  try {
    const { period = '7days', startDate, endDate } = req.query;

    let dateFilter;
    const now = new Date();

    // Calculate date range based on period
    if (period === 'today') {
      dateFilter = new Date();
      dateFilter.setHours(0, 0, 0, 0);
    } else if (period === '7days') {
      dateFilter = new Date();
      dateFilter.setDate(dateFilter.getDate() - 7);
    } else if (period === '30days') {
      dateFilter = new Date();
      dateFilter.setDate(dateFilter.getDate() - 30);
    } else if (period === 'custom' && startDate && endDate) {
      // Use custom date range
      dateFilter = new Date(startDate);
    }

    // Build query
    let query = supabase
      .from('purchases')
      .select('amount, purchase_date, course_id, content_type')
      .eq('payment_status', 'completed')
      .order('purchase_date', { ascending: true });

    if (period === 'custom' && startDate && endDate) {
      query = query.gte('purchase_date', startDate).lte('purchase_date', endDate);
    } else if (dateFilter) {
      query = query.gte('purchase_date', dateFilter.toISOString());
    }

    const { data: purchases, error } = await query;
    if (error) throw error;

    // Group by date
    const revenueByDate = {};
    purchases?.forEach(purchase => {
      const date = new Date(purchase.purchase_date).toISOString().split('T')[0];
      if (!revenueByDate[date]) {
        revenueByDate[date] = 0;
      }
      revenueByDate[date] += parseFloat(purchase.amount);
    });

    // Convert to array format for charts
    const chartData = Object.keys(revenueByDate)
      .sort()
      .map(date => ({
        date,
        revenue: parseFloat(revenueByDate[date].toFixed(2))
      }));

    // Calculate totals
    const totalRevenue = purchases?.reduce((sum, p) => sum + parseFloat(p.amount), 0) || 0;
    const avgRevenue = purchases?.length > 0 ? totalRevenue / purchases.length : 0;

    res.json({
      success: true,
      data: {
        chartData,
        totalRevenue: parseFloat(totalRevenue.toFixed(2)),
        avgRevenue: parseFloat(avgRevenue.toFixed(2)),
        totalPurchases: purchases?.length || 0,
        period
      }
    });
  } catch (error) {
    console.error('Revenue analytics error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch revenue analytics'
    });
  }
};

// Get purchase analytics with filters
exports.getPurchaseAnalytics = async (req, res) => {
  try {
    const { period = '30days', courseId, contentType } = req.query;

    let dateFilter;
    if (period === 'today') {
      dateFilter = new Date();
      dateFilter.setHours(0, 0, 0, 0);
    } else if (period === '7days') {
      dateFilter = new Date();
      dateFilter.setDate(dateFilter.getDate() - 7);
    } else if (period === '30days') {
      dateFilter = new Date();
      dateFilter.setDate(dateFilter.getDate() - 30);
    }

    // Build query with filters
    let query = supabase
      .from('purchases')
      .select('purchase_date, course_id, content_type, courses(name)')
      .eq('payment_status', 'completed')
      .order('purchase_date', { ascending: true });

    if (dateFilter) {
      query = query.gte('purchase_date', dateFilter.toISOString());
    }

    if (courseId) {
      query = query.eq('course_id', courseId);
    }

    if (contentType) {
      query = query.eq('content_type', contentType.toUpperCase());
    }

    const { data: purchases, error } = await query;
    if (error) throw error;

    // Group by date
    const purchasesByDate = {};
    purchases?.forEach(purchase => {
      const date = new Date(purchase.purchase_date).toISOString().split('T')[0];
      if (!purchasesByDate[date]) {
        purchasesByDate[date] = 0;
      }
      purchasesByDate[date]++;
    });

    // Chart data
    const chartData = Object.keys(purchasesByDate)
      .sort()
      .map(date => ({
        date,
        count: purchasesByDate[date]
      }));

    // Group by content type
    const byContentType = {
      DOCUMENT: purchases?.filter(p => p.content_type === 'DOCUMENT').length || 0,
      VIDEO: purchases?.filter(p => p.content_type === 'VIDEO').length || 0
    };

    // Group by course
    const byCourse = {};
    purchases?.forEach(p => {
      const courseName = p.courses?.name || 'Unknown';
      byCourse[courseName] = (byCourse[courseName] || 0) + 1;
    });

    res.json({
      success: true,
      data: {
        chartData,
        byContentType,
        byCourse,
        totalPurchases: purchases?.length || 0,
        period
      }
    });
  } catch (error) {
    console.error('Purchase analytics error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch purchase analytics'
    });
  }
};

// Get user growth analytics
exports.getUserGrowthAnalytics = async (req, res) => {
  try {
    const { period = '30days' } = req.query;

    let dateFilter;
    if (period === '7days') {
      dateFilter = new Date();
      dateFilter.setDate(dateFilter.getDate() - 7);
    } else if (period === '30days') {
      dateFilter = new Date();
      dateFilter.setDate(dateFilter.getDate() - 30);
    } else if (period === '90days') {
      dateFilter = new Date();
      dateFilter.setDate(dateFilter.getDate() - 90);
    }

    let query = supabase
      .from('users')
      .select('created_at')
      .eq('role', 'user')
      .order('created_at', { ascending: true });

    if (dateFilter) {
      query = query.gte('created_at', dateFilter.toISOString());
    }

    const { data: users, error } = await query;
    if (error) throw error;

    // Group by date
    const usersByDate = {};
    users?.forEach(user => {
      const date = new Date(user.created_at).toISOString().split('T')[0];
      if (!usersByDate[date]) {
        usersByDate[date] = 0;
      }
      usersByDate[date]++;
    });

    // Chart data with cumulative count
    let cumulative = 0;
    const chartData = Object.keys(usersByDate)
      .sort()
      .map(date => {
        cumulative += usersByDate[date];
        return {
          date,
          newUsers: usersByDate[date],
          totalUsers: cumulative
        };
      });

    res.json({
      success: true,
      data: {
        chartData,
        totalNewUsers: users?.length || 0,
        period
      }
    });
  } catch (error) {
    console.error('User growth analytics error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch user growth analytics'
    });
  }
};

// Get comprehensive analytics summary
exports.getAnalyticsSummary = async (req, res) => {
  try {
    // Get all time stats
    const { count: totalUsers } = await supabase
      .from('users')
      .select('*', { count: 'exact', head: true })
      .eq('role', 'user');

    const { count: totalPurchases } = await supabase
      .from('purchases')
      .select('*', { count: 'exact', head: true })
      .eq('payment_status', 'completed');

    const { data: revenueData } = await supabase
      .from('purchases')
      .select('amount')
      .eq('payment_status', 'completed');
    
    const totalRevenue = revenueData?.reduce((sum, p) => sum + parseFloat(p.amount), 0) || 0;

    // Get course performance
    const { data: courseStats } = await supabase
      .from('course_stats')
      .select('*')
      .order('total_revenue', { ascending: false });

    // Top selling content
    const { data: topDocuments } = await supabase
      .from('documents')
      .select('id, title, price, download_count')
      .eq('is_active', true)
      .order('download_count', { ascending: false })
      .limit(5);

    const { data: topVideos } = await supabase
      .from('videos')
      .select('id, title, price, view_count')
      .eq('is_active', true)
      .order('view_count', { ascending: false })
      .limit(5);

    res.json({
      success: true,
      data: {
        overview: {
          totalUsers: totalUsers || 0,
          totalPurchases: totalPurchases || 0,
          totalRevenue: parseFloat(totalRevenue.toFixed(2)),
          avgOrderValue: totalPurchases > 0 ? parseFloat((totalRevenue / totalPurchases).toFixed(2)) : 0
        },
        coursePerformance: courseStats || [],
        topDocuments: topDocuments || [],
        topVideos: topVideos || []
      }
    });
  } catch (error) {
    console.error('Analytics summary error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch analytics summary'
    });
  }
};

module.exports = exports;
