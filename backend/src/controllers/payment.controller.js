const Razorpay = require('razorpay');
const crypto = require('crypto');
const supabase = require('../config/supabase');

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

class PaymentController {
  // Create Razorpay order
  async createPaymentOrder(req, res) {
    try {
      const { orderId } = req.body;
      const userId = req.user.userId;

      // Get order details
      const { data: order, error } = await supabase
        .from('orders')
        .select('*, products(title)')
        .eq('id', orderId)
        .eq('user_id', userId)
        .single();

      if (error || !order) {
        return res.status(404).json({ error: 'Order not found' });
      }

      if (order.status !== 'pending') {
        return res.status(400).json({ error: 'Order is not pending' });
      }

      // Create Razorpay order
      const razorpayOrder = await razorpay.orders.create({
        amount: order.amount * 100, // amount in paise
        currency: 'INR',
        receipt: `order_${orderId}`,
        notes: {
          orderId: orderId,
          userId: userId,
          productTitle: order.products.title
        }
      });

      // Save payment order reference
      await supabase
        .from('transactions')
        .insert([{
          order_id: orderId,
          razorpay_order_id: razorpayOrder.id,
          amount: order.amount,
          status: 'created',
          created_at: new Date().toISOString()
        }]);

      res.json({
        success: true,
        data: {
          orderId: razorpayOrder.id,
          amount: razorpayOrder.amount,
          currency: razorpayOrder.currency,
          keyId: process.env.RAZORPAY_KEY_ID
        }
      });
    } catch (error) {
      console.error('Create payment order error:', error);
      res.status(500).json({ error: 'Failed to create payment order' });
    }
  }

  // Verify payment
  async verifyPayment(req, res) {
    try {
      const {
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature
      } = req.body;

      const userId = req.user.userId;

      // Verify signature
      const text = razorpayOrderId + '|' + razorpayPaymentId;
      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(text)
        .digest('hex');

      if (expectedSignature !== razorpaySignature) {
        return res.status(400).json({ error: 'Invalid payment signature' });
      }

      // Get transaction
      const { data: transaction } = await supabase
        .from('transactions')
        .select('*, orders(*)')
        .eq('razorpay_order_id', razorpayOrderId)
        .single();

      if (!transaction) {
        return res.status(404).json({ error: 'Transaction not found' });
      }

      // Update transaction
      await supabase
        .from('transactions')
        .update({
          razorpay_payment_id: razorpayPaymentId,
          razorpay_signature: razorpaySignature,
          status: 'success',
          paid_at: new Date().toISOString()
        })
        .eq('id', transaction.id);

      // Update order status
      await supabase
        .from('orders')
        .update({
          status: 'completed',
          updated_at: new Date().toISOString()
        })
        .eq('id', transaction.order_id);

      // Grant access to product (create download record)
      await supabase
        .from('downloads')
        .insert([{
          user_id: userId,
          product_id: transaction.orders.product_id,
          order_id: transaction.order_id,
          downloaded_at: new Date().toISOString()
        }]);

      res.json({
        success: true,
        message: 'Payment verified successfully',
        orderId: transaction.order_id
      });
    } catch (error) {
      console.error('Verify payment error:', error);
      res.status(500).json({ error: 'Payment verification failed' });
    }
  }

  // Webhook handler
  async handleWebhook(req, res) {
    try {
      const signature = req.headers['x-razorpay-signature'];
      const body = JSON.stringify(req.body);

      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET || '')
        .update(body)
        .digest('hex');

      if (signature === expectedSignature) {
        const event = req.body;
        
        // Handle different event types
        switch (event.event) {
          case 'payment.captured':
            // Payment successful
            console.log('Payment captured:', event.payload.payment.entity.id);
            break;
          case 'payment.failed':
            // Payment failed
            console.log('Payment failed:', event.payload.payment.entity.id);
            break;
        }
      }

      res.json({ status: 'ok' });
    } catch (error) {
      console.error('Webhook error:', error);
      res.status(500).json({ error: 'Webhook processing failed' });
    }
  }

  // Get all transactions (Admin)
  async getAllTransactions(req, res) {
    try {
      const { page = 1, limit = 20 } = req.query;
      const offset = (page - 1) * limit;

      const { data, error, count } = await supabase
        .from('transactions')
        .select('*, orders(*, users(full_name, phone_number), products(title))', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        return res.status(500).json({ error: 'Failed to fetch transactions' });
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
      console.error('Get transactions error:', error);
      res.status(500).json({ error: 'Failed to fetch transactions' });
    }
  }

  // Get payment stats (Admin)
  async getPaymentStats(req, res) {
    try {
      const { data: totalRevenue } = await supabase
        .from('transactions')
        .select('amount')
        .eq('status', 'success');

      const revenue = totalRevenue?.reduce((sum, t) => sum + parseFloat(t.amount), 0) || 0;

      const { data: todayTransactions } = await supabase
        .from('transactions')
        .select('amount', { count: 'exact' })
        .eq('status', 'success')
        .gte('created_at', new Date().toISOString().split('T')[0]);

      res.json({
        success: true,
        data: {
          totalRevenue: revenue,
          todayTransactions: todayTransactions?.length || 0
        }
      });
    } catch (error) {
      console.error('Get payment stats error:', error);
      res.status(500).json({ error: 'Failed to fetch payment stats' });
    }
  }
}

module.exports = new PaymentController();
