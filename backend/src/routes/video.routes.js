const express = require('express');
const router = express.Router();
const videoController = require('../controllers/video.controller');
const { authenticateToken, isAdmin, optionalAuth } = require('../middleware/auth.middleware');
const { videoUpload } = require('../middleware/upload.middleware');

// Public routes (with optional auth for purchase status)
router.get('/', optionalAuth, videoController.getAllVideos);
router.get('/course/:slug', optionalAuth, videoController.getVideosByCourse);
router.get('/:id', optionalAuth, videoController.getVideoById);

// Protected routes (requires authentication)
router.get('/:id/stream', authenticateToken, videoController.getVideoStreamUrl);

// Admin routes - Direct upload (no file size limits)
router.post('/upload-url', authenticateToken, isAdmin, videoController.getUploadUrl);
router.post('/confirm-upload', authenticateToken, isAdmin, videoController.confirmUpload);

// Admin routes - Legacy upload (1GB max, may fail on Cloud Run)
router.post('/', authenticateToken, isAdmin, videoUpload.single('file'), videoController.createVideo);
router.put('/:id', authenticateToken, isAdmin, videoController.updateVideo);
router.delete('/:id', authenticateToken, isAdmin, videoController.deleteVideo);

module.exports = router;
