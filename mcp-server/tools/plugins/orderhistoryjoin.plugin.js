import pool from '../../db.js';

export default {
  name: "customerpurchasehistory",
  category: "database",
  description: "Get customer order details along with the original sale date and stock status",
  params: { customerName: "string" },
  handler: async ({ customerName }) => {
    const result = await pool.query(
      `SELECT 
        orders.customer_name,
        orders.product_name,
        orders.quantity,
        orders.total_amount,
        orders.order_date,
        sales.amount AS original_price,
        sales.sale_date AS original_sale_date,
        CASE 
          WHEN orders.order_date > sales.sale_date THEN 'Sold Out'
          ELSE 'Available'
        END AS stock_status
       FROM orders
       INNER JOIN sales
       ON orders.product_name = sales.product_name
       WHERE orders.customer_name = $1`,
      [customerName]
    );
    return JSON.stringify(result.rows);
  }
};