const supabase = require('../config/supabase');

/**
 * Admin User Management Controller
 * Manages user data, profiles, and analytics
 */

// Get all users with filters and pagination
exports.getAllUsers = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      search, 
      status,
      sortBy = 'created_at',
      sortOrder = 'desc'
    } = req.query;

    const offset = (page - 1) * limit;

    // Build query
    let query = supabase
      .from('users')
      .select('*', { count: 'exact' })
      .eq('role', 'user');

    // Search filter
    if (search) {
      query = query.or(`full_name.ilike.%${search}%,phone_number.ilike.%${search}%,email.ilike.%${search}%`);
    }

    // Status filter (active = logged in last 30 days)
    if (status === 'active') {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      query = query.gte('last_login_at', thirtyDaysAgo.toISOString());
    } else if (status === 'inactive') {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      query = query.or(`last_login_at.lt.${thirtyDaysAgo.toISOString()},last_login_at.is.null`);
    }

    // Sorting
    const ascending = sortOrder === 'asc';
    query = query.order(sortBy, { ascending });

    // Pagination
    query = query.range(offset, offset + limit - 1);

    const { data: users, error, count } = await query;
    if (error) throw error;

    // Get purchase data for each user
    const userIds = users.map(u => u.id);
    const { data: purchases } = await supabase
      .from('purchases')
      .select('user_id, amount')
      .in('user_id', userIds)
      .eq('payment_status', 'completed');

    // Calculate purchase stats per user
    const purchaseStats = {};
    purchases?.forEach(p => {
      if (!purchaseStats[p.user_id]) {
        purchaseStats[p.user_id] = { count: 0, total: 0 };
      }
      purchaseStats[p.user_id].count++;
      purchaseStats[p.user_id].total += parseFloat(p.amount);
    });

    // Enrich user data
    const enrichedUsers = users.map(user => ({
      ...user,
      purchase_count: purchaseStats[user.id]?.count || 0,
      total_spent: purchaseStats[user.id]?.total || 0,
      status: user.last_login_at && 
        new Date(user.last_login_at) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) 
        ? 'active' 
        : 'inactive'
    }));

    res.json({
      success: true,
      data: enrichedUsers,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: count,
        totalPages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch users'
    });
  }
};

// Get user details by ID
exports.getUserById = async (req, res) => {
  try {
    const { userId } = req.params;

    // Get user data
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) throw error;
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Get user's purchases
    const { data: purchases } = await supabase
      .from('purchases')
      .select(`
        id,
        content_type,
        amount,
        purchase_date,
        courses(name)
      `)
      .eq('user_id', userId)
      .eq('payment_status', 'completed')
      .order('purchase_date', { ascending: false });

    // Enrich purchases with content titles
    const enrichedPurchases = await Promise.all(
      (purchases || []).map(async (purchase) => {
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
          ...purchase,
          content_title: contentTitle
        };
      })
    );

    // Calculate stats
    const totalPurchases = purchases?.length || 0;
    const totalSpent = purchases?.reduce((sum, p) => sum + parseFloat(p.amount), 0) || 0;

    res.json({
      success: true,
      data: {
        user,
        purchases: enrichedPurchases,
        stats: {
          totalPurchases,
          totalSpent: parseFloat(totalSpent.toFixed(2)),
          avgPurchaseValue: totalPurchases > 0 ? parseFloat((totalSpent / totalPurchases).toFixed(2)) : 0
        }
      }
    });
  } catch (error) {
    console.error('Get user by ID error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch user details'
    });
  }
};

// Export users to CSV
exports.exportUsers = async (req, res) => {
  try {
    const { data: users, error } = await supabase
      .from('users')
      .select('*')
      .eq('role', 'user')
      .order('created_at', { ascending: false });

    if (error) throw error;

    // Get purchase counts
    const { data: purchases } = await supabase
      .from('purchases')
      .select('user_id, amount')
      .eq('payment_status', 'completed');

    const purchaseStats = {};
    purchases?.forEach(p => {
      if (!purchaseStats[p.user_id]) {
        purchaseStats[p.user_id] = { count: 0, total: 0 };
      }
      purchaseStats[p.user_id].count++;
      purchaseStats[p.user_id].total += parseFloat(p.amount);
    });

    // Generate CSV
    const csvHeader = 'Name,Phone,Email,School,Village,Class,Registration Date,Last Login,Purchases,Total Spent\n';
    const csvRows = users.map(user => {
      const stats = purchaseStats[user.id] || { count: 0, total: 0 };
      return `"${user.full_name || ''}","${user.phone_number}","${user.email || ''}","${user.school || ''}","${user.village || ''}","${user.class || ''}","${user.created_at}","${user.last_login_at || ''}","${stats.count}","${stats.total.toFixed(2)}"`;
    }).join('\n');

    const csv = csvHeader + csvRows;

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=users-export.csv');
    res.send(csv);
  } catch (error) {
    console.error('Export users error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to export users'
    });
  }
};

module.exports = exports;
