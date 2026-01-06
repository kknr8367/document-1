const supabase = require('../config/supabase');

class OrderController {
  // Get user orders
  async getUserOrders(req, res) {
    try {
      const userId = req.user.userId;

      const { data, error } = await supabase
        .from('orders')
        .select('*, products(id, title, thumbnail_url)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        return res.status(500).json({ error: 'Failed to fetch orders' });
      }

      res.json({ success: true, data });
    } catch (error) {
      console.error('Get user orders error:', error);
      res.status(500).json({ error: 'Failed to fetch orders' });
    }
  }

  // Get order by ID
  async getOrderById(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user.userId;

      const { data, error } = await supabase
        .from('orders')
        .select('*, products(id, title, price, pdf_url), transactions(*)')
        .eq('id', id)
        .single();

      if (error || !data) {
        return res.status(404).json({ error: 'Order not found' });
      }

      // Check if user owns this order or is admin
      if (data.user_id !== userId && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied' });
      }

      res.json({ success: true, data });
    } catch (error) {
      console.error('Get order error:', error);
      res.status(500).json({ error: 'Failed to fetch order' });
    }
  }

  // Create order
  async createOrder(req, res) {
    try {
      const { productId } = req.body;
      const userId = req.user.userId;

      // Get product details
      const { data: product, error: productError } = await supabase
        .from('products')
        .select('*')
        .eq('id', productId)
        .single();

      if (productError || !product) {
        return res.status(404).json({ error: 'Product not found' });
      }

      // Create order
      const { data: order, error } = await supabase
        .from('orders')
        .insert([{
          user_id: userId,
          product_id: productId,
          amount: product.price,
          status: 'pending',
          created_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (error) {
        return res.status(500).json({ error: 'Failed to create order' });
      }

      res.status(201).json({ success: true, data: order });
    } catch (error) {
      console.error('Create order error:', error);
      res.status(500).json({ error: 'Failed to create order' });
    }
  }

  // Get all orders (Admin)
  async getAllOrders(req, res) {
    try {
      const { status, page = 1, limit = 20 } = req.query;
      const offset = (page - 1) * limit;

      let query = supabase
        .from('orders')
        .select(`
          *,
          users!orders_user_id_fkey(id, full_name, phone_number, email),
          products(id, title)
        `, { count: 'exact' });

      if (status) {
        query = query.eq('status', status);
      }

      const { data: rawData, error, count } = await query
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        console.error('Get all orders error:', error);
        return res.status(500).json({ error: 'Failed to fetch orders' });
      }

      // Format data for dashboard
      const data = rawData.map(order => ({
        ...order,
        user_email: order.users?.email || 'N/A',
        user_name: order.users?.full_name || 'N/A',
        total_amount: order.amount || 0,
        product_count: 1
      }));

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
      console.error('Get all orders error:', error);
      res.status(500).json({ error: 'Failed to fetch orders' });
    }
  }

  // Update order status (Admin)
  async updateOrderStatus(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const { data, error } = await supabase
        .from('orders')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();

      if (error) {
        return res.status(500).json({ error: 'Failed to update order status' });
      }

      res.json({ success: true, data });
    } catch (error) {
      console.error('Update order status error:', error);
      res.status(500).json({ error: 'Failed to update order status' });
    }
  }

  // Get order stats (Admin)
  async getOrderStats(req, res) {
    try {
      const { data: stats } = await supabase
        .rpc('get_order_stats');

      const { data: recentOrders } = await supabase
        .from('orders')
        .select('*, users(full_name), products(title)')
        .order('created_at', { ascending: false })
        .limit(10);

      res.json({
        success: true,
        data: {
          stats,
          recentOrders
        }
      });
    } catch (error) {
      console.error('Get order stats error:', error);
      res.status(500).json({ error: 'Failed to fetch order stats' });
    }
  }
}

module.exports = new OrderController();
