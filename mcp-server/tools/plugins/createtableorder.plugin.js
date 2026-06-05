import pool from '../../db.js';

export default {
  name: "createtable",
  category: "database",
  description: "Create a new orders table in the database",
  params: { tableName: "string" },
  handler: async ({ tableName }) => {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS ${tableName} (
        id SERIAL PRIMARY KEY,
        customer_name VARCHAR(100),
        product_name VARCHAR(100),
        quantity INTEGER,
        total_amount NUMERIC(10,2),
        order_date DATE
      )
    `);
    return JSON.stringify({ message: `Table ${tableName} created successfully` });
  }
};