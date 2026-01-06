const express = require('express');
const router = express.Router();
const orderController = require('../controllers/order.controller');
const authMiddleware = require('../middleware/auth.middleware');

// User routes
router.get('/my-orders', authMiddleware.verifyToken, orderController.getUserOrders);
router.get('/:id', authMiddleware.verifyToken, orderController.getOrderById);
router.post('/', authMiddleware.verifyToken, orderController.createOrder);

// Admin routes
router.get('/', authMiddleware.verifyAdmin, orderController.getAllOrders);
router.put('/:id/status', authMiddleware.verifyAdmin, orderController.updateOrderStatus);
router.get('/stats/dashboard', authMiddleware.verifyAdmin, orderController.getOrderStats);

module.exports = router;
