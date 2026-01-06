const express = require('express');
const router = express.Router();
const moduleController = require('../controllers/module.controller');
const { verifyAdmin } = require('../middleware/auth.middleware');

// Public routes
router.get('/', moduleController.getAllModules);
router.get('/:slug', moduleController.getModuleBySlug);
router.get('/:slug/products', moduleController.getModuleProducts);

// Admin routes
router.post('/', verifyAdmin, moduleController.createModule);
router.put('/:id', verifyAdmin, moduleController.updateModule);
router.delete('/:id', verifyAdmin, moduleController.deleteModule);

module.exports = router;
