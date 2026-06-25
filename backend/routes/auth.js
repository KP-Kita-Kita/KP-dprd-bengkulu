const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/auth');
const { createRateLimit } = require('../middleware/rateLimit');

router.post('/login', createRateLimit(5, 15 * 60 * 1000), authController.login);
router.get('/me', authMiddleware, authController.getMe);

module.exports = router;
