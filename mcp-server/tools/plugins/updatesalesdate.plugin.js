import pool from '../../db.js';

export default {
  name: "updatesaledate",
  category: "database",
  description: "Update the sale date of a product in the sales table",
  params: { productName: "string", newDate: "string" },
  handler: async ({ productName, newDate }) => {
    const result = await pool.query(
      `UPDATE sales SET sale_date = $1 WHERE product_name = $2 RETURNING *`,
      [newDate, productName]
    );
    return JSON.stringify(result.rows[0]);
  }
};