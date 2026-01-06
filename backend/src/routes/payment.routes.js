const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/payment.controller');
const authMiddleware = require('../middleware/auth.middleware');

// Create payment order
router.post('/create-order', authMiddleware.verifyToken, paymentController.createPaymentOrder);

// Verify payment
router.post('/verify', authMiddleware.verifyToken, paymentController.verifyPayment);

// Razorpay webhook
router.post('/webhook', paymentController.handleWebhook);

// Admin routes
router.get('/transactions', authMiddleware.verifyAdmin, paymentController.getAllTransactions);
router.get('/stats', authMiddleware.verifyAdmin, paymentController.getPaymentStats);

module.exports = router;
