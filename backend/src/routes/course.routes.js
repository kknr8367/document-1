const express = require('express');
const router = express.Router();
const courseController = require('../controllers/course.controller');
const { authenticateToken, isAdmin } = require('../middleware/auth.middleware');

// Public routes
router.get('/', courseController.getAllCourses);
router.get('/:slug', courseController.getCourseBySlug);
router.get('/:slug/stats', courseController.getCourseWithStats);

// Admin routes
router.post('/', authenticateToken, isAdmin, courseController.createCourse);
router.put('/:id', authenticateToken, isAdmin, courseController.updateCourse);
router.delete('/:id', authenticateToken, isAdmin, courseController.deleteCourse);

module.exports = router;
