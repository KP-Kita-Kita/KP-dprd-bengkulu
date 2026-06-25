const { pool } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const paginateQuery = require('../utils/paginationHelper');
const findOrFail = require('../utils/findOrFail');

// ==================== PUBLIC ====================

exports.getPublic = asyncHandler(async (req, res) => {
  const { bulan, tahun, limit } = req.query;

  let query = `
    SELECT id, judul, deskripsi, waktu_mulai, waktu_selesai,
           lokasi, kategori, komisi, link_streaming, status
    FROM agenda
  `;
  const params = [];
  const conditions = [];

  if (bulan && tahun) {
    conditions.push('MONTH(waktu_mulai) = ? AND YEAR(waktu_mulai) = ?');
    params.push(parseInt(bulan), parseInt(tahun));
  } else {
    conditions.push('waktu_selesai >= NOW() - INTERVAL 1 DAY');
  }

  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }

  query += ' ORDER BY waktu_mulai ASC';

  if (limit) {
    query += ' LIMIT ?';
    params.push(parseInt(limit));
  }

  const [rows] = await pool.query(query, params);
  res.json(rows);
});

exports.getTerdekat = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`
    SELECT id, judul, waktu_mulai, waktu_selesai, lokasi, kategori, komisi, status, link_streaming
    FROM agenda
    WHERE waktu_mulai >= NOW() AND status != 'Selesai' AND status != 'Ditunda'
    ORDER BY waktu_mulai ASC
    LIMIT 3
  `);
  res.json(rows);
});

// ==================== ADMIN ====================

exports.getAll = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const { status, kategori, search, bulan, tahun } = req.query;

  const conditions = [];

  if (status) {
    conditions.push({ clause: 'a.status = ?', params: [status] });
  }
  if (kategori) {
    conditions.push({ clause: 'a.kategori = ?', params: [kategori] });
  }
  if (search) {
    conditions.push({ clause: '(a.judul LIKE ? OR a.lokasi LIKE ?)', params: [`%${search}%`, `%${search}%`] });
  }
  if (bulan && tahun) {
    conditions.push({ clause: 'MONTH(a.waktu_mulai) = ? AND YEAR(a.waktu_mulai) = ?', params: [parseInt(bulan), parseInt(tahun)] });
  }

  const result = await paginateQuery(pool, {
    baseQuery: `SELECT a.*, u.nama_lengkap as created_by_nama FROM agenda a LEFT JOIN users u ON a.created_by = u.id`,
    countQuery: 'SELECT COUNT(*) as total FROM agenda a',
    conditions,
    orderBy: 'a.waktu_mulai DESC',
    page,
    limit,
  });

  res.json(result);
});

exports.create = asyncHandler(async (req, res) => {
  const { judul, deskripsi, waktu_mulai, waktu_selesai, lokasi, kategori, komisi, link_streaming, status } = req.body;

  if (!judul || !waktu_mulai || !waktu_selesai) {
    return res.status(400).json({ message: 'Judul, waktu mulai, dan waktu selesai wajib diisi.' });
  }

  if (new Date(waktu_selesai) <= new Date(waktu_mulai)) {
    return res.status(400).json({ message: 'Waktu selesai harus setelah waktu mulai.' });
  }

  const validKategori = ['Agenda', 'Masa Sidang', 'Reses'];
  if (kategori && !validKategori.includes(kategori)) {
    return res.status(400).json({ message: 'Kategori tidak valid.' });
  }

  const validKomisi = ['Komisi I', 'Komisi II', 'Komisi III', 'Komisi IV'];
  if (komisi && !validKomisi.includes(komisi)) {
    return res.status(400).json({ message: 'Komisi tidak valid.' });
  }

  const [result] = await pool.query(
    `INSERT INTO agenda (judul, deskripsi, waktu_mulai, waktu_selesai, lokasi, kategori, komisi, link_streaming, status, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [judul, deskripsi || null, waktu_mulai, waktu_selesai, lokasi || null,
     kategori || 'Agenda', komisi || null, link_streaming || null, status || 'Menunggu', req.user.id]
  );

  res.status(201).json({ message: 'Agenda berhasil ditambahkan.', id: result.insertId });
});

exports.update = asyncHandler(async (req, res) => {
  const { judul, deskripsi, waktu_mulai, waktu_selesai, lokasi, kategori, komisi, link_streaming, status } = req.body;
  const id = req.params.id;

  const existing = await findOrFail(pool, { table: 'agenda', id, label: 'Agenda' }, res);
  if (!existing) return;

  const newMulai = waktu_mulai || existing.waktu_mulai;
  const newSelesai = waktu_selesai || existing.waktu_selesai;

  if (new Date(newSelesai) <= new Date(newMulai)) {
    return res.status(400).json({ message: 'Waktu selesai harus setelah waktu mulai.' });
  }

  await pool.query(
    `UPDATE agenda SET judul = ?, deskripsi = ?, waktu_mulai = ?, waktu_selesai = ?,
     lokasi = ?, kategori = ?, komisi = ?, link_streaming = ?, status = ? WHERE id = ?`,
    [
      judul || existing.judul,
      deskripsi !== undefined ? deskripsi : existing.deskripsi,
      newMulai, newSelesai,
      lokasi !== undefined ? lokasi : existing.lokasi,
      kategori || existing.kategori,
      komisi !== undefined ? (komisi || null) : existing.komisi,
      link_streaming !== undefined ? link_streaming : existing.link_streaming,
      status || existing.status,
      id
    ]
  );

  res.json({ message: 'Agenda berhasil diperbarui.' });
});

exports.delete = asyncHandler(async (req, res) => {
  const existing = await findOrFail(pool, { table: 'agenda', id: req.params.id, label: 'Agenda', columns: 'id' }, res);
  if (!existing) return;

  await pool.query('DELETE FROM agenda WHERE id = ?', [req.params.id]);
  res.json({ message: 'Agenda berhasil dihapus.' });
});
