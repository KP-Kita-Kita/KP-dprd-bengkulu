const { createRateLimit } = require('../../middleware/rateLimit');

describe('createRateLimit middleware', () => {
  let req, res, next;

  beforeEach(() => {
    req = {
      ip: '127.0.0.1',
      originalUrl: '/api/aspirasi',
      connection: { remoteAddress: '127.0.0.1' },
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    next = jest.fn();
  });

  it('should allow first request', () => {
    const middleware = createRateLimit(2, 60000);

    middleware(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('should allow requests within the limit', () => {
    const middleware = createRateLimit(3, 60000);

    // Use unique URL to avoid collision with other tests
    req.originalUrl = '/api/test-within-limit';

    middleware(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);

    middleware(req, res, next);
    expect(next).toHaveBeenCalledTimes(2);

    middleware(req, res, next);
    expect(next).toHaveBeenCalledTimes(3);
  });

  it('should block requests exceeding the limit', () => {
    const middleware = createRateLimit(2, 60000);

    req.originalUrl = '/api/test-exceed';

    middleware(req, res, next);
    middleware(req, res, next);

    // Reset mocks for the third call
    next.mockClear();
    res.status.mockClear();

    middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(429);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.stringContaining('Terlalu banyak permintaan'),
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  it('should use different keys for different IPs', () => {
    const middleware = createRateLimit(1, 60000);

    req.originalUrl = '/api/test-ip';
    req.ip = '192.168.1.1';
    middleware(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);

    req.ip = '192.168.1.2';
    middleware(req, res, next);
    expect(next).toHaveBeenCalledTimes(2);
  });

  it('should use different keys for different URLs', () => {
    const middleware = createRateLimit(1, 60000);

    req.originalUrl = '/api/test-url-1';
    middleware(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);

    req.originalUrl = '/api/test-url-2';
    middleware(req, res, next);
    expect(next).toHaveBeenCalledTimes(2);
  });

  it('should reset after window expires', () => {
    jest.useFakeTimers();
    const windowMs = 1000;
    const middleware = createRateLimit(1, windowMs);

    req.originalUrl = '/api/test-expire';

    middleware(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);

    // Advance time beyond window
    jest.advanceTimersByTime(windowMs + 1);

    middleware(req, res, next);
    expect(next).toHaveBeenCalledTimes(2);

    jest.useRealTimers();
  });
});
