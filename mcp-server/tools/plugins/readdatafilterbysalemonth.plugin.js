import pool from '../../db.js';

export default {
  name: "filterbymonth",
  category: "database",
  description: "Filter sales by month number",
  params: { month: "number" },
  handler: async ({ month }) => {
    const result = await pool.query(
      `SELECT * FROM sales WHERE EXTRACT(MONTH FROM sale_date) = $1`, [month]
    );
    return JSON.stringify(result.rows);
  }
};

