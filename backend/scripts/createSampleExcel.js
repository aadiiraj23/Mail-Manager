/**
 * Sample Excel File Creator
 * 
 * Creates a sample hr_contacts.xlsx file with example data
 * for testing the email automation system.
 * 
 * Usage: node scripts/createSampleExcel.js
 */

const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');

// Sample HR contacts data
const sampleData = [
  { Name: 'Priya Sharma', Email: 'priya.sharma@example.com', Title: 'HR Manager', Company: 'Tech Solutions Pvt Ltd' },
  { Name: 'Rahul Verma', Email: 'rahul.verma@example.com', Title: 'Technical Recruiter', Company: 'Digital Innovations Inc' },
  { Name: 'Anita Patel', Email: 'anita.patel@example.com', Title: 'Talent Acquisition Lead', Company: 'Cloud Systems Ltd' },
  { Name: 'Amit Kumar', Email: 'amit.kumar@example.com', Title: 'HR Business Partner', Company: 'Data Analytics Corp' },
  { Name: 'Sneha Reddy', Email: 'sneha.reddy@example.com', Title: 'Recruitment Specialist', Company: 'Software Solutions' },
  { Name: 'Vikram Singh', Email: 'vikram.singh@example.com', Title: 'HR Coordinator', Company: 'AI Innovations' },
  { Name: 'Meera Nair', Email: 'meera.nair@example.com', Title: 'Senior Recruiter', Company: 'FinTech Services' },
  { Name: 'Rajesh Gupta', Email: 'rajesh.gupta@example.com', Title: 'HR Director', Company: 'E-Commerce Hub' },
  { Name: 'Pooja Sharma', Email: 'pooja.sharma@example.com', Title: 'Talent Manager', Company: 'Healthcare Tech' },
  { Name: 'Arjun Menon', Email: 'arjun.menon@example.com', Title: 'HR Executive', Company: 'EdTech Solutions' },
  { Name: 'Kavita Joshi', Email: 'kavita.joshi@example.com', Title: 'Recruitment Manager', Company: 'Logistics Pro' },
  { Name: 'Sanjay Rao', Email: 'sanjay.rao@example.com', Title: 'HR Specialist', Company: 'Manufacturing Inc' },
  { Name: 'Deepa Iyer', Email: 'deepa.iyer@example.com', Title: 'Talent Acquisition', Company: 'Retail Giant' },
  { Name: 'Nikhil Kapoor', Email: 'nikhil.kapoor@example.com', Title: 'HR Manager', Company: 'Media Productions' },
  { Name: 'Swati Agarwal', Email: 'swati.agarwal@example.com', Title: 'Senior HR', Company: 'Consulting Group' }
];

// Create data directory if it doesn't exist
const dataDir = path.join(__dirname, '..', '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Create workbook and worksheet
const workbook = XLSX.utils.book_new();
const worksheet = XLSX.utils.json_to_sheet(sampleData);

// Set column widths for better readability
worksheet['!cols'] = [
  { wch: 20 }, // Name
  { wch: 30 }, // Email
  { wch: 25 }, // Title
  { wch: 25 }  // Company
];

// Add worksheet to workbook
XLSX.utils.book_append_sheet(workbook, worksheet, 'HR Contacts');

// Write to file
const outputPath = path.join(dataDir, 'hr_contacts.xlsx');
XLSX.writeFile(workbook, outputPath);

console.log('✅ Sample Excel file created successfully!');
console.log(`📁 Location: ${outputPath}`);
console.log(`📊 Total contacts: ${sampleData.length}`);
console.log('\n⚠️ NOTE: These are example emails. Replace with real HR contacts before use!');
