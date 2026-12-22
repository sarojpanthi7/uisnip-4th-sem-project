const { Pool } = require('pg');
const config = require('./env');

const poolConfig = config.databaseUrl
  ? { connectionString: config.databaseUrl }
  : {
      host: config.pg.host,
      port: config.pg.port,
      user: config.pg.user,
      database: config.pg.database,
      ...(config.pg.password ? { password: config.pg.password } : {})
    };

const pool = new Pool(poolConfig);

pool.on('error', (err) => {
  console.error('Unexpected error on idle PostgreSQL client:', err);
});

async function query(text, params) {
  const start = Date.now();
  const res = await pool.query(text, params);
  const duration = Date.now() - start;
  // debug log if needed
  return res;
}

async function getClient() {
  return await pool.connect();
}

module.exports = {
  pool,
  query,
  getClient
};

