require('dotenv').config();

const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  },
  connectionTimeoutMillis: 10000
});

async function testConnection() {
  try {
    const result = await pool.query('SELECT NOW()');

    console.log('Database connected successfully!');
    console.log(result.rows[0]);
  } catch (error) {
    console.error('Database connection failed:');
    console.error(error);
  } finally {
    await pool.end();
  }
}

testConnection();