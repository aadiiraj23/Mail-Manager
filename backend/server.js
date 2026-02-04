/**
 * Email Automation Server
 * 
 * Production-ready Express server for email automation system.
 * Features:
 * - REST API for dashboard
 * - Automated email scheduling
 * - Excel file loading
 * - SQLite database
 * 
 * Author: Senior Full-Stack Engineer
 * Version: 1.0.0
 */

// Load environment variables first
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const express = require('express');
const cors = require('cors');
const path = require('path');

// Import modules
const { initializeDatabase } = require('./config/database');
const { startScheduler } = require('./scheduler');
const apiRoutes = require('./routes/api');

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3001;

// =============================================================================
// MIDDLEWARE
// =============================================================================

// Enable CORS for frontend
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true
}));

// Parse JSON bodies
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path}`);
  next();
});

// =============================================================================
// ROUTES
// =============================================================================

// API routes
app.use('/api', apiRoutes);

// Root endpoint - server info
app.get('/', (req, res) => {
  res.json({
    name: 'Email Automation Server',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      status: '/api/status',
      queue: '/api/queue',
      history: '/api/history',
      recipients: '/api/recipients',
      health: '/api/health'
    }
  });
});

// =============================================================================
// ERROR HANDLING
// =============================================================================

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    path: req.path
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// =============================================================================
// SERVER STARTUP
// =============================================================================

async function startServer() {
  console.log('\n' + '='.repeat(60));
  console.log('   EMAIL AUTOMATION SERVER');
  console.log('='.repeat(60) + '\n');

  try {
    // Step 1: Initialize database
    console.log('📦 Initializing database...');
    initializeDatabase();

    // Step 2: Start the scheduler
    console.log('\n⏰ Starting email scheduler...');
    startScheduler();

    // Step 3: Start HTTP server
    app.listen(PORT, () => {
      console.log('\n' + '-'.repeat(40));
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log('-'.repeat(40));
      console.log('\n📋 Available Endpoints:');
      console.log('   GET  /api/status      - Dashboard metrics');
      console.log('   GET  /api/queue       - Pending queue');
      console.log('   GET  /api/history     - Sent emails');
      console.log('   GET  /api/recipients  - All recipients');
      console.log('   POST /api/load-excel  - Load Excel file');
      console.log('   POST /api/trigger-batch - Manual batch');
      console.log('   GET  /api/health      - Health check');
      console.log('\n' + '='.repeat(60) + '\n');
    });

  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Shutting down gracefully...');
  process.exit(0);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// Start the server
startServer();

module.exports = app;
