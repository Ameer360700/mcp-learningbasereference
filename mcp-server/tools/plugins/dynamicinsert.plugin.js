import pool from '../../db.js';

const formatDate = (dateStr) => {
  if (!dateStr) return dateStr;
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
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