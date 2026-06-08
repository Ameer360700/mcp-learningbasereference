import pool from '../../db.js';

export default {
  name: "dynamicjoin",
  category: "database",
  description: "Perform a JOIN between any two tables with an optional condition",
  params: {
    table1: "string",
    table2: "string",
    joinOn: "string",
    condition: "string?",
    orderBy: "string?",
    orderDirection: "string?"
  },
  handler: async ({ table1, table2, joinOn, condition, orderBy, orderDirection }) => {

    const hasCondition = condition !== null && condition !== undefined;
    const hasOrderBy = orderBy !== null && orderBy !== undefined;
    const direction = orderDirection === "DESC" ? "DESC" : "ASC";

    let query = `SELECT * FROM ${table1} 
                 INNER JOIN ${table2} 
                 ON ${joinOn}`;

    if (hasCondition) {
      query += ` WHERE ${condition}`;
    }

    if (hasOrderBy) {
      query += ` ORDER BY ${orderBy} ${direction}`;
    }

    const result = await pool.query(query);

    if (result.rows.length === 0) {
      return `No matching data found between ${table1} and ${table2}.`;
    }

    const summary = result.rows.map(row =>
      Object.entries(row).map(([key, value]) => `${key}: ${value}`).join(' | ')
    ).join('\n');

    return `Join results between ${table1} and ${table2}:\n${summary}`;
  }
};