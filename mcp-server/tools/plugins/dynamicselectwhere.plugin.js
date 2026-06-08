import pool from '../../db.js';

export default {
  name: "dynamicselect",
  category: "database",
  description: "Dynamically select from any table with optional condition and sorting",
  params: {
    tableName: "string",
    condition: "string?",
    orderBy: "string?",
    orderDirection: "string?"
  },
  handler: async ({ tableName, condition, orderBy, orderDirection }) => {

    const hasCondition = condition !== null && condition !== undefined;
    const hasOrderBy = orderBy !== null && orderBy !== undefined;
    const direction = orderDirection === "DESC" ? "DESC" : "ASC";

    let query = `SELECT * FROM ${tableName}`;

    if (hasCondition) {
      query += ` WHERE ${condition}`;
    }

    if (hasOrderBy) {
      query += ` ORDER BY ${orderBy} ${direction}`;
    }

    const result = await pool.query(query);

    if (result.rows.length === 0) {
      return `No data found in ${tableName}${hasCondition ? ` where ${condition}` : ''}.`;
    }

    const summary = result.rows.map(row =>
      Object.entries(row).map(([key, value]) => `${key}: ${value}`).join(' | ')
    ).join('\n');

    return `Results from ${tableName}:\n${summary}`;
  }
};