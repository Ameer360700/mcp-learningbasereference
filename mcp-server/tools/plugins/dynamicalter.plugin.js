import pool from '../../db.js';

export default {
  name: "dynamicalter",
  category: "database",
  description: "Alter table structure by adding or dropping a column",
  params: {
    tableName: "string",
    operation: "string",
    columnName: "string",
    columnType: "string?"
  },
  handler: async ({ tableName, operation, columnName, columnType }) => {

    let query;

    if (operation === "ADD") {
      if (!columnType) {
        return JSON.stringify({ error: "Column type is required when adding a column" });
      }
      query = `ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnType}`;
    } else if (operation === "DROP") {
      query = `ALTER TABLE ${tableName} DROP COLUMN ${columnName}`;
    } else {
      return JSON.stringify({ error: `Unknown operation: ${operation}. Use ADD or DROP` });
    }

    await pool.query(query);
    return JSON.stringify({ message: `Successfully ${operation === "ADD" ? "added column" : "dropped column"} ${columnName} ${operation === "ADD" ? "to" : "from"} ${tableName}` });
  }
};