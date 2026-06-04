import pg from 'pg';

const { Pool } = pg;

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  user: 'AmeerShadab',
  password: 'Ameer12345',
  database: 'init_db',
});

export default pool;