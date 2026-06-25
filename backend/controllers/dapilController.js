const { pool } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const findOrFail = require('../utils/findOrFail');

// GET /api/dapil — Lihat semua dapil + wilayah + anggota
exports.getAll = asyncHandler(async (req, res) => {
  const [dapils] = await pool.query('SELECT * FROM dapil ORDER BY nama ASC');

  const result = [];
  for (const dapil of dapils) {
    const [wilayah] = await pool.query(
      'SELECT * FROM dapil_wilayah WHERE dapil_id = ?', [dapil.id]
    );
    const [anggota] = await pool.query(
      `SELECT da.*, a.nama, a.jabatan, a.fraksi, a.foto
       FROM dapil_anggota da
       JOIN anggota a ON da.anggota_id = a.id
       WHERE da.dapil_id = ?`, [dapil.id]
    );
    result.push({
      ...dapil,
      wilayah,
      anggota: anggota.map(a => ({
        id: a.anggota_id,
        nama: a.nama,
        jabatan: a.jabatan,
        fraksi: a.fraksi,
        foto: a.foto
      }))
    });
  }

  res.json(result);
});

// POST /api/dapil — Buat dapil baru
exports.create = asyncHandler(async (req, res) => {
  const { nama, deskripsi, wilayah, anggota_ids } = req.body;

  if (!nama) {
    return res.status(400).json({ message: 'Nama dapil wajib diisi.' });
  }

  try {
    const [result] = await pool.query(
      'INSERT INTO dapil (nama, deskripsi) VALUES (?, ?)',
      [nama, deskripsi || null]
    );
    const dapilId = result.insertId;

    if (wilayah && Array.isArray(wilayah)) {
      for (const wil of wilayah) {
        await pool.query(
          'INSERT INTO dapil_wilayah (dapil_id, kabupaten_id, kabupaten_nama) VALUES (?, ?, ?)',
          [dapilId, wil.id, wil.nama]
        );
      }
    }

    if (anggota_ids && Array.isArray(anggota_ids)) {
      for (const anggotaId of anggota_ids) {
        await pool.query(
          'INSERT INTO dapil_anggota (dapil_id, anggota_id) VALUES (?, ?)',
          [dapilId, anggotaId]
        );
      }
    }

    res.status(201).json({ message: 'Dapil berhasil ditambahkan.', id: dapilId });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: 'Nama dapil atau wilayah sudah terdaftar.' });
    }
    throw error;
  }
});

// PUT /api/dapil/:id — Edit dapil
exports.update = asyncHandler(async (req, res) => {
  const { nama, deskripsi, wilayah, anggota_ids } = req.body;
  const id = req.params.id;

  const existing = await findOrFail(pool, { table: 'dapil', id, label: 'Dapil' }, res);
  if (!existing) return;

  try {
    await pool.query(
      'UPDATE dapil SET nama = ?, deskripsi = ? WHERE id = ?',
      [nama || existing.nama, deskripsi !== undefined ? deskripsi : existing.deskripsi, id]
    );

    if (wilayah && Array.isArray(wilayah)) {
      await pool.query('DELETE FROM dapil_wilayah WHERE dapil_id = ?', [id]);
      for (const wil of wilayah) {
        await pool.query(
          'INSERT INTO dapil_wilayah (dapil_id, kabupaten_id, kabupaten_nama) VALUES (?, ?, ?)',
          [id, wil.id, wil.nama]
        );
      }
    }

    if (anggota_ids && Array.isArray(anggota_ids)) {
      await pool.query('DELETE FROM dapil_anggota WHERE dapil_id = ?', [id]);
      for (const anggotaId of anggota_ids) {
        await pool.query(
          'INSERT INTO dapil_anggota (dapil_id, anggota_id) VALUES (?, ?)',
          [id, anggotaId]
        );
      }
    }

    res.json({ message: 'Dapil berhasil diperbarui.' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: 'Nama dapil atau wilayah sudah terdaftar.' });
    }
    throw error;
  }
});

// DELETE /api/dapil/:id — Hapus dapil
exports.delete = asyncHandler(async (req, res) => {
  const existing = await findOrFail(pool, { table: 'dapil', id: req.params.id, label: 'Dapil' }, res);
  if (!existing) return;

  await pool.query('DELETE FROM dapil WHERE id = ?', [req.params.id]);
  res.json({ message: 'Dapil berhasil dihapus.' });
});
