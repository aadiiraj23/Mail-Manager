/**
 * Email Mailer Module
 * 
 * Handles sending emails via Gmail SMTP using Nodemailer.
 * Features:
 * - Gmail App Password authentication
 * - HTML email template support
 * - PDF resume attachment
 * - Configurable delay between emails to avoid spam flags
 * 
 * IMPORTANT: Use Gmail App Password, NOT your regular password
 * Generate at: https://myaccount.google.com/apppasswords
 */

const nodemailer = require('nodemailer');
const path = require('path');
const fs = require('fs');

// Email delay between sends (milliseconds) - helps avoid spam flags
const EMAIL_DELAY_MS = parseInt(process.env.EMAIL_DELAY_MS) || 5000; // 5 seconds default

/**
 * Create and configure the Nodemailer transporter
 * Uses Gmail SMTP with App Password authentication
 * @returns {Object} Nodemailer transporter instance
 */
function createTransporter() {
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;

  if (!user || !pass) {
    throw new Error('EMAIL_USER and EMAIL_PASS must be set in environment variables');
  }

  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user,
      pass // This should be an App Password, not regular password
    },
    // Pool connections for better performance
    pool: true,
    maxConnections: 1, // Keep low to avoid rate limiting
    maxMessages: 10
  });
}

/**
 * Load email template from file
 * Supports variable substitution using {{variable}} syntax
 * @returns {Object} { subject: string, body: string }
 */
function loadEmailTemplate() {
  const templatePath = process.env.EMAIL_TEMPLATE_PATH || 
    path.join(__dirname, 'templates', 'email_template.html');
  
  // Check if custom template exists
  if (fs.existsSync(templatePath)) {
    const content = fs.readFileSync(templatePath, 'utf-8');
    
    // Parse subject from first line if it starts with "Subject:"
    const lines = content.split('\n');
    let subject = process.env.EMAIL_SUBJECT || 'Application for {{title}} Position at {{company}}';
    let body = content;
    
    if (lines[0].toLowerCase().startsWith('subject:')) {
      subject = lines[0].substring(8).trim();
      body = lines.slice(1).join('\n').trim();
    }
    
    return { subject, body };
  }

  // Default template if file doesn't exist
  return {
    subject: process.env.EMAIL_SUBJECT || 'Application for {{title}} Position at {{company}}',
    body: getDefaultTemplate()
  };
}

/**
 * Default email template
 * Used when no custom template file exists
 */
function getDefaultTemplate() {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .signature { margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <p>Dear {{name}},</p>
    
    <p>I hope this email finds you well. I am writing to express my strong interest in the <strong>{{title}}</strong> position at <strong>{{company}}</strong>.</p>
    
    <p>I have attached my resume for your review. I believe my skills and experience align well with the requirements of this role, and I am excited about the opportunity to contribute to your team.</p>
    
    <p>I would welcome the chance to discuss how my background and enthusiasm can benefit {{company}}. Please feel free to contact me at your earliest convenience to schedule a conversation.</p>
    
    <p>Thank you for considering my application. I look forward to hearing from you.</p>
    
    <div class="signature">
      <p>Best regards,<br>
      {{senderName}}<br>
      {{senderEmail}}<br>
      {{senderPhone}}</p>
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Replace template variables with actual values
 * @param {string} template - Template string with {{variable}} placeholders
 * @param {Object} data - Data object with values to substitute
 * @returns {string} Template with variables replaced
 */
function replaceTemplateVariables(template, data) {
  let result = template;
  
  // Replace all {{variable}} patterns
  const pattern = /\{\{(\w+)\}\}/g;
  result = result.replace(pattern, (match, key) => {
    return data[key] !== undefined ? data[key] : match;
  });
  
  return result;
}

/**
 * Send a single email
 * @param {Object} transporter - Nodemailer transporter
 * @param {Object} recipient - Recipient data { name, email, title, company }
 * @param {Object} template - Template { subject, body }
 * @returns {Promise<Object>} Result { success: boolean, error?: string }
 */
async function sendEmail(transporter, recipient, template) {
  const resumePath = process.env.RESUME_PATH || 
    path.join(__dirname, '..', 'assets', 'resume.pdf');

  // Template data including sender info from environment
  const templateData = {
    name: recipient.name,
    email: recipient.email,
    title: recipient.title || 'Software Developer',
    company: recipient.company,
    senderName: process.env.SENDER_NAME || 'Your Name',
    senderEmail: process.env.EMAIL_USER,
    senderPhone: process.env.SENDER_PHONE || ''
  };

  // Replace variables in subject and body
  const subject = replaceTemplateVariables(template.subject, templateData);
  const htmlBody = replaceTemplateVariables(template.body, templateData);

  // Build email options
  const mailOptions = {
    from: `"${templateData.senderName}" <${process.env.EMAIL_USER}>`,
    to: recipient.email,
    subject: subject,
    html: htmlBody,
    attachments: []
  };

  // Attach resume if file exists
  if (fs.existsSync(resumePath)) {
    mailOptions.attachments.push({
      filename: path.basename(resumePath),
      path: resumePath
    });
  } else {
    console.warn(`⚠️ Resume file not found: ${resumePath}`);
  }

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ Email sent to ${recipient.email} - Message ID: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`❌ Failed to send email to ${recipient.email}: ${error.message}`);
    return { success: false, error: error.message };
  }
}

/**
 * Send emails to multiple recipients with delay between each
 * @param {Array} recipients - Array of recipient objects
 * @param {Function} onProgress - Callback after each email (recipient, result)
 * @returns {Promise<Object>} Stats { sent, failed, results }
 */
async function sendBatchEmails(recipients, onProgress = null) {
  const transporter = createTransporter();
  const template = loadEmailTemplate();
  
  const results = [];
  let sent = 0;
  let failed = 0;

  console.log(`\n📧 Starting batch send to ${recipients.length} recipients...`);
  console.log(`   Delay between emails: ${EMAIL_DELAY_MS}ms`);

  for (let i = 0; i < recipients.length; i++) {
    const recipient = recipients[i];
    
    console.log(`\n[${i + 1}/${recipients.length}] Sending to: ${recipient.email}`);
    
    const result = await sendEmail(transporter, recipient, template);
    results.push({ recipient, ...result });
    
    if (result.success) {
      sent++;
    } else {
      failed++;
    }

    // Call progress callback if provided
    if (onProgress) {
      await onProgress(recipient, result);
    }

    // Add delay between emails (except for the last one)
    if (i < recipients.length - 1) {
      console.log(`   Waiting ${EMAIL_DELAY_MS}ms before next email...`);
      await sleep(EMAIL_DELAY_MS);
    }
  }

  // Close the transporter pool
  transporter.close();

  console.log(`\n📊 Batch complete: ${sent} sent, ${failed} failed`);
  
  return { sent, failed, results };
}

/**
 * Verify SMTP connection
 * @returns {Promise<boolean>} True if connection successful
 */
async function verifyConnection() {
  try {
    const transporter = createTransporter();
    await transporter.verify();
    console.log('✅ SMTP connection verified');
    transporter.close();
    return true;
  } catch (error) {
    console.error('❌ SMTP connection failed:', error.message);
    return false;
  }
}

/**
 * Utility sleep function
 * @param {number} ms - Milliseconds to sleep
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = {
  createTransporter,
  loadEmailTemplate,
  replaceTemplateVariables,
  sendEmail,
  sendBatchEmails,
  verifyConnection,
  EMAIL_DELAY_MS
};
