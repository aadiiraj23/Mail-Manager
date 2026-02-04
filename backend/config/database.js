/**
 * Database Configuration Module
 * 
 * Sets up SQLite database connection using better-sqlite3.
 * Creates the recipients table with all required fields for email tracking.
 * 
 * Schema:
 * - id: Auto-increment primary key
 * - name: HR contact name
 * - email: HR email address (unique to prevent duplicates)
 * - title: Job title/position
 * - company: Company name
 * - status: 'pending' | 'sent' | 'failed'
 * - sent_at: Timestamp when email was sent
 * - day_number: Which batch day this email was sent on
 * - error_message: Error details if sending failed
 * - created_at: When record was added to DB
 */

const Database = require('better-sqlite3');
const path = require('path');

// Database file path - stored in backend directory
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'database.db');

// Initialize database connection with WAL mode for better performance
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

/**
 * Initialize database schema
 * Creates recipients table if it doesn't exist
 * Safe to call multiple times (idempotent)
 */
function initializeDatabase() {
  // Create recipients table with all tracking fields
  db.exec(`
    CREATE TABLE IF NOT EXISTS recipients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      title TEXT,
      company TEXT NOT NULL,
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'sent', 'failed')),
      sent_at DATETIME,
      day_number INTEGER,
      error_message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create index on status for faster queries
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_recipients_status ON recipients(status)
  `);

  // Create index on sent_at for history queries
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_recipients_sent_at ON recipients(sent_at)
  `);

  // Create email_logs table to track daily batches
  db.exec(`
    CREATE TABLE IF NOT EXISTS email_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      day_number INTEGER NOT NULL,
      scheduled_count INTEGER DEFAULT 0,
      sent_count INTEGER DEFAULT 0,
      failed_count INTEGER DEFAULT 0,
      started_at DATETIME,
      completed_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  console.log('✅ Database initialized successfully');
}

/**
 * Get the current day number (for batch tracking)
 * Returns the next day number based on the maximum day_number in logs
 */
function getCurrentDayNumber() {
  const result = db.prepare('SELECT MAX(day_number) as max_day FROM email_logs').get();
  return (result.max_day || 0) + 1;
}

/**
 * Get the day number for today if a batch was already started
 * Returns null if no batch started today
 */
function getTodaysBatchDayNumber() {
  const today = new Date().toISOString().split('T')[0];
  const result = db.prepare(`
    SELECT day_number FROM email_logs 
    WHERE DATE(started_at) = DATE(?)
    ORDER BY day_number DESC LIMIT 1
  `).get(today);
  return result ? result.day_number : null;
}

module.exports = {
  db,
  initializeDatabase,
  getCurrentDayNumber,
  getTodaysBatchDayNumber,
  DB_PATH
};
