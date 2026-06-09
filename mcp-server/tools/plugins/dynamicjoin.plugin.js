import pool from '../../db.js';

export default {
  name: "dynamicjoin",
  category: "database",
  description: "Perform a JOIN between two or three tables with optional condition and sorting",
  params: {
    table1: "string",
    table2: "string",
    joinOn: "string",
    table3: "string?",
    joinOn2: "string?",
    condition: "string?",
    orderBy: "string?",
    orderDirection: "string?"
  },
  handler: async ({ table1, table2, joinOn, table3, joinOn2, condition, orderBy, orderDirection }) => {

    const hasTable3 = table3 !== null && table3 !== undefined;
    const hasCondition = condition !== null && condition !== undefined;
    const hasOrderBy = orderBy !== null && orderBy !== undefined;
    const direction = orderDirection === "DESC" ? "DESC" : "ASC";

    let query = `SELECT * FROM ${table1} 
                 INNER JOIN ${table2} 
                 ON ${joinOn}`;

    if (hasTable3 && joinOn2) {
      query += ` INNER JOIN ${table3} ON ${joinOn2}`;
    }

    if (hasCondition) {
      query += ` WHERE ${condition}`;
    }

    if (hasOrderBy) {
      query += ` ORDER BY ${orderBy} ${direction}`;
    }

     const result = await pool.query(query);

    if (result.rows.length === 0) {
      return `No matching data found.`;
    }

    const summary = result.rows.map(row =>
      Object.entries(row).map(([key, value]) => `${key}: ${value}`).join(' | ')
    ).join('\n');

    return `Join results:\n${summary}`;
  }
};