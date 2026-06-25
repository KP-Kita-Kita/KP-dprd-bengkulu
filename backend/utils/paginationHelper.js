/**
 * Builds and executes a paginated query with dynamic WHERE conditions.
 *
 * @param {object} pool - mysql2 pool instance
 * @param {object} options
 * @param {string} options.baseQuery - The SELECT query (without WHERE/ORDER/LIMIT)
 * @param {string} options.countQuery - The COUNT query (without WHERE)
 * @param {Array}  options.conditions - Array of { clause, params } objects
 * @param {string} [options.orderBy='created_at DESC'] - ORDER BY clause (without 'ORDER BY' prefix)
 * @param {number} [options.page=1]
 * @param {number} [options.limit=10]
 * @returns {Promise<{data: Array, pagination: {page, limit, total, totalPages}}>}
 */
async function paginateQuery(pool, options) {
  const {
    baseQuery,
    countQuery,
    conditions = [],
    orderBy = 'created_at DESC',
    page = 1,
    limit = 10,
  } = options;

  const offset = (page - 1) * limit;
  const params = [];
  const countParams = [];

  let query = baseQuery;
  let cntQuery = countQuery;

  if (conditions.length > 0) {
    const clauses = conditions.map((c) => c.clause);
    const whereClause = ' WHERE ' + clauses.join(' AND ');
    query += whereClause;
    cntQuery += whereClause;

    conditions.forEach((c) => {
      params.push(...c.params);
      countParams.push(...c.params);
    });
  }

  query += ` ORDER BY ${orderBy} LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  const [rows] = await pool.query(query, params);
  const [countRows] = await pool.query(cntQuery, countParams);
  const total = countRows[0].total;

  return {
    data: rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

module.exports = paginateQuery;
