import pool from '../../db.js';

export default {
  name: "insertsales",
  category: "database",
  description: "Insert a new product into the sales table",
  params: { productName: "string", amount: "number", saleDate: "string" },
  handler: async ({ productName, amount, saleDate }) => {
    const result = await pool.query(
      `INSERT INTO sales (product_name, amount, sale_date) VALUES ($1, $2, $3) RETURNING *`,
      [productName, amount, saleDate]
    );
    return JSON.stringify(result.rows[0]);
  }
};