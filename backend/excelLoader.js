/**
 * Excel Loader Module
 * 
 * Handles parsing Excel files and syncing data to SQLite database.
 * Supports .xlsx and .xls files with the following columns:
 * - Name: HR contact name
 * - Email: HR email address
 * - Title: Job title/position
 * - Company: Company name
 * 
 * Features:
 * - Validates email format
 * - Skips duplicates (based on email)
 * - Reports import statistics
 */

const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');
const { db } = require('./config/database');

// Email validation regex
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Load and parse Excel file from specified path
 * @param {string} filePath - Path to Excel file
 * @returns {Array} Array of parsed row objects
 */
function parseExcelFile(filePath) {
  // Verify file exists
  if (!fs.existsSync(filePath)) {
    throw new Error(`Excel file not found: ${filePath}`);
  }

  // Read workbook
  const workbook = XLSX.readFile(filePath);
  
  // Get first sheet
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error('Excel file has no sheets');
  }

  const worksheet = workbook.Sheets[sheetName];
  
  // Convert to JSON with header row
  const data = XLSX.utils.sheet_to_json(worksheet, {
    defval: '', // Default value for empty cells
    raw: false  // Convert all values to strings
  });

  console.log(`📊 Parsed ${data.length} rows from Excel file`);
  return data;
}

/**
 * Normalize column names to handle variations
 * Maps common variations to standard field names
 * @param {Object} row - Raw row from Excel
 * @returns {Object} Normalized row object
 */
function normalizeRow(row) {
  // Create case-insensitive key lookup
  const keys = Object.keys(row);
  const findKey = (patterns) => {
    for (const pattern of patterns) {
      const found = keys.find(k => k.toLowerCase().includes(pattern.toLowerCase()));
      if (found) return row[found];
    }
    return '';
  };

  return {
    name: findKey(['name', 'hr name', 'contact', 'person']) || '',
    email: findKey(['email', 'e-mail', 'mail']) || '',
    title: findKey(['title', 'position', 'designation', 'role']) || '',
    company: findKey(['company', 'organization', 'org', 'firm']) || ''
  };
}

/**
 * Validate a single row
 * @param {Object} row - Normalized row object
 * @returns {Object} { valid: boolean, errors: string[] }
 */
function validateRow(row) {
  const errors = [];

  if (!row.name || row.name.trim() === '') {
    errors.push('Missing name');
  }

  if (!row.email || row.email.trim() === '') {
    errors.push('Missing email');
  } else if (!EMAIL_REGEX.test(row.email.trim())) {
    errors.push('Invalid email format');
  }

  if (!row.company || row.company.trim() === '') {
    errors.push('Missing company');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Insert recipients into database
 * Skips duplicates based on email address
 * @param {Array} rows - Array of normalized row objects
 * @returns {Object} Statistics { inserted, skipped, invalid }
 */
function insertRecipients(rows) {
  const stats = {
    inserted: 0,
    skipped: 0,
    invalid: 0,
    errors: []
  };

  // Prepare insert statement
  const insertStmt = db.prepare(`
    INSERT OR IGNORE INTO recipients (name, email, title, company, status)
    VALUES (?, ?, ?, ?, 'pending')
  `);

  // Use transaction for better performance
  const insertMany = db.transaction((rows) => {
    for (const row of rows) {
      const normalized = normalizeRow(row);
      const validation = validateRow(normalized);

      if (!validation.valid) {
        stats.invalid++;
        stats.errors.push({
          row: normalized,
          errors: validation.errors
        });
        continue;
      }

      // Trim all values
      const result = insertStmt.run(
        normalized.name.trim(),
        normalized.email.trim().toLowerCase(),
        normalized.title.trim(),
        normalized.company.trim()
      );

      if (result.changes > 0) {
        stats.inserted++;
      } else {
        stats.skipped++; // Duplicate email
      }
    }
  });

  insertMany(rows);

  return stats;
}

/**
 * Main function to load Excel file and sync to database
 * @param {string} excelPath - Path to Excel file (optional, uses env default)
 * @returns {Object} Import statistics
 */
function loadExcelToDatabase(excelPath) {
  // Use provided path or default from environment
  const filePath = excelPath || process.env.EXCEL_PATH || path.join(__dirname, '..', 'data', 'hr_contacts.xlsx');
  
  console.log(`\n📁 Loading Excel file: ${filePath}`);
  
  try {
    // Parse Excel file
    const rows = parseExcelFile(filePath);
    
    if (rows.length === 0) {
      console.log('⚠️ Excel file is empty');
      return { inserted: 0, skipped: 0, invalid: 0, errors: [] };
    }

    // Insert into database
    const stats = insertRecipients(rows);

    // Log results
    console.log('\n📈 Import Statistics:');
    console.log(`   ✅ Inserted: ${stats.inserted}`);
    console.log(`   ⏭️ Skipped (duplicates): ${stats.skipped}`);
    console.log(`   ❌ Invalid rows: ${stats.invalid}`);

    if (stats.errors.length > 0 && stats.errors.length <= 5) {
      console.log('\n⚠️ Invalid rows:');
      stats.errors.forEach((err, i) => {
        console.log(`   ${i + 1}. ${JSON.stringify(err.row)} - ${err.errors.join(', ')}`);
      });
    } else if (stats.errors.length > 5) {
      console.log(`\n⚠️ ${stats.errors.length} invalid rows (showing first 5)`);
      stats.errors.slice(0, 5).forEach((err, i) => {
        console.log(`   ${i + 1}. ${JSON.stringify(err.row)} - ${err.errors.join(', ')}`);
      });
    }

    return stats;
  } catch (error) {
    console.error('❌ Error loading Excel file:', error.message);
    throw error;
  }
}

/**
 * Get all Excel files from data directory
 * @returns {Array} List of Excel file paths
 */
function getExcelFiles() {
  const dataDir = process.env.EXCEL_DIR || path.join(__dirname, '..', 'data');
  
  if (!fs.existsSync(dataDir)) {
    return [];
  }

  return fs.readdirSync(dataDir)
    .filter(file => file.endsWith('.xlsx') || file.endsWith('.xls'))
    .map(file => path.join(dataDir, file));
}

module.exports = {
  parseExcelFile,
  normalizeRow,
  validateRow,
  insertRecipients,
  loadExcelToDatabase,
  getExcelFiles
};
