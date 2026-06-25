const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
const multer = require('multer');
require('dotenv').config();

const { pool, initDatabase } = require('./config/db');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files (uploads)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/berita', require('./routes/berita'));
app.use('/api/anggota', require('./routes/anggota'));
app.use('/api/dokumen', require('./routes/dokumen'));
app.use('/api/aspirasi', require('./routes/aspirasi'));
app.use('/api/profil', require('./routes/profil'));
app.use('/api/wilayah', require('./routes/wilayah'));
app.use('/api/dapil', require('./routes/dapil'));
app.use('/api/agenda', require('./routes/agenda'));

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err.message || err);

  if (err instanceof multer.MulterError) {
    const multerMessages = {
      LIMIT_FILE_SIZE: 'Ukuran file terlalu besar.',
      LIMIT_FILE_COUNT: 'Terlalu banyak file yang diupload.',
      LIMIT_UNEXPECTED_FILE: 'Field upload file tidak sesuai.',
    };
    return res.status(400).json({
      message: multerMessages[err.code] || `Upload error: ${err.message}`,
    });
  }

  if (err.code === 'FILE_VALIDATION_ERROR') {
    return res.status(400).json({ message: err.message });
  }

  if (err.code && err.code.startsWith('ER_')) {
    console.error('Database error code:', err.code);
    return res.status(500).json({ message: 'Terjadi kesalahan database.' });
  }

  res.status(err.status || 500).json({ message: 'Terjadi kesalahan internal server.' });
});

// Start server
const startServer = async () => {
  try {
    await initDatabase();

    app.listen(PORT, () => {
      console.log(`🚀 Server berjalan di http://localhost:${PORT}`);
      console.log(`📋 API Base URL: http://localhost:${PORT}/api`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
