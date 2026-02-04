/**
 * Database Initialization Script
 * 
 * Run this script to initialize the database schema.
 * Safe to run multiple times (idempotent).
 * 
 * Usage: npm run init-db
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '..', '.env') });

const { initializeDatabase, db } = require('../config/database');

console.log('🔧 Database Initialization Script\n');

try {
  // Initialize schema
  initializeDatabase();
  
  // Show table info
  const tables = db.prepare(`
    SELECT name FROM sqlite_master WHERE type='table' ORDER BY name
  `).all();
  
  console.log('\n📋 Tables created:');
  tables.forEach(t => console.log(`   - ${t.name}`));
  
  // Show recipient count if any exist
  const count = db.prepare('SELECT COUNT(*) as count FROM recipients').get();
  console.log(`\n📊 Current recipients in database: ${count.count}`);
  
  console.log('\n✅ Database initialization complete!\n');
  
} catch (error) {
  console.error('❌ Error:', error.message);
  process.exit(1);
}
