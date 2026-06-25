const express = require('express');
const router = express.Router();
const agendaController = require('../controllers/agendaController');
const authMiddleware = require('../middleware/auth');
const roleAuth = require('../middleware/roleAuth');

// ===== PUBLIC ROUTES (tanpa auth) =====
router.get('/public',          agendaController.getPublic);   // semua agenda bulan/range tertentu
router.get('/public/terdekat', agendaController.getTerdekat); // 3 agenda terdekat untuk widget beranda

// ===== ADMIN ROUTES (dilindungi auth) =====
router.get('/',     authMiddleware, roleAuth('admin'), agendaController.getAll);
router.post('/',    authMiddleware, roleAuth('admin'), agendaController.create);
router.put('/:id',  authMiddleware, roleAuth('admin'), agendaController.update);
router.delete('/:id', authMiddleware, roleAuth('admin'), agendaController.delete);

module.exports = router;
