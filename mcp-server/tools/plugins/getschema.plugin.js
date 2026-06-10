import { getTableSchemas } from '../../db.schema.js';

export default {
  name: "getschema",
  category: "database",
  description: "Get all table schemas from the database",
  params: {},
  handler: async () => {
    const schema = await getTableSchemas();
    return JSON.stringify(schema);
  }
};