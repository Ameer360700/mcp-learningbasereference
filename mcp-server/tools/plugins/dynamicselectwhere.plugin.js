import pool from '../../db.js';

export default {
  name: "dynamicselect",
  category: "database",
  description: "Dynamically select from any table with an optional condition",
  params: { tableName: "string", condition: "string?" },
  handler: async ({ tableName, condition }) => {

    let query = `SELECT * FROM ${tableName}`;

    if (condition !== null && condition !== undefined) {
      query += ` WHERE ${condition}`;
    }

    const result = await pool.query(query);

    if (result.rows.length === 0) {
      return `No data found in ${tableName}${condition ? ` where ${condition}` : ''}.`;
    }

    const summary = result.rows.map(row =>
      Object.entries(row).map(([key, value]) => `${key}: ${value}`).join(' | ')
    ).join('\n');

    return `Results from ${tableName}:\n${summary}`;
  }
};