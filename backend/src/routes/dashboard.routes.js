const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboard.controller');
const { requireAdmin } = require('../middleware/auth.middleware');

// All dashboard routes require admin authentication
router.use(requireAdmin);

// Dashboard statistics
router.get('/stats', dashboardController.getDashboardStats);

// Recent activity
router.get('/recent-users', dashboardController.getRecentUsers);
router.get('/recent-purchases', dashboardController.getRecentPurchases);

module.exports = router;
