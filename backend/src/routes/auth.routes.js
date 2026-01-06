const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { validateLogin, validateRegister, validateOTP } = require('../middleware/validation.middleware');

// Admin Authentication
router.post('/admin/login', validateLogin, authController.adminLogin);
router.post('/admin/register', validateRegister, authController.adminRegister);
router.post('/admin/forgot-password', authController.adminForgotPassword);
router.post('/admin/reset-password', authController.adminResetPassword);

// Mobile User Authentication
router.post('/mobile/send-otp', authController.sendOTP);
router.post('/mobile/verify-otp', validateOTP, authController.verifyOTP);
router.post('/mobile/refresh-token', authController.refreshToken);

// Token validation
router.post('/validate-token', authController.validateToken);
router.get('/me', authController.getMe);

module.exports = router;
