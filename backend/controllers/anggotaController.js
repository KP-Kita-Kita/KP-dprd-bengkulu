const { pool } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const findOrFail = require('../utils/findOrFail');
const { deleteUploadedFile } = require('../utils/fileHelper');

exports.getAll = asyncHandler(async (req, res) => {
  const { dapil, fraksi } = req.query;

  let query = 'SELECT * FROM anggota';
  const params = [];
  const conditions = [];

  if (dapil) {
    conditions.push('dapil = ?');
    params.push(dapil);
  }
  if (fraksi) {
    conditions.push('fraksi = ?');
    params.push(fraksi);
  }

  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }

  query += ' ORDER BY jabatan ASC, nama ASC';

  const [rows] = await pool.query(query, params);
  res.json(rows);
});

exports.getById = asyncHandler(async (req, res) => {
  const existing = await findOrFail(pool, { table: 'anggota', id: req.params.id, label: 'Anggota' }, res);
  if (!existing) return;
  res.json(existing);
});

exports.create = asyncHandler(async (req, res) => {
  const { nama, jabatan, dapil, daerah_pemilihan, fraksi, bio, periode } = req.body;

  if (!nama) {
    return res.status(400).json({ message: 'Nama anggota wajib diisi.' });
  }

  const foto = req.file ? `/uploads/anggota/${req.file.filename}` : null;

  const [result] = await pool.query(
    'INSERT INTO anggota (nama, jabatan, dapil, daerah_pemilihan, fraksi, foto, bio, periode) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [nama, jabatan, dapil, daerah_pemilihan, fraksi, foto, bio, periode || '2024-2029']
  );

  res.status(201).json({
    message: 'Anggota berhasil ditambahkan.',
    id: result.insertId
  });
});

exports.update = asyncHandler(async (req, res) => {
  const { nama, jabatan, dapil, daerah_pemilihan, fraksi, bio, periode } = req.body;
  const id = req.params.id;

  const existing = await findOrFail(pool, { table: 'anggota', id, label: 'Anggota' }, res);
  if (!existing) return;

  let foto = existing.foto;
  if (req.file) {
    deleteUploadedFile(foto);
    foto = `/uploads/anggota/${req.file.filename}`;
  }

  await pool.query(
    'UPDATE anggota SET nama = ?, jabatan = ?, dapil = ?, daerah_pemilihan = ?, fraksi = ?, foto = ?, bio = ?, periode = ? WHERE id = ?',
    [
      nama || existing.nama,
      jabatan || existing.jabatan,
      dapil || existing.dapil,
      daerah_pemilihan || existing.daerah_pemilihan,
      fraksi || existing.fraksi,
      foto,
      bio || existing.bio,
      periode || existing.periode,
      id
    ]
  );

  res.json({ message: 'Anggota berhasil diperbarui.' });
});

exports.delete = asyncHandler(async (req, res) => {
  const existing = await findOrFail(pool, { table: 'anggota', id: req.params.id, label: 'Anggota' }, res);
  if (!existing) return;

  deleteUploadedFile(existing.foto);

  await pool.query('DELETE FROM anggota WHERE id = ?', [req.params.id]);
  res.json({ message: 'Anggota berhasil dihapus.' });
});
