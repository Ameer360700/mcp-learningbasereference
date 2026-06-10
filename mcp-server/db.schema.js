import pool from './db.js';

export const getTableSchemas = async () => {
  const result = await pool.query(`
    SELECT table_name, column_name, data_type
    FROM information_schema.columns 
    WHERE table_schema = 'public'
    ORDER BY table_name, ordinal_position
  `);

  const schema = {};
  result.rows.forEach(({ table_name, column_name, data_type }) => {
    if (!schema[table_name]) schema[table_name] = [];
    schema[table_name].push({ column: column_name, type: data_type });
  });

  return schema;
};