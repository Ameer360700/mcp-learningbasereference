import pool from '../../db.js';

const limitRows = async ({ tableName, limit }) => {
  const result = await pool.query(
    `SELECT * FROM ${tableName} LIMIT $1`, [limit]
  );
  return JSON.stringify(result.rows);
};

export default {
  name: "limitrows",
  category: "database",
  description: "Retrieve a limited number of rows from a table",
  params: { tableName: "string", limit: "number" },
  handler: limitRows
};