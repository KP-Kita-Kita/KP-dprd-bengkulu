const { checkBadWords, wordFilterMiddleware } = require('../../middleware/wordFilter');

describe('checkBadWords', () => {
  it('should return hasBadWords: false for clean text', () => {
    const result = checkBadWords('Saya ingin menyampaikan aspirasi tentang pembangunan jalan.');
    expect(result.hasBadWords).toBe(false);
    expect(result.foundWords).toHaveLength(0);
  });

  it('should return hasBadWords: false for null/empty input', () => {
    expect(checkBadWords(null).hasBadWords).toBe(false);
    expect(checkBadWords('').hasBadWords).toBe(false);
    expect(checkBadWords(undefined).hasBadWords).toBe(false);
  });

  it('should detect banned words (case-insensitive)', () => {
    const result = checkBadWords('Dasar anjing pemerintah ini');
    expect(result.hasBadWords).toBe(true);
    expect(result.foundWords).toContain('anjing');
  });

  it('should detect multiple banned words', () => {
    const result = checkBadWords('Babi tolol semua');
    expect(result.hasBadWords).toBe(true);
    expect(result.foundWords.length).toBeGreaterThanOrEqual(2);
  });

  it('should detect English banned words', () => {
    const result = checkBadWords('This is shit quality');
    expect(result.hasBadWords).toBe(true);
    expect(result.foundWords).toContain('shit');
  });

  it('should not flag partial matches within other words', () => {
    const result = checkBadWords('Seksama dalam bekerja');
    expect(result.hasBadWords).toBe(false);
  });
});

describe('wordFilterMiddleware', () => {
  let req, res, next;

  beforeEach(() => {
    req = { body: {} };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    next = jest.fn();
  });

  it('should call next() for clean body fields', () => {
    req.body = { isi: 'Aspirasi tentang jalan rusak', nama: 'Budi' };
    const middleware = wordFilterMiddleware(['isi', 'nama']);

    middleware(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('should return 400 if isi field contains bad words', () => {
    req.body = { isi: 'Dasar anjing pemerintah', nama: 'Budi' };
    const middleware = wordFilterMiddleware(['isi', 'nama']);

    middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: 'Aspirasi mengandung kata-kata yang tidak pantas. Mohon gunakan bahasa yang sopan dan santun.',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 400 if nama field contains bad words', () => {
    req.body = { isi: 'Aspirasi baik', nama: 'Si Babi' };
    const middleware = wordFilterMiddleware(['isi', 'nama']);

    middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });

  it('should skip fields not present in body', () => {
    req.body = { isi: 'Aspirasi baik' };
    const middleware = wordFilterMiddleware(['isi', 'nama']);

    middleware(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  it('should use default fields (isi, nama) when none provided', () => {
    req.body = { isi: 'Aspirasi baik', nama: 'Budi' };
    const middleware = wordFilterMiddleware();

    middleware(req, res, next);

    expect(next).toHaveBeenCalled();
  });
});
