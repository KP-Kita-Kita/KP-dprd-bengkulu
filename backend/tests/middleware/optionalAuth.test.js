const jwt = require('jsonwebtoken');
const optionalAuthMiddleware = require('../../middleware/optionalAuth');

describe('optionalAuthMiddleware', () => {
  let req, res, next;

  beforeEach(() => {
    process.env.JWT_SECRET = 'test-secret';
    req = { headers: {} };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    next = jest.fn();
  });

  it('should call next() without setting req.user if no auth header', () => {
    optionalAuthMiddleware(req, res, next);

    expect(req.user).toBeUndefined();
    expect(next).toHaveBeenCalled();
  });

  it('should call next() without setting req.user if header does not start with Bearer', () => {
    req.headers.authorization = 'Basic abc';

    optionalAuthMiddleware(req, res, next);

    expect(req.user).toBeUndefined();
    expect(next).toHaveBeenCalled();
  });

  it('should call next() without setting req.user if token is invalid', () => {
    req.headers.authorization = 'Bearer invalid-token';

    optionalAuthMiddleware(req, res, next);

    expect(req.user).toBeUndefined();
    expect(next).toHaveBeenCalled();
  });

  it('should set req.user and call next() for valid token', () => {
    const payload = { id: 1, username: 'admin', role: 'admin' };
    const token = jwt.sign(payload, 'test-secret', { expiresIn: '1h' });
    req.headers.authorization = `Bearer ${token}`;

    optionalAuthMiddleware(req, res, next);

    expect(req.user).toBeDefined();
    expect(req.user.id).toBe(1);
    expect(req.user.role).toBe('admin');
    expect(next).toHaveBeenCalled();
  });

  it('should not return an error response for expired tokens', () => {
    const token = jwt.sign({ id: 1 }, 'test-secret', { expiresIn: '-1h' });
    req.headers.authorization = `Bearer ${token}`;

    optionalAuthMiddleware(req, res, next);

    expect(req.user).toBeUndefined();
    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });
});
