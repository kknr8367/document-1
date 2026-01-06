const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const authMiddleware = require('../middleware/auth.middleware');

// User routes
router.get('/profile', authMiddleware.verifyToken, userController.getProfile);
router.put('/profile', authMiddleware.verifyToken, userController.updateProfile);
router.get('/downloads', authMiddleware.verifyToken, userController.getUserDownloads);

// Admin routes
router.get('/', authMiddleware.verifyAdmin, userController.getAllUsers);
router.get('/stats', authMiddleware.verifyAdmin, userController.getUserStats);
router.get('/:id', authMiddleware.verifyAdmin, userController.getUserById);
router.put('/:id/status', authMiddleware.verifyAdmin, userController.updateUserStatus);

module.exports = router;
