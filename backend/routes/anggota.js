const express = require('express');
const router = express.Router();
const anggotaController = require('../controllers/anggotaController');
const authMiddleware = require('../middleware/auth');
const roleAuth = require('../middleware/roleAuth');
const { uploadImage } = require('../middleware/upload');

// Public routes
router.get('/', anggotaController.getAll);
router.get('/:id', anggotaController.getById);

// Admin routes
router.post('/', authMiddleware, roleAuth('admin'), uploadImage.single('foto'), anggotaController.create);
router.put('/:id', authMiddleware, roleAuth('admin'), uploadImage.single('foto'), anggotaController.update);
router.delete('/:id', authMiddleware, roleAuth('admin'), anggotaController.delete);

module.exports = router;
