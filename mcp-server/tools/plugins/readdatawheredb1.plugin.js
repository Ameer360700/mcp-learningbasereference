import pool from '../../db.js';

const filterByAmountExceed = async ({ tableName, amount }) => {
  const result = await pool.query(
    `SELECT * FROM ${tableName} WHERE amount > $1`, [amount]
  );
  return JSON.stringify(result.rows);
};

export default {
  name: "filterbyamountexceed",
  category: "database",
  description: "Filter rows from a table where amount exceeds a value",
  params: { tableName: "string", amount: "number" },
  handler: filterByAmountExceed
};