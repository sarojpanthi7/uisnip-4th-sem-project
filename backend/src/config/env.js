const dotenv = require('dotenv');
const path = require('path');

// Load env vars
dotenv.config({ path: path.join(__dirname, '../../.env') });

module.exports = {
  env: process.env.NODE_ENV || 'development',
  port: process.env.PORT || 3000,
  adminSecret: process.env.ADMIN_SECRET || 'uisnip-local-admin-secret-2026',
  databaseUrl: process.env.DATABASE_URL,
  pg: {
    host: process.env.PGHOST || (process.platform === 'linux' ? '/var/run/postgresql' : 'localhost'),
    port: parseInt(process.env.PGPORT || '5432', 10),
    user: process.env.PGUSER || process.env.USER || 'saroj',
    password: process.env.PGPASSWORD || undefined,
    database: process.env.PGDATABASE || 'uisnip'
  }
};
