const Razorpay = require('razorpay');
const crypto = require('crypto');
const supabase = require('../config/supabase');

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_dummy',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'dummy_secret'
});

class EnhancedPaymentController {
  /**
   * Create order for content purchase (documents/videos)
   */
  async createOrder(req, res) {
    try {
      const userId = req.user.id;
      const { items } = req.body; // Array of {content_id, content_type}

      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: 'Items array is required' });
      }

      // Validate and calculate total
      let totalAmount = 0;
      const orderItems = [];

      for (const item of items) {
        const { content_id, content_type } = item;

        // Check if already purchased
        const { data: existingPurchase } = await supabase
          .from('purchases')
          .select('id')
          .eq('user_id', userId)
          .eq('content_id', content_id)
          .eq('content_type', content_type)
          .eq('payment_status', 'completed')
          .single();

        if (existingPurchase) {
          return res.status(400).json({
            error: `You have already purchased this ${content_type.toLowerCase()}`
          });
        }

        // Get content details and price
        let contentData = null;
        let courseName = null;

        if (content_type === 'DOCUMENT') {
          const { data: doc, error } = await supabase
            .from('documents')
            .select('*, courses(id, name, slug)')
            .eq('id', content_id)
            .eq('is_active', true)
            .single();

          if (error || !doc) {
            return res.status(404).json({ error: 'Document not found' });
          }
          contentData = doc;
          courseName = doc.courses;
        } else if (content_type === 'VIDEO') {
          const { data: video, error } = await supabase
            .from('videos')
            .select('*, courses(id, name, slug)')
            .eq('id', content_id)
            .eq('is_active', true)
            .single();

          if (error || !video) {
            return res.status(404).json({ error: 'Video not found' });
          }
          contentData = video;
          courseName = video.courses;
        } else {
          return res.status(400).json({ error: 'Invalid content type' });
        }

        totalAmount += parseFloat(contentData.price);
        orderItems.push({
          course_id: contentData.course_id,
          content_id: contentData.id,
          content_type,
          content_title: contentData.title,
          price: parseFloat(contentData.price)
        });
      }

      if (totalAmount === 0) {
        return res.status(400).json({ error: 'Invalid order amount' });
      }

      // Create order in database
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert([{
          user_id: userId,
          total_amount: totalAmount,
          status: 'pending',
          payment_gateway: 'razorpay'
        }])
        .select()
        .single();

      if (orderError) {
        console.error('Create order error:', orderError);
        return res.status(500).json({ error: 'Failed to create order' });
      }

      // Create order items
      const orderItemsWithOrderId = orderItems.map(item => ({
        ...item,
        order_id: order.id
      }));

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItemsWithOrderId);

      if (itemsError) {
        console.error('Create order items error:', itemsError);
        // Rollback order
        await supabase.from('orders').delete().eq('id', order.id);
        return res.status(500).json({ error: 'Failed to create order items' });
      }

      // Create Razorpay order
      try {
        const razorpayOrder = await razorpay.orders.create({
          amount: Math.round(totalAmount * 100), // Amount in paise
          currency: 'INR',
          receipt: `order_${order.id}`,
          notes: {
            order_id: order.id,
            user_id: userId,
            items_count: items.length
          }
        });

        // Update order with Razorpay details
        await supabase
          .from('orders')
          .update({
            payment_gateway_order_id: razorpayOrder.id
          })
          .eq('id', order.id);

        res.json({
          success: true,
          data: {
            order_id: order.id,
            razorpay_order_id: razorpayOrder.id,
            amount: totalAmount,
            currency: 'INR',
            key_id: process.env.RAZORPAY_KEY_ID
          }
        });
      } catch (razorpayError) {
        console.error('Razorpay order creation error:', razorpayError);
        // Fallback: return order for manual payment processing
        res.json({
          success: true,
          data: {
            order_id: order.id,
            amount: totalAmount,
            currency: 'INR',
            message: 'Payment gateway unavailable, please contact support'
          }
        });
      }
    } catch (error) {
      console.error('Create order error:', error);
      res.status(500).json({ error: 'Failed to create order' });
    }
  }

  /**
   * Verify payment and complete purchase
   */
  async verifyPayment(req, res) {
    try {
      const {
        order_id,
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature
      } = req.body;

      const userId = req.user.id;

      if (!order_id || !razorpay_payment_id) {
        return res.status(400).json({ error: 'Missing payment details' });
      }

      // Get order
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .select('*')
        .eq('id', order_id)
        .eq('user_id', userId)
        .single();

      if (orderError || !order) {
        return res.status(404).json({ error: 'Order not found' });
      }

      if (order.status === 'completed') {
        return res.status(400).json({ error: 'Order already completed' });
      }

      // Verify Razorpay signature
      if (razorpay_signature) {
        const text = razorpay_order_id + '|' + razorpay_payment_id;
        const expectedSignature = crypto
          .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
          .update(text)
          .digest('hex');

        if (expectedSignature !== razorpay_signature) {
          await supabase
            .from('orders')
            .update({ status: 'failed' })
            .eq('id', order_id);

          return res.status(400).json({ error: 'Invalid payment signature' });
        }
      }

      // Update order with payment details
      const { error: updateError } = await supabase
        .from('orders')
        .update({
          status: 'completed',
          payment_gateway_payment_id: razorpay_payment_id,
          payment_gateway_signature: razorpay_signature,
          payment_details: {
            razorpay_order_id,
            razorpay_payment_id,
            verified_at: new Date().toISOString()
          }
        })
        .eq('id', order_id);

      if (updateError) {
        console.error('Update order error:', updateError);
        return res.status(500).json({ error: 'Failed to update order' });
      }

      // The trigger will automatically create purchases from order_items

      res.json({
        success: true,
        message: 'Payment verified successfully',
        data: {
          order_id: order.id,
          status: 'completed'
        }
      });
    } catch (error) {
      console.error('Verify payment error:', error);
      res.status(500).json({ error: 'Payment verification failed' });
    }
  }

  /**
   * Get order status
   */
  async getOrderStatus(req, res) {
    try {
      const { order_id } = req.params;
      const userId = req.user.id;

      const { data: order, error } = await supabase
        .from('orders')
        .select(`
          *,
          order_items(
            *,
            courses(name, slug)
          )
        `)
        .eq('id', order_id)
        .eq('user_id', userId)
        .single();

      if (error || !order) {
        return res.status(404).json({ error: 'Order not found' });
      }

      res.json({ success: true, data: order });
    } catch (error) {
      console.error('Get order status error:', error);
      res.status(500).json({ error: 'Failed to fetch order status' });
    }
  }

  /**
   * Razorpay webhook handler
   */
  async handleWebhook(req, res) {
    try {
      const signature = req.headers['x-razorpay-signature'];
      const body = JSON.stringify(req.body);

      // Verify webhook signature
      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET || '')
        .update(body)
        .digest('hex');

      if (signature !== expectedSignature) {
        return res.status(400).json({ error: 'Invalid signature' });
      }

      const event = req.body.event;
      const paymentEntity = req.body.payload.payment.entity;

      if (event === 'payment.captured') {
        // Find order by razorpay_order_id
        const { data: order } = await supabase
          .from('orders')
          .select('id, user_id')
          .eq('payment_gateway_order_id', paymentEntity.order_id)
          .single();

        if (order && order.status !== 'completed') {
          // Update order
          await supabase
            .from('orders')
            .update({
              status: 'completed',
              payment_gateway_payment_id: paymentEntity.id
            })
            .eq('id', order.id);
        }
      } else if (event === 'payment.failed') {
        const { data: order } = await supabase
          .from('orders')
          .select('id')
          .eq('payment_gateway_order_id', paymentEntity.order_id)
          .single();

        if (order) {
          await supabase
            .from('orders')
            .update({ status: 'failed' })
            .eq('id', order.id);
        }
      }

      res.json({ success: true });
    } catch (error) {
      console.error('Webhook error:', error);
      res.status(500).json({ error: 'Webhook processing failed' });
    }
  }
}

module.exports = new EnhancedPaymentController();
