/**
 * Queries a single row by ID from a table. Returns the row or sends a 404 response.
 *
 * @param {object} pool - mysql2 pool instance
 * @param {object} options
 * @param {string} options.table - Table name
 * @param {number|string} options.id - Row ID
 * @param {string} options.label - Human-readable name for 404 message (e.g. 'Berita')
 * @param {string} [options.columns='*'] - Columns to select
 * @param {object} res - Express response object
 * @returns {Promise<object|null>} The row, or null if 404 was sent
 */
async function findOrFail(pool, { table, id, label, columns = '*' }, res) {
  const [rows] = await pool.query(
    `SELECT ${columns} FROM ${table} WHERE id = ?`,
    [id]
  );

  if (rows.length === 0) {
    res.status(404).json({ message: `${label} tidak ditemukan.` });
    return null;
  }

  return rows[0];
}

module.exports = findOrFail;
