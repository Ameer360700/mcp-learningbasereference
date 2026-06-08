import pool from '../../db.js';

const formatDate = (dateStr) => new Date(dateStr).toISOString().split('T')[0];

export default {
  name: "dynamicinsert",
  category: "database",
  description: "Insert data into either the sales or orders table",
  params: {
    tableName: "string",
    productName: "string",
    amount: "number?",
    saleDate: "string?",
    customerName: "string?",
    quantity: "number?",
    totalAmount: "number?",
    orderDate: "string?"
  },
  handler: async ({ tableName, productName, amount, saleDate, customerName, quantity, totalAmount, orderDate }) => {

    if (tableName === "sales") {
      const result = await pool.query(
        `INSERT INTO sales (product_name, amount, sale_date) 
         VALUES ($1, $2, $3) RETURNING *`,
        [productName, amount, formatDate(saleDate)]
      );
      return JSON.stringify({ message: `Successfully inserted into sales`, data: result.rows[0] });
    }

    if (tableName === "orders") {
      const result = await pool.query(
        `INSERT INTO orders (customer_name, product_name, quantity, total_amount, order_date) 
         VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [customerName, productName, quantity, totalAmount, formatDate(orderDate)]
      );
      return JSON.stringify({ message: `Successfully inserted into orders`, data: result.rows[0] });
    }

    return JSON.stringify({ error: `Unknown table: ${tableName}` });
  }
};