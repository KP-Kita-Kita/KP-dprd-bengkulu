jest.mock('../../config/db', () => ({
  pool: {
    query: jest.fn(),
  },
}));

jest.mock('fs');
jest.mock('path');

const { pool } = require('../../config/db');
const fs = require('fs');
const path = require('path');
const aspirasiController = require('../../controllers/aspirasiController');

describe('aspirasiController', () => {
  let req, res;

  beforeEach(() => {
    req = { body: {}, query: {}, params: {}, user: {}, file: null };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    jest.clearAllMocks();
    path.join.mockImplementation((...args) => args.join('/'));
  });

  describe('create', () => {
    it('should return 400 if nama is missing', async () => {
      req.body = { isi: 'Aspirasi', kabupaten_id: '1', kecamatan_id: '2', kelurahan_id: '3' };

      await aspirasiController.create(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'Nama wajib diisi.' });
    });

    it('should return 400 if nama is empty/whitespace', async () => {
      req.body = { nama: '   ', isi: 'Aspirasi', kabupaten_id: '1', kecamatan_id: '2', kelurahan_id: '3' };

      await aspirasiController.create(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'Nama wajib diisi.' });
    });

    it('should return 400 if isi is missing', async () => {
      req.body = { nama: 'Budi', kabupaten_id: '1', kecamatan_id: '2', kelurahan_id: '3' };

      await aspirasiController.create(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'Isi aspirasi wajib diisi.' });
    });

    it('should return 400 if wilayah is incomplete', async () => {
      req.body = { nama: 'Budi', isi: 'Aspirasi', kabupaten_id: '1' };

      await aspirasiController.create(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Wilayah (kabupaten, kecamatan, kelurahan) wajib dipilih.',
      });
    });

    it('should return 400 for invalid kategori', async () => {
      req.body = {
        nama: 'Budi', isi: 'Aspirasi', kategori: 'invalid',
        kabupaten_id: '1', kecamatan_id: '2', kelurahan_id: '3',
      };

      await aspirasiController.create(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'Kategori tidak valid.' });
    });

    it('should create aspirasi successfully without dapil match', async () => {
      req.body = {
        nama: 'Budi', isi: 'Jalan rusak', kategori: 'infrastruktur',
        kabupaten_id: '1771', kecamatan_id: '177101', kelurahan_id: '17710101',
        kabupaten_nama: 'Kota Bengkulu', kecamatan_nama: 'Ratu Agung', kelurahan_nama: 'Anggut',
      };

      // No dapil match
      pool.query.mockResolvedValueOnce([[]]);
      // Insert aspirasi
      pool.query.mockResolvedValueOnce([{ insertId: 1 }]);

      await aspirasiController.create(req, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Aspirasi berhasil dikirim. Terima kasih atas partisipasi Anda.',
          id: 1,
        })
      );
    });

    it('should create aspirasi and distribute to dewan members', async () => {
      req.body = {
        nama: 'Budi', isi: 'Jalan rusak',
        kabupaten_id: '1771', kecamatan_id: '177101', kelurahan_id: '17710101',
      };

      // Dapil match
      pool.query.mockResolvedValueOnce([[{ dapil_id: 1 }]]);
      // Insert aspirasi
      pool.query.mockResolvedValueOnce([{ insertId: 5 }]);
      // Get anggota in dapil
      pool.query.mockResolvedValueOnce([[{ anggota_id: 10 }, { anggota_id: 11 }]]);
      // Insert aspirasi_dewan (twice)
      pool.query.mockResolvedValueOnce([{}]);
      pool.query.mockResolvedValueOnce([{}]);

      await aspirasiController.create(req, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(pool.query).toHaveBeenCalledTimes(5);
    });

    it('should handle file upload', async () => {
      req.body = {
        nama: 'Budi', isi: 'Aspirasi',
        kabupaten_id: '1', kecamatan_id: '2', kelurahan_id: '3',
      };
      req.file = { filename: 'lampiran.pdf' };

      pool.query.mockResolvedValueOnce([[]]);
      pool.query.mockResolvedValueOnce([{ insertId: 1 }]);

      await aspirasiController.create(req, res);

      expect(res.status).toHaveBeenCalledWith(201);
      const insertCall = pool.query.mock.calls[1];
      expect(insertCall[1]).toContain('/uploads/aspirasi/lampiran.pdf');
    });

    it('should return 500 on database error', async () => {
      req.body = {
        nama: 'Budi', isi: 'Aspirasi',
        kabupaten_id: '1', kecamatan_id: '2', kelurahan_id: '3',
      };
      pool.query.mockRejectedValue(new Error('DB error'));

      await aspirasiController.create(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({ message: 'Terjadi kesalahan server.' });
    });
  });

  describe('updateStatus', () => {
    it('should return 400 for invalid status', async () => {
      req.params = { id: '1' };
      req.body = { status: 'invalid' };

      await aspirasiController.updateStatus(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'Status tidak valid.' });
    });

    it('should return 404 if aspirasi not found', async () => {
      req.params = { id: '999' };
      req.body = { status: 'diproses' };
      pool.query.mockResolvedValueOnce([[]]);

      await aspirasiController.updateStatus(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({ message: 'Aspirasi tidak ditemukan.' });
    });

    it('should update status successfully', async () => {
      req.params = { id: '1' };
      req.body = { status: 'diproses', catatan_admin: 'Sedang ditinjau' };
      pool.query.mockResolvedValueOnce([[{ id: 1, catatan_admin: null }]]);
      pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);

      await aspirasiController.updateStatus(req, res);

      expect(res.json).toHaveBeenCalledWith({ message: 'Status aspirasi berhasil diperbarui.' });
    });

    it('should accept all valid statuses', async () => {
      const validStatuses = ['pending', 'diproses', 'selesai', 'ditolak'];

      for (const status of validStatuses) {
        jest.clearAllMocks();
        req.params = { id: '1' };
        req.body = { status };
        pool.query.mockResolvedValueOnce([[{ id: 1, catatan_admin: null }]]);
        pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);

        await aspirasiController.updateStatus(req, res);

        expect(res.json).toHaveBeenCalledWith({ message: 'Status aspirasi berhasil diperbarui.' });
      }
    });
  });

  describe('remove', () => {
    it('should return 404 if aspirasi not found', async () => {
      req.params = { id: '999' };
      pool.query.mockResolvedValueOnce([[]]);

      await aspirasiController.remove(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({ message: 'Aspirasi tidak ditemukan.' });
    });

    it('should delete aspirasi without lampiran', async () => {
      req.params = { id: '1' };
      pool.query.mockResolvedValueOnce([[{ lampiran: null }]]);
      pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);

      await aspirasiController.remove(req, res);

      expect(res.json).toHaveBeenCalledWith({ message: 'Aspirasi berhasil dihapus.' });
      expect(fs.unlinkSync).not.toHaveBeenCalled();
    });

    it('should delete aspirasi and its lampiran file', async () => {
      req.params = { id: '1' };
      pool.query.mockResolvedValueOnce([[{ lampiran: '/uploads/aspirasi/file.pdf' }]]);
      pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);
      fs.existsSync.mockReturnValue(true);

      await aspirasiController.remove(req, res);

      expect(fs.existsSync).toHaveBeenCalled();
      expect(fs.unlinkSync).toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith({ message: 'Aspirasi berhasil dihapus.' });
    });

    it('should not fail if lampiran file does not exist on disk', async () => {
      req.params = { id: '1' };
      pool.query.mockResolvedValueOnce([[{ lampiran: '/uploads/aspirasi/missing.pdf' }]]);
      pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);
      fs.existsSync.mockReturnValue(false);

      await aspirasiController.remove(req, res);

      expect(fs.unlinkSync).not.toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith({ message: 'Aspirasi berhasil dihapus.' });
    });
  });

  describe('getAll', () => {
    it('should return paginated data with defaults', async () => {
      req.query = {};
      pool.query.mockResolvedValueOnce([[{ id: 1, nama: 'Budi', isi: 'Test' }]]);
      pool.query.mockResolvedValueOnce([[{ total: 1 }]]);

      await aspirasiController.getAll(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.any(Array),
          pagination: expect.objectContaining({
            page: 1,
            limit: 20,
            total: 1,
            totalPages: 1,
          }),
        })
      );
    });

    it('should apply status filter', async () => {
      req.query = { status: 'pending' };
      pool.query.mockResolvedValueOnce([[]]);
      pool.query.mockResolvedValueOnce([[{ total: 0 }]]);

      await aspirasiController.getAll(req, res);

      const queryStr = pool.query.mock.calls[0][0];
      expect(queryStr).toContain('a.status = ?');
    });

    it('should apply search filter', async () => {
      req.query = { search: 'jalan' };
      pool.query.mockResolvedValueOnce([[]]);
      pool.query.mockResolvedValueOnce([[{ total: 0 }]]);

      await aspirasiController.getAll(req, res);

      const queryStr = pool.query.mock.calls[0][0];
      expect(queryStr).toContain('a.isi LIKE ?');
    });

    it('should handle custom pagination', async () => {
      req.query = { page: '2', limit: '5' };
      pool.query.mockResolvedValueOnce([[]]);
      pool.query.mockResolvedValueOnce([[{ total: 10 }]]);

      await aspirasiController.getAll(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          pagination: expect.objectContaining({
            page: 2,
            limit: 5,
            total: 10,
            totalPages: 2,
          }),
        })
      );
    });
  });

  describe('getDewan', () => {
    it('should return 400 if anggota_id is not linked', async () => {
      req.user = { anggota_id: null };
      req.query = {};

      await aspirasiController.getDewan(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Akun Anda belum terhubung dengan data anggota DPRD.',
      });
    });

    it('should return paginated dewan aspirasi', async () => {
      req.user = { anggota_id: 5 };
      req.query = {};
      pool.query.mockResolvedValueOnce([[{ id: 1, nama: 'Budi', isi: 'Test', dibaca: false }]]);
      pool.query.mockResolvedValueOnce([[{ total: 1 }]]);

      await aspirasiController.getDewan(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.any(Array),
          pagination: expect.objectContaining({ page: 1 }),
        })
      );
    });
  });

  describe('updateDewanStatus', () => {
    it('should return 400 if anggota_id is not linked', async () => {
      req.user = { anggota_id: null };
      req.params = { id: '1' };
      req.body = { status: 'diproses' };

      await aspirasiController.updateDewanStatus(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
    });

    it('should return 403 if aspirasi is not assigned to this dewan', async () => {
      req.user = { anggota_id: 5 };
      req.params = { id: '1' };
      req.body = { status: 'diproses' };
      pool.query.mockResolvedValueOnce([[]]);

      await aspirasiController.updateDewanStatus(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Anda tidak memiliki akses ke aspirasi ini.',
      });
    });

    it('should return 400 for invalid status', async () => {
      req.user = { anggota_id: 5 };
      req.params = { id: '1' };
      req.body = { status: 'invalid' };
      pool.query.mockResolvedValueOnce([[{ aspirasi_id: 1, anggota_id: 5 }]]);

      await aspirasiController.updateDewanStatus(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'Status tidak valid.' });
    });

    it('should update status and mark as read', async () => {
      req.user = { anggota_id: 5 };
      req.params = { id: '1' };
      req.body = { status: 'selesai' };
      pool.query.mockResolvedValueOnce([[{ aspirasi_id: 1, anggota_id: 5 }]]);
      pool.query.mockResolvedValueOnce([{}]);
      pool.query.mockResolvedValueOnce([{}]);

      await aspirasiController.updateDewanStatus(req, res);

      expect(res.json).toHaveBeenCalledWith({ message: 'Status aspirasi berhasil diperbarui.' });
      expect(pool.query).toHaveBeenCalledTimes(3);
    });
  });

  describe('getStats', () => {
    it('should return statistics', async () => {
      pool.query.mockResolvedValueOnce([[{ total: 10 }]]);
      pool.query.mockResolvedValueOnce([[
        { status: 'pending', count: 5 },
        { status: 'diproses', count: 3 },
        { status: 'selesai', count: 2 },
      ]]);
      pool.query.mockResolvedValueOnce([[{ dapil: 'Bengkulu 1', count: 6 }]]);
      pool.query.mockResolvedValueOnce([[{ kategori: 'infrastruktur', count: 4 }]]);

      await aspirasiController.getStats(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          total: 10,
          byStatus: expect.objectContaining({
            pending: 5,
            diproses: 3,
            selesai: 2,
            ditolak: 0,
          }),
          byDapil: expect.any(Array),
          byKategori: expect.any(Array),
        })
      );
    });
  });
});
