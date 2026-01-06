const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/payment-enhanced.controller');
const { authenticateToken } = require('../middleware/auth.middleware');

// Payment routes
router.post('/create-order', authenticateToken, paymentController.createOrder);
router.post('/verify', authenticateToken, paymentController.verifyPayment);
router.get('/order/:order_id', authenticateToken, paymentController.getOrderStatus);

// Webhook (no auth - verified by signature)
router.post('/webhook', paymentController.handleWebhook);

module.exports = router;
