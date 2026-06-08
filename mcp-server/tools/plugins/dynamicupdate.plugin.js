import pool from '../../db.js';

export default {
  name: "dynamicupdate",
  category: "database",
  description: "Update any column in any table based on a condition",
  params: {
    tableName: "string",
    column: "string",
    value: "string",
    condition: "string"
  },
  handler: async ({ tableName, column, value, condition }) => {

    if (!condition) {
      return JSON.stringify({ error: "Condition is required to prevent updating all rows" });
    }

    const result = await pool.query(
      `UPDATE ${tableName} SET ${column} = $1 WHERE ${condition} RETURNING *`,
      [value]
    );

    if (result.rows.length === 0) {
      return JSON.stringify({ message: `No rows found matching condition: ${condition}` });
    }

    const summary = result.rows.map(row =>
      Object.entries(row).map(([key, value]) => `${key}: ${value}`).join(' | ')
    ).join('\n');

    return `Successfully updated ${tableName}:\n${summary}`;
  }
};