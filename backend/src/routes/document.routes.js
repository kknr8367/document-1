const express = require('express');
const router = express.Router();
const documentController = require('../controllers/document.controller');
const { authenticateToken, isAdmin, optionalAuth } = require('../middleware/auth.middleware');
const { documentUpload } = require('../middleware/upload.middleware');

// Public routes (with optional auth for purchase status)
router.get('/', optionalAuth, documentController.getAllDocuments);
router.get('/course/:slug', optionalAuth, documentController.getDocumentsByCourse);
router.get('/:id', optionalAuth, documentController.getDocumentById);

// Protected routes (requires authentication)
router.get('/:id/access', authenticateToken, documentController.getDocumentAccessUrl);

// Admin routes - Direct upload (no file size limits)
router.post('/upload-url', authenticateToken, isAdmin, documentController.getUploadUrl);
router.post('/confirm-upload', authenticateToken, isAdmin, documentController.confirmUpload);

// Admin routes - Legacy upload (300MB max, may fail on Cloud Run)
router.post('/', authenticateToken, isAdmin, documentUpload.single('file'), documentController.createDocument);
router.put('/:id', authenticateToken, isAdmin, documentController.updateDocument);
router.delete('/:id', authenticateToken, isAdmin, documentController.deleteDocument);

module.exports = router;
