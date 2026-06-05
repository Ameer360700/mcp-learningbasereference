import pool from '../../db.js';

export default {
  name: "filterbydate",
  category: "database",
  description: "Find products available for sale or delivery on a specific date",
  params: { year: "number?", month: "number?", day: "number?" },
  handler: async ({ year, month, day }) => {

    const hasYear = year !== null && year !== undefined;
    const hasMonth = month !== null && month !== undefined;
    const hasDay = day !== null && day !== undefined;

    // Validation
    if (hasDay && !hasMonth) {
      return JSON.stringify({ error: "Please provide a month along with the day" });
    }
    if (hasMonth && !hasYear) {
      return JSON.stringify({ error: "Please provide a year along with the month" });
    }
    if (!hasYear && !hasMonth && !hasDay) {
      return JSON.stringify({ error: "Please provide at least a year to filter by" });
    }

    let query = `
      SELECT 
        sales.product_name,
        sales.amount,
        sales.sale_date AS delivery_date,
        COUNT(orders.id) AS total_orders
      FROM sales
      LEFT JOIN orders ON sales.product_name = orders.product_name
      WHERE 1=1`;

    const params = [];

    if (hasYear) {
      params.push(year);
      query += ` AND EXTRACT(YEAR FROM sales.sale_date) = $${params.length}`;
    }
    if (hasMonth) {
      params.push(month);
      query += ` AND EXTRACT(MONTH FROM sales.sale_date) = $${params.length}`;
    }
    if (hasDay) {
      params.push(day);
      query += ` AND EXTRACT(DAY FROM sales.sale_date) = $${params.length}`;
    }

    query += ` GROUP BY sales.product_name, sales.amount, sales.sale_date
               ORDER BY sales.sale_date`;

    const result = await pool.query(query, params);
    if (result.rows.length === 0) 
    {
      return `No products scheduled for sale on the specified date.`;
   }

   const summary = result.rows.map(row =>
      `Product: ${row.product_name} | Price: $${row.amount} | Delivery Date: ${row.delivery_date} | Total Orders: ${row.total_orders}`
     ).join('\n');

  return `Products scheduled for sale:\n${summary}`;
  }
};