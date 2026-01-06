const express = require('express');
const router = express.Router();
const productController = require('../controllers/product.controller');
const authMiddleware = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');

// Public routes
router.get('/', productController.getAllProducts);
router.get('/search', productController.searchProducts);
router.get('/:id', productController.getProductById);

// Protected routes (Admin only)
router.post('/', authMiddleware.verifyAdmin, upload.fields([
  { name: 'pdf', maxCount: 1 },
  { name: 'thumbnail', maxCount: 1 },
  { name: 'sample', maxCount: 1 }
]), productController.createProduct);

router.put('/:id', authMiddleware.verifyAdmin, upload.fields([
  { name: 'pdf', maxCount: 1 },
  { name: 'thumbnail', maxCount: 1 },
  { name: 'sample', maxCount: 1 }
]), productController.updateProduct);

router.delete('/:id', authMiddleware.verifyAdmin, productController.deleteProduct);

module.exports = router;
