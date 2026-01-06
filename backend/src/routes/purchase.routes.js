const express = require('express');
const router = express.Router();
const purchaseController = require('../controllers/purchase.controller');
const { authenticateToken, isAdmin } = require('../middleware/auth.middleware');

// User routes
router.get('/my-purchases', authenticateToken, purchaseController.getUserPurchases);
router.get('/check-status', authenticateToken, purchaseController.checkPurchaseStatus);
router.post('/create', authenticateToken, purchaseController.createPurchase);

// Admin routes
router.get('/stats', authenticateToken, isAdmin, purchaseController.getPurchaseStats);
router.get('/all', authenticateToken, isAdmin, purchaseController.getAllPurchases);

module.exports = router;
