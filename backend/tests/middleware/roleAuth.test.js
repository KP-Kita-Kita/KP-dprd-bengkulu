const roleAuth = require('../../middleware/roleAuth');

describe('roleAuth middleware', () => {
  let req, res, next;

  beforeEach(() => {
    req = {};
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    next = jest.fn();
  });

  it('should return 401 if req.user is not set', () => {
    const middleware = roleAuth('admin');

    middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      message: 'Akses ditolak. Silakan login terlebih dahulu.',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 403 if user role is not in allowedRoles', () => {
    req.user = { id: 1, role: 'dewan' };
    const middleware = roleAuth('admin');

    middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({
      message: 'Anda tidak memiliki izin untuk mengakses fitur ini.',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('should call next() if user role matches single allowed role', () => {
    req.user = { id: 1, role: 'admin' };
    const middleware = roleAuth('admin');

    middleware(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('should call next() if user role matches one of multiple allowed roles', () => {
    req.user = { id: 1, role: 'dewan' };
    const middleware = roleAuth('admin', 'dewan');

    middleware(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('should reject if user role does not match any of multiple allowed roles', () => {
    req.user = { id: 1, role: 'guest' };
    const middleware = roleAuth('admin', 'dewan');

    middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });
});
