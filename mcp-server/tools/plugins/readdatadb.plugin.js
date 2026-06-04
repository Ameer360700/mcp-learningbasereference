import pool from '../../db.js';


const readTableData = async ({ tableName }) => {
  const result = await pool.query(`SELECT * FROM ${tableName}`);
  return JSON.stringify(result.rows);
};

export default {
  name: "readdatadb",
  category: "database",
  description: "Read all rows from a given table in the database",
  params: { tableName: "string" },
  handler: readTableData
};
