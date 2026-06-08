import pool from '../../db.js';

export default {
  name: "dynamiccreatetable",
  category: "database",
  description: "Create a new table with any number of columns",
  params: {
    tableName: "string",
    columns: "string"
  },
  handler: async ({ tableName, columns }) => {
    const query = `
      CREATE TABLE IF NOT EXISTS ${tableName} (
        id SERIAL PRIMARY KEY,
        ${columns}
      )
    `;

    await pool.query(query);
    return JSON.stringify({ message: `Table ${tableName} created successfully with columns: id, ${columns}` });
  }
};