jest.mock('../../config/db', () => ({
  pool: {
    query: jest.fn(),
  },
}));

const { pool } = require('../../config/db');
const agendaController = require('../../controllers/agendaController');

describe('agendaController', () => {
  let req, res;

  beforeEach(() => {
    req = { body: {}, query: {}, params: {}, user: { id: 1 } };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should return 400 if judul is missing', async () => {
      req.body = { waktu_mulai: '2025-01-01 08:00', waktu_selesai: '2025-01-01 10:00' };

      await agendaController.create(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Judul, waktu mulai, dan waktu selesai wajib diisi.',
      });
    });

    it('should return 400 if waktu_mulai is missing', async () => {
      req.body = { judul: 'Rapat', waktu_selesai: '2025-01-01 10:00' };

      await agendaController.create(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Judul, waktu mulai, dan waktu selesai wajib diisi.',
      });
    });

    it('should return 400 if waktu_selesai is before waktu_mulai', async () => {
      req.body = {
        judul: 'Rapat',
        waktu_mulai: '2025-01-01 10:00',
        waktu_selesai: '2025-01-01 08:00',
      };

      await agendaController.create(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Waktu selesai harus setelah waktu mulai.',
      });
    });

    it('should return 400 if waktu_selesai equals waktu_mulai', async () => {
      req.body = {
        judul: 'Rapat',
        waktu_mulai: '2025-01-01 10:00',
        waktu_selesai: '2025-01-01 10:00',
      };

      await agendaController.create(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Waktu selesai harus setelah waktu mulai.',
      });
    });

    it('should return 400 for invalid kategori', async () => {
      req.body = {
        judul: 'Rapat',
        waktu_mulai: '2025-01-01 08:00',
        waktu_selesai: '2025-01-01 10:00',
        kategori: 'InvalidKategori',
      };

      await agendaController.create(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'Kategori tidak valid.' });
    });

    it('should return 400 for invalid komisi', async () => {
      req.body = {
        judul: 'Rapat',
        waktu_mulai: '2025-01-01 08:00',
        waktu_selesai: '2025-01-01 10:00',
        komisi: 'Komisi V',
      };

      await agendaController.create(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'Komisi tidak valid.' });
    });

    it('should create agenda successfully with minimal data', async () => {
      req.body = {
        judul: 'Rapat Paripurna',
        waktu_mulai: '2025-01-01 08:00',
        waktu_selesai: '2025-01-01 10:00',
      };
      pool.query.mockResolvedValue([{ insertId: 1 }]);

      await agendaController.create(req, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Agenda berhasil ditambahkan.',
        id: 1,
      });
    });

    it('should create agenda with all fields', async () => {
      req.body = {
        judul: 'Rapat Paripurna',
        deskripsi: 'Pembahasan APBD',
        waktu_mulai: '2025-01-01 08:00',
        waktu_selesai: '2025-01-01 10:00',
        lokasi: 'Gedung DPRD',
        kategori: 'Masa Sidang',
        komisi: 'Komisi I',
        link_streaming: 'https://youtube.com/live',
        status: 'Berlangsung',
      };
      pool.query.mockResolvedValue([{ insertId: 2 }]);

      await agendaController.create(req, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Agenda berhasil ditambahkan.',
        id: 2,
      });
    });

    it('should return 500 on database error', async () => {
      req.body = {
        judul: 'Rapat',
        waktu_mulai: '2025-01-01 08:00',
        waktu_selesai: '2025-01-01 10:00',
      };
      pool.query.mockRejectedValue(new Error('DB error'));

      await agendaController.create(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  describe('update', () => {
    it('should return 404 if agenda not found', async () => {
      req.params = { id: '999' };
      req.body = { judul: 'Updated' };
      pool.query.mockResolvedValueOnce([[]]);

      await agendaController.update(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({ message: 'Agenda tidak ditemukan.' });
    });

    it('should return 400 if new waktu_selesai is before waktu_mulai', async () => {
      req.params = { id: '1' };
      req.body = { waktu_selesai: '2025-01-01 07:00' };
      pool.query.mockResolvedValueOnce([[{
        id: 1,
        judul: 'Rapat',
        waktu_mulai: '2025-01-01 08:00',
        waktu_selesai: '2025-01-01 10:00',
      }]]);

      await agendaController.update(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Waktu selesai harus setelah waktu mulai.',
      });
    });

    it('should update agenda successfully', async () => {
      req.params = { id: '1' };
      req.body = { judul: 'Rapat Updated', status: 'Selesai' };
      pool.query.mockResolvedValueOnce([[{
        id: 1,
        judul: 'Rapat',
        deskripsi: 'Desc',
        waktu_mulai: '2025-01-01 08:00',
        waktu_selesai: '2025-01-01 10:00',
        lokasi: 'Gedung',
        kategori: 'Agenda',
        komisi: null,
        link_streaming: null,
        status: 'Menunggu',
      }]]);
      pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);

      await agendaController.update(req, res);

      expect(res.json).toHaveBeenCalledWith({ message: 'Agenda berhasil diperbarui.' });
    });
  });

  describe('delete', () => {
    it('should return 404 if agenda not found', async () => {
      req.params = { id: '999' };
      pool.query.mockResolvedValueOnce([[]]);

      await agendaController.delete(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({ message: 'Agenda tidak ditemukan.' });
    });

    it('should delete agenda successfully', async () => {
      req.params = { id: '1' };
      pool.query.mockResolvedValueOnce([[{ id: 1 }]]);
      pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);

      await agendaController.delete(req, res);

      expect(res.json).toHaveBeenCalledWith({ message: 'Agenda berhasil dihapus.' });
    });
  });

  describe('getAll', () => {
    it('should return paginated list with defaults', async () => {
      req.query = {};
      pool.query.mockResolvedValueOnce([[{ id: 1, judul: 'Rapat' }]]);
      pool.query.mockResolvedValueOnce([[{ total: 1 }]]);

      await agendaController.getAll(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.any(Array),
          pagination: expect.objectContaining({
            page: 1,
            limit: 20,
            total: 1,
          }),
        })
      );
    });

    it('should apply filters', async () => {
      req.query = { status: 'Menunggu', kategori: 'Agenda', search: 'rapat', bulan: '1', tahun: '2025' };
      pool.query.mockResolvedValueOnce([[]]);
      pool.query.mockResolvedValueOnce([[{ total: 0 }]]);

      await agendaController.getAll(req, res);

      const queryStr = pool.query.mock.calls[0][0];
      expect(queryStr).toContain('a.status = ?');
      expect(queryStr).toContain('a.kategori = ?');
      expect(queryStr).toContain('a.judul LIKE ?');
    });
  });

  describe('getPublic', () => {
    it('should return public agenda with month/year filter', async () => {
      req.query = { bulan: '6', tahun: '2025' };
      pool.query.mockResolvedValueOnce([[{ id: 1, judul: 'Rapat' }]]);

      await agendaController.getPublic(req, res);

      expect(res.json).toHaveBeenCalledWith([{ id: 1, judul: 'Rapat' }]);
    });

    it('should return public agenda with default filter (future events)', async () => {
      req.query = {};
      pool.query.mockResolvedValueOnce([[]]);

      await agendaController.getPublic(req, res);

      const queryStr = pool.query.mock.calls[0][0];
      expect(queryStr).toContain('waktu_selesai >= NOW()');
    });

    it('should limit results when limit param provided', async () => {
      req.query = { limit: '5' };
      pool.query.mockResolvedValueOnce([[]]);

      await agendaController.getPublic(req, res);

      const queryStr = pool.query.mock.calls[0][0];
      expect(queryStr).toContain('LIMIT ?');
    });
  });

  describe('getTerdekat', () => {
    it('should return upcoming agenda items', async () => {
      pool.query.mockResolvedValueOnce([[
        { id: 1, judul: 'Rapat 1' },
        { id: 2, judul: 'Rapat 2' },
      ]]);

      await agendaController.getTerdekat(req, res);

      expect(res.json).toHaveBeenCalledWith([
        { id: 1, judul: 'Rapat 1' },
        { id: 2, judul: 'Rapat 2' },
      ]);
    });

    it('should return 500 on database error', async () => {
      pool.query.mockRejectedValue(new Error('DB error'));

      await agendaController.getTerdekat(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });
});
