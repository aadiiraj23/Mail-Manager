/**
 * Excel Loading Script
 * 
 * Run this script to load HR contacts from Excel file into database.
 * Can specify a custom path as command line argument.
 * 
 * Usage: 
 *   npm run load-excel
 *   node scripts/loadExcel.js path/to/file.xlsx
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '..', '.env') });

const { initializeDatabase } = require('../config/database');
const { loadExcelToDatabase } = require('../excelLoader');

console.log('📊 Excel Loading Script\n');

// Get custom path from command line if provided
const customPath = process.argv[2];

try {
  // Ensure database is initialized
  initializeDatabase();
  
  // Load Excel file
  const stats = loadExcelToDatabase(customPath);
  
  console.log('\n✅ Excel loading complete!\n');
  
} catch (error) {
  console.error('\n❌ Error:', error.message);
  process.exit(1);
}
