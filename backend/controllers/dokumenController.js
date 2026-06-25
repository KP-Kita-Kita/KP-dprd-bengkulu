const { pool } = require('../config/db');
const fs = require('fs');
const path = require('path');
const asyncHandler = require('../utils/asyncHandler');
const paginateQuery = require('../utils/paginationHelper');
const findOrFail = require('../utils/findOrFail');
const { deleteUploadedFile } = require('../utils/fileHelper');

// Kategori
exports.getKategori = asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM kategori_dokumen ORDER BY nama ASC');
  res.json(rows);
});

exports.createKategori = asyncHandler(async (req, res) => {
  const { nama, deskripsi } = req.body;
  if (!nama) {
    return res.status(400).json({ message: 'Nama kategori wajib diisi.' });
  }

  try {
    const [result] = await pool.query(
      'INSERT INTO kategori_dokumen (nama, deskripsi) VALUES (?, ?)',
      [nama, deskripsi || null]
    );
    res.status(201).json({ message: 'Kategori berhasil ditambahkan.', id: result.insertId });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: 'Kategori dengan nama tersebut sudah ada.' });
    }
    throw error;
  }
});

// Dokumen
exports.getAll = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const { kategori_id, tahun, search, sort } = req.query;

  const conditions = [];

  if (kategori_id) {
    conditions.push({ clause: 'd.kategori_id = ?', params: [kategori_id] });
  }
  if (tahun) {
    conditions.push({ clause: 'd.tahun = ?', params: [tahun] });
  }
  if (search) {
    conditions.push({ clause: '(d.judul LIKE ? OR d.deskripsi LIKE ?)', params: [`%${search}%`, `%${search}%`] });
  }

  let orderBy = 'd.created_at DESC';
  if (sort === 'oldest') orderBy = 'd.created_at ASC';
  else if (sort === 'title') orderBy = 'd.judul ASC';

  const result = await paginateQuery(pool, {
    baseQuery: 'SELECT d.*, k.nama as kategori_nama, u.nama_lengkap as uploaded_by_nama FROM dokumen d LEFT JOIN kategori_dokumen k ON d.kategori_id = k.id LEFT JOIN users u ON d.uploaded_by = u.id',
    countQuery: 'SELECT COUNT(*) as total FROM dokumen d',
    conditions,
    orderBy,
    page,
    limit,
  });

  // Enrich with file_size from filesystem
  result.data = result.data.map(row => {
    let file_size = null;
    if (row.file_path) {
      try {
        const fullPath = path.join(__dirname, '..', row.file_path);
        if (fs.existsSync(fullPath)) {
          const stats = fs.statSync(fullPath);
          file_size = stats.size;
        }
      } catch (e) { /* skip */ }
    }
    return { ...row, file_size };
  });

  res.json(result);
});

exports.create = asyncHandler(async (req, res) => {
  const { judul, deskripsi, kategori_id, tahun } = req.body;

  if (!judul || !req.file) {
    return res.status(400).json({ message: 'Judul dan file dokumen wajib diisi.' });
  }

  const file_path = `/uploads/dokumen/${req.file.filename}`;

  const [result] = await pool.query(
    'INSERT INTO dokumen (judul, deskripsi, file_path, kategori_id, tahun, uploaded_by) VALUES (?, ?, ?, ?, ?, ?)',
    [judul, deskripsi, file_path, kategori_id || null, tahun, req.user.id]
  );

  res.status(201).json({ message: 'Dokumen berhasil diupload.', id: result.insertId });
});

exports.update = asyncHandler(async (req, res) => {
  const { judul, deskripsi, kategori_id, tahun } = req.body;
  const id = req.params.id;

  const existing = await findOrFail(pool, { table: 'dokumen', id, label: 'Dokumen' }, res);
  if (!existing) return;

  let file_path = existing.file_path;
  if (req.file) {
    deleteUploadedFile(file_path);
    file_path = `/uploads/dokumen/${req.file.filename}`;
  }

  await pool.query(
    'UPDATE dokumen SET judul = ?, deskripsi = ?, file_path = ?, kategori_id = ?, tahun = ? WHERE id = ?',
    [judul || existing.judul, deskripsi || existing.deskripsi, file_path, kategori_id || existing.kategori_id, tahun || existing.tahun, id]
  );

  res.json({ message: 'Dokumen berhasil diperbarui.' });
});

exports.delete = asyncHandler(async (req, res) => {
  const existing = await findOrFail(pool, { table: 'dokumen', id: req.params.id, label: 'Dokumen' }, res);
  if (!existing) return;

  deleteUploadedFile(existing.file_path);

  await pool.query('DELETE FROM dokumen WHERE id = ?', [req.params.id]);
  res.json({ message: 'Dokumen berhasil dihapus.' });
});
