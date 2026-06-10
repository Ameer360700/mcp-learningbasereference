import pool from '../../db.js';

export default {
  name: "dynamicjoin",
  category: "database",
  description: "Perform a JOIN between any number of tables",
  params: {
    baseTable: "string",
    joins: "string",
    condition: "string?",
    orderBy: "string?",
    orderDirection: "string?"
  },
  handler: async ({ baseTable, joins, condition, orderBy, orderDirection }) => {

    const hasCondition = condition !== null && condition !== undefined;
    const hasOrderBy = orderBy !== null && orderBy !== undefined;
    const direction = orderDirection === "DESC" ? "DESC" : "ASC";

    let query = `SELECT * FROM ${baseTable}`;

    // Parse joins string: "table:joinOn,table:joinOn"
    if (joins) {
      const joinList = joins.split(',');
      joinList.forEach(join => {
        const [table, joinOn] = join.trim().split(':');
        query += ` INNER JOIN ${table} ON ${joinOn}`;
      });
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