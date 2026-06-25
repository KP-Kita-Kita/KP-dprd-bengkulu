const express = require('express');
const router = express.Router();
const beritaController = require('../controllers/beritaController');
const authMiddleware = require('../middleware/auth');
const roleAuth = require('../middleware/roleAuth');
const { uploadImage } = require('../middleware/upload');
const optionalAuthMiddleware = require('../middleware/optionalAuth');

// Public routes
router.get('/', optionalAuthMiddleware, beritaController.getAll);
router.get('/:id', beritaController.getById);

// Admin routes
router.post('/', authMiddleware, roleAuth('admin'), uploadImage.single('gambar'), beritaController.create);
router.put('/:id', authMiddleware, roleAuth('admin'), uploadImage.single('gambar'), beritaController.update);
router.delete('/:id', authMiddleware, roleAuth('admin'), beritaController.delete);

module.exports = router;
