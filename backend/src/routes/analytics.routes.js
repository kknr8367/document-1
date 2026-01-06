const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analytics.controller');
const { requireAdmin } = require('../middleware/auth.middleware');

// All analytics routes require admin authentication
router.use(requireAdmin);

// Analytics endpoints
router.get('/revenue', analyticsController.getRevenueAnalytics);
router.get('/purchases', analyticsController.getPurchaseAnalytics);
router.get('/user-growth', analyticsController.getUserGrowthAnalytics);
router.get('/summary', analyticsController.getAnalyticsSummary);

module.exports = router;
