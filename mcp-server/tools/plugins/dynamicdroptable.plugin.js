import pool from '../../db.js';

export default {
  name: "dynamicdroptable",
  category: "database",
  description: "Drop any table from the database",
  params: { tableName: "string" },
  handler: async ({ tableName }) => {

    await pool.query(`DROP TABLE IF EXISTS ${tableName}`);
    return JSON.stringify({ message: `Table ${tableName} dropped successfully` });
  }
};