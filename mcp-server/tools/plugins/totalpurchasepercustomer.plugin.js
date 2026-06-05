import pool from '../../db.js';

export default {
  name: "totalpurchasepercustomer",
  category: "database",
  description: "Get the total amount spent by each customer",
  params: {},
  handler: async () => {
    const result = await pool.query(
      `SELECT customer_name, SUM(total_amount) AS total_spent 
       FROM orders 
       GROUP BY customer_name 
       ORDER BY total_spent DESC`
    );
    return JSON.stringify(result.rows);
  }
};