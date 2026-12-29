const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDatabase } = require('./database/init');

// Import routes
const adminRoutes = require('./routes/admin');
const publicRoutes = require('./routes/public');

const app = express();

// Initialize DB schema on launch
initDatabase().catch(err => {
  console.error('Database auto-initialization error:', err);
});

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve static frontend files
const rootDir = path.join(__dirname, '../../');
const faviconPath = path.join(rootDir, 'landing/assets/logos/favicon.svg');
app.get(['/favicon.ico', '/favicon.svg'], (req, res) => {
  res.type('image/svg+xml');
  res.sendFile(faviconPath);
});
app.use('/landing', express.static(path.join(rootDir, 'landing')));
app.use('/admin', express.static(path.join(rootDir, 'admin')));

// Mount API routes
app.use('/api/public', publicRoutes);
app.use('/api/admin', adminRoutes);

// Base route
app.get('/', (req, res) => {
  if (req.accepts('html')) {
    return res.redirect('/landing/index.html');
  }
  res.json({ message: 'UISNIP Component Library API is running', status: 'healthy' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  res.status(err.status || 500).json({
    success: false,
    error: {
      message: err.message || 'Internal Server Error',
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    }
  });
});

module.exports = app;
