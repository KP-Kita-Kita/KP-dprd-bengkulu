const express = require('express');
const router = express.Router();
const dokumenController = require('../controllers/dokumenController');
const authMiddleware = require('../middleware/auth');
const roleAuth = require('../middleware/roleAuth');
const { uploadDoc } = require('../middleware/upload');

// Public routes
router.get('/', dokumenController.getAll);
router.get('/kategori', dokumenController.getKategori);

// Admin routes
router.post('/', authMiddleware, roleAuth('admin'), uploadDoc.single('file'), dokumenController.create);
router.put('/:id', authMiddleware, roleAuth('admin'), uploadDoc.single('file'), dokumenController.update);
router.delete('/:id', authMiddleware, roleAuth('admin'), dokumenController.delete);
router.post('/kategori', authMiddleware, roleAuth('admin'), dokumenController.createKategori);

module.exports = router;
