const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Mock the database pool
jest.mock('../../config/db', () => ({
  pool: {
    query: jest.fn(),
  },
}));

const { pool } = require('../../config/db');
const authController = require('../../controllers/authController');

describe('authController', () => {
  let req, res;

  beforeEach(() => {
    process.env.JWT_SECRET = 'test-secret';
    req = { body: {}, user: {} };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    jest.clearAllMocks();
  });

  describe('login', () => {
    it('should return 400 if username is missing', async () => {
      req.body = { password: 'pass123' };

      await authController.login(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Username dan password wajib diisi.',
      });
    });

    it('should return 400 if password is missing', async () => {
      req.body = { username: 'admin' };

      await authController.login(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Username dan password wajib diisi.',
      });
    });

    it('should return 401 if user is not found', async () => {
      req.body = { username: 'nonexistent', password: 'pass123' };
      pool.query.mockResolvedValue([[]]);

      await authController.login(req, res);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Username atau password salah.',
      });
    });

    it('should return 401 if password does not match', async () => {
      req.body = { username: 'admin', password: 'wrongpass' };
      const hashedPassword = await bcrypt.hash('correctpass', 10);
      pool.query.mockResolvedValue([[{
        id: 1,
        username: 'admin',
        password: hashedPassword,
        role: 'admin',
        nama_lengkap: 'Admin User',
        anggota_id: null,
      }]]);

      await authController.login(req, res);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Username atau password salah.',
      });
    });

    it('should return token and user data on successful login', async () => {
      const password = 'correctpass';
      const hashedPassword = await bcrypt.hash(password, 10);
      req.body = { username: 'admin', password };
      pool.query.mockResolvedValue([[{
        id: 1,
        username: 'admin',
        password: hashedPassword,
        role: 'admin',
        nama_lengkap: 'Admin User',
        anggota_id: null,
      }]]);

      await authController.login(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Login berhasil',
          token: expect.any(String),
          user: expect.objectContaining({
            id: 1,
            username: 'admin',
            nama_lengkap: 'Admin User',
            role: 'admin',
            anggota_id: null,
          }),
        })
      );
    });

    it('should return valid JWT token on successful login', async () => {
      const password = 'pass123';
      const hashedPassword = await bcrypt.hash(password, 10);
      req.body = { username: 'admin', password };
      pool.query.mockResolvedValue([[{
        id: 1,
        username: 'admin',
        password: hashedPassword,
        role: 'admin',
        nama_lengkap: 'Admin',
        anggota_id: null,
      }]]);

      await authController.login(req, res);

      const responseData = res.json.mock.calls[0][0];
      const decoded = jwt.verify(responseData.token, 'test-secret');
      expect(decoded.id).toBe(1);
      expect(decoded.username).toBe('admin');
      expect(decoded.role).toBe('admin');
    });

    it('should return 500 on database error', async () => {
      req.body = { username: 'admin', password: 'pass' };
      pool.query.mockRejectedValue(new Error('DB connection failed'));

      await authController.login(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Terjadi kesalahan server.',
      });
    });
  });

  describe('getMe', () => {
    it('should return user data for valid authenticated user', async () => {
      req.user = { id: 1 };
      pool.query.mockResolvedValue([[{
        id: 1,
        username: 'admin',
        nama_lengkap: 'Admin User',
        role: 'admin',
        anggota_id: null,
        created_at: '2024-01-01',
      }]]);

      await authController.getMe(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 1,
          username: 'admin',
          nama_lengkap: 'Admin User',
          role: 'admin',
        })
      );
    });

    it('should return 404 if user is not found', async () => {
      req.user = { id: 999 };
      pool.query.mockResolvedValue([[]]);

      await authController.getMe(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        message: 'User tidak ditemukan.',
      });
    });

    it('should return 500 on database error', async () => {
      req.user = { id: 1 };
      pool.query.mockRejectedValue(new Error('DB error'));

      await authController.getMe(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Terjadi kesalahan server.',
      });
    });
  });
});
