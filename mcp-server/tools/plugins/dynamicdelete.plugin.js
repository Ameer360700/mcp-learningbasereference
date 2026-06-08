import pool from '../../db.js';

export default {
  name: "dynamicdelete",
  category: "database",
  description: "Delete a row from any table based on a condition",
  params: { tableName: "string", condition: "string" },
  handler: async ({ tableName, condition }) => {

    if (!condition) {
      return JSON.stringify({ error: "Condition is required to prevent deleting all rows" });
    }

    const result = await pool.query(
      `DELETE FROM ${tableName} WHERE ${condition} RETURNING *`
    );

    if (result.rows.length === 0) {
      return JSON.stringify({ message: `No rows found matching condition: ${condition}` });
    }

    return JSON.stringify({ 
      message: `Successfully deleted from ${tableName}`, 
      deleted: result.rows 
    });
  }
};