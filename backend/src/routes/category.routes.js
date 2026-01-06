const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/category.controller');
const authMiddleware = require('../middleware/auth.middleware');

// Public routes
router.get('/', categoryController.getAllCategories);
router.get('/:id', categoryController.getCategoryById);

// Admin routes
router.post('/', authMiddleware.verifyAdmin, categoryController.createCategory);
router.put('/:id', authMiddleware.verifyAdmin, categoryController.updateCategory);
router.delete('/:id', authMiddleware.verifyAdmin, categoryController.deleteCategory);

module.exports = router;
