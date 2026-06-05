import pool from '../../db.js';

export default {
  name: "mostexpensivepurchase",
  category: "database",
  description: "Find the most expensive purchase and which customer made it",
  params: {},
  handler: async () => {
    const result = await pool.query(
      `SELECT customer_name, product_name, MAX(total_amount) AS highest_purchase 
       FROM orders 
       GROUP BY customer_name, product_name 
       ORDER BY highest_purchase DESC 
       LIMIT 1`
    );
    return JSON.stringify(result.rows[0]);
  }
};