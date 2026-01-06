const express = require('express');
const router = express.Router();
const adminUsersController = require('../controllers/admin-users.controller');
const { requireAdmin } = require('../middleware/auth.middleware');

// All admin user management routes require admin authentication
router.use(requireAdmin);

// User management endpoints
router.get('/', adminUsersController.getAllUsers);
router.get('/export', adminUsersController.exportUsers);
router.get('/:userId', adminUsersController.getUserById);

module.exports = router;
