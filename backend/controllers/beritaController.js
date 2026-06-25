const { pool } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const paginateQuery = require('../utils/paginationHelper');
const findOrFail = require('../utils/findOrFail');
const { deleteUploadedFile } = require('../utils/fileHelper');

exports.getAll = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const { kategori, search } = req.query;

  const conditions = [];

  if (kategori) {
    conditions.push({ clause: 'b.kategori = ?', params: [kategori] });
  }
  if (search) {
    conditions.push({ clause: '(b.judul LIKE ? OR b.konten LIKE ?)', params: [`%${search}%`, `%${search}%`] });
  }
  if (!req.user || req.query.admin !== 'true') {
    conditions.push({ clause: 'b.is_published = true', params: [] });
  }

  const result = await paginateQuery(pool, {
    baseQuery: 'SELECT b.*, u.nama_lengkap as author_nama FROM berita b LEFT JOIN users u ON b.author_id = u.id',
    countQuery: 'SELECT COUNT(*) as total FROM berita b',
    conditions,
    orderBy: 'b.created_at DESC',
    page,
    limit,
  });

  res.json(result);
});

exports.getById = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    'SELECT b.*, u.nama_lengkap as author_nama FROM berita b LEFT JOIN users u ON b.author_id = u.id WHERE b.id = ?',
    [req.params.id]
  );

  if (rows.length === 0) {
    return res.status(404).json({ message: 'Berita tidak ditemukan.' });
  }

  res.json(rows[0]);
});

exports.create = asyncHandler(async (req, res) => {
  const { judul, konten, kategori, is_published } = req.body;

  if (!judul || !konten) {
    return res.status(400).json({ message: 'Judul dan konten wajib diisi.' });
  }

  const gambar = req.file ? `/uploads/berita/${req.file.filename}` : null;

  const [result] = await pool.query(
    'INSERT INTO berita (judul, konten, gambar, kategori, author_id, is_published) VALUES (?, ?, ?, ?, ?, ?)',
    [judul, konten, gambar, kategori || 'umum', req.user.id, is_published !== 'false']
  );

  res.status(201).json({
    message: 'Berita berhasil ditambahkan.',
    id: result.insertId
  });
});

exports.update = asyncHandler(async (req, res) => {
  const { judul, konten, kategori, is_published } = req.body;
  const id = req.params.id;

  const existing = await findOrFail(pool, { table: 'berita', id, label: 'Berita' }, res);
  if (!existing) return;

  let gambar = existing.gambar;
  if (req.file) {
    deleteUploadedFile(gambar);
    gambar = `/uploads/berita/${req.file.filename}`;
  }

  await pool.query(
    'UPDATE berita SET judul = ?, konten = ?, gambar = ?, kategori = ?, is_published = ? WHERE id = ?',
    [judul || existing.judul, konten || existing.konten, gambar, kategori || existing.kategori, is_published !== undefined ? is_published !== 'false' : existing.is_published, id]
  );

  res.json({ message: 'Berita berhasil diperbarui.' });
});

exports.delete = asyncHandler(async (req, res) => {
  const existing = await findOrFail(pool, { table: 'berita', id: req.params.id, label: 'Berita' }, res);
  if (!existing) return;

  deleteUploadedFile(existing.gambar);

  await pool.query('DELETE FROM berita WHERE id = ?', [req.params.id]);
  res.json({ message: 'Berita berhasil dihapus.' });
});
