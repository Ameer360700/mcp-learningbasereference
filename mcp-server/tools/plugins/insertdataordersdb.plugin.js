import pool from '../../db.js';

export default {
  name: "insertorders",
  category: "database",
  description: "Insert a new order into the orders table",
  params: { customerName: "string", productName: "string", quantity: "number", totalAmount: "number", orderDate: "string" },
  handler: async ({ customerName, productName, quantity, totalAmount, orderDate }) => {
    const result = await pool.query(
      `INSERT INTO orders (customer_name, product_name, quantity, total_amount, order_date) 
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [customerName, productName, quantity, totalAmount, orderDate]
    );
    return JSON.stringify(result.rows[0]);
  }
};