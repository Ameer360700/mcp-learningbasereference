import pool from '../../db.js';

export default {
  name: "deletesales",
  category: "database",
  description: "Delete a product from the sales table by product name",
  params: { productName: "string" },
  handler: async ({ productName }) => {
    const result = await pool.query(
      `DELETE FROM sales WHERE product_name = $1 RETURNING *`,
      [productName]
    );
    return JSON.stringify({ message: `${productName} deleted successfully`, deleted: result.rows[0] });
  }
};