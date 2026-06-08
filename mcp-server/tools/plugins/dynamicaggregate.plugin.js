import pool from '../../db.js';

export default {
  name: "dynamicaggregate",
  category: "database",
  description: "Perform aggregate operations on any table with optional grouping",
  params: {
    tableName: "string",
    aggregateFunction: "string",
    column: "string",
    groupBy: "string?"
  },
  handler: async ({ tableName, aggregateFunction, column, groupBy }) => {

    const hasGroupBy = groupBy !== null && groupBy !== undefined;

    let query = `SELECT ${hasGroupBy ? groupBy + ',' : ''} ${aggregateFunction}(${column}) AS result FROM ${tableName}`;

    if (hasGroupBy) {
      query += ` GROUP BY ${groupBy} ORDER BY result DESC`;
    }

    const result = await pool.query(query);

    if (result.rows.length === 0) {
      return `No data found in ${tableName}.`;
    }

    const summary = result.rows.map(row =>
      Object.entries(row).map(([key, value]) => `${key}: ${value}`).join(' | ')
    ).join('\n');

    return `Aggregate results from ${tableName}:\n${summary}`;
  }
};