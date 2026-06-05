import pool from '../../db.js';

export default {
  name: "totalorderspercustomer",
  category: "database",
  description: "Get the total number of orders made by each customer",
  params: {},
  handler: async () => {
    const result = await pool.query(
      `SELECT customer_name, COUNT(*) AS total_orders 
       FROM orders 
       GROUP BY customer_name 
       ORDER BY total_orders DESC`
    );
    return JSON.stringify(result.rows);
  }
};