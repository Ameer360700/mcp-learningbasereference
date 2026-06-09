import pool from '../../db.js';

const formatDate = (valueStr) => {
  // Only process if it looks like a date (contains dashes and matches date pattern)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valueStr)) return valueStr;
  const date = new Date(valueStr);
  if (isNaN(date.getTime())) return valueStr;
  return date.toISOString().split('T')[0];
};

export default {
  name: "dynamicinsert",
  category: "database",
  description: "Insert data into any table dynamically",
  params: {
    tableName: "string",
    columns: "string",
    values: "string"
  },
  handler: async ({ tableName, columns, values }) => {

    const columnList = columns.split(',').map(c => c.trim());
    const valueList = values.split(',').map(v => {
      const trimmed = v.trim();
      const dateFormatted = formatDate(trimmed);
      return dateFormatted;
    });

    if (columnList.length !== valueList.length) {
      return JSON.stringify({ error: "Number of columns and values must match" });
    }

    const placeholders = valueList.map((_, i) => `$${i + 1}`).join(', ');

    const result = await pool.query(
      `INSERT INTO ${tableName} (${columnList.join(', ')}) 
       VALUES (${placeholders}) RETURNING *`,
      valueList
    );

    return JSON.stringify({ 
      message: `Successfully inserted into ${tableName}`, 
      data: result.rows[0] 
    });
  }
};