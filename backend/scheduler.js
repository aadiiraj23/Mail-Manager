/**
 * Email Scheduler Module
 * 
 * Handles automated daily email sending at a specific time.
 * Uses node-cron with timezone support for IST (Asia/Kolkata).
 * 
 * Features:
 * - Sends 10 emails per day at configurable time (default: 10:14 AM IST)
 * - Idempotent: Safe to restart, won't resend emails
 * - Tracks batch progress in database
 * - Sequential sending with delays to avoid spam flags
 */

const cron = require('node-cron');
const { db, getCurrentDayNumber, getTodaysBatchDayNumber } = require('./config/database');
const { sendBatchEmails } = require('./mailer');

// Configuration from environment
const EMAILS_PER_DAY = parseInt(process.env.EMAILS_PER_DAY) || 10;
const CRON_SCHEDULE = process.env.CRON_SCHEDULE || '14 10 * * *'; // 10:14 AM daily
const TIMEZONE = process.env.TIMEZONE || 'Asia/Kolkata';

// Track if a batch is currently running (prevents overlapping)
let batchInProgress = false;

/**
 * Get the next batch of pending recipients
 * @param {number} limit - Maximum number of recipients to fetch
 * @returns {Array} Array of recipient objects
 */
function getNextPendingRecipients(limit = EMAILS_PER_DAY) {
  const stmt = db.prepare(`
    SELECT id, name, email, title, company
    FROM recipients
    WHERE status = 'pending'
    ORDER BY id ASC
    LIMIT ?
  `);
  
  return stmt.all(limit);
}

/**
 * Update recipient status after sending
 * @param {number} id - Recipient ID
 * @param {string} status - 'sent' or 'failed'
 * @param {number} dayNumber - Batch day number
 * @param {string} errorMessage - Error message if failed
 */
function updateRecipientStatus(id, status, dayNumber, errorMessage = null) {
  const stmt = db.prepare(`
    UPDATE recipients
    SET status = ?,
        sent_at = CASE WHEN ? = 'sent' THEN DATETIME('now') ELSE sent_at END,
        day_number = ?,
        error_message = ?
    WHERE id = ?
  `);
  
  stmt.run(status, status, dayNumber, errorMessage, id);
}

/**
 * Create a new email log entry for today's batch
 * @param {number} dayNumber - The day number for this batch
 * @param {number} scheduledCount - Number of emails scheduled
 * @returns {number} The log entry ID
 */
function createEmailLog(dayNumber, scheduledCount) {
  const stmt = db.prepare(`
    INSERT INTO email_logs (day_number, scheduled_count, started_at)
    VALUES (?, ?, DATETIME('now'))
  `);
  
  const result = stmt.run(dayNumber, scheduledCount);
  return result.lastInsertRowid;
}

/**
 * Update email log after batch completion
 * @param {number} logId - Log entry ID
 * @param {number} sentCount - Number of emails successfully sent
 * @param {number} failedCount - Number of emails that failed
 */
function updateEmailLog(logId, sentCount, failedCount) {
  const stmt = db.prepare(`
    UPDATE email_logs
    SET sent_count = ?,
        failed_count = ?,
        completed_at = DATETIME('now')
    WHERE id = ?
  `);
  
  stmt.run(sentCount, failedCount, logId);
}

/**
 * Check if today's batch has already been sent
 * Ensures idempotency - safe to restart server
 * @returns {boolean} True if batch already sent today
 */
function isTodaysBatchComplete() {
  const today = new Date().toISOString().split('T')[0];
  
  const result = db.prepare(`
    SELECT COUNT(*) as count
    FROM email_logs
    WHERE DATE(started_at) = DATE(?)
      AND completed_at IS NOT NULL
  `).get(today);
  
  return result.count > 0;
}

/**
 * Check if there's an incomplete batch from today
 * @returns {Object|null} Incomplete batch info or null
 */
function getIncompleteBatch() {
  const today = new Date().toISOString().split('T')[0];
  
  return db.prepare(`
    SELECT id, day_number, scheduled_count, sent_count, failed_count
    FROM email_logs
    WHERE DATE(started_at) = DATE(?)
      AND completed_at IS NULL
    ORDER BY id DESC
    LIMIT 1
  `).get(today);
}

/**
 * Execute the daily email batch
 * This is the main function called by the cron job
 */
async function executeDailyBatch() {
  // Prevent overlapping batches
  if (batchInProgress) {
    console.log('⏳ Batch already in progress, skipping...');
    return;
  }

  console.log('\n' + '='.repeat(60));
  console.log(`📧 DAILY EMAIL BATCH - ${new Date().toLocaleString('en-IN', { timeZone: TIMEZONE })}`);
  console.log('='.repeat(60));

  // Check if today's batch is already complete (idempotency)
  if (isTodaysBatchComplete()) {
    console.log('✅ Today\'s batch already completed. Skipping.');
    return;
  }

  // Check for incomplete batch (resume if server restarted mid-batch)
  const incompleteBatch = getIncompleteBatch();
  if (incompleteBatch) {
    console.log(`⚠️ Found incomplete batch from today (Day ${incompleteBatch.day_number})`);
    console.log('   Continuing with remaining emails...');
  }

  batchInProgress = true;

  try {
    // Get next batch of pending recipients
    const recipients = getNextPendingRecipients(EMAILS_PER_DAY);
    
    if (recipients.length === 0) {
      console.log('📭 No pending recipients found. Queue is empty!');
      batchInProgress = false;
      return;
    }

    console.log(`\n📋 Found ${recipients.length} pending recipients`);

    // Determine day number
    const dayNumber = incompleteBatch ? incompleteBatch.day_number : getCurrentDayNumber();
    
    // Create log entry if new batch
    let logId;
    if (incompleteBatch) {
      logId = incompleteBatch.id;
    } else {
      logId = createEmailLog(dayNumber, recipients.length);
      console.log(`📅 Starting Day ${dayNumber} batch`);
    }

    // Progress callback to update status after each email
    const onProgress = async (recipient, result) => {
      const recipientRecord = recipients.find(r => r.email === recipient.email);
      if (recipientRecord) {
        updateRecipientStatus(
          recipientRecord.id,
          result.success ? 'sent' : 'failed',
          dayNumber,
          result.error || null
        );
      }
    };

    // Send emails
    const { sent, failed } = await sendBatchEmails(recipients, onProgress);

    // Update log
    updateEmailLog(logId, sent, failed);

    console.log('\n' + '-'.repeat(40));
    console.log(`✅ Batch complete: ${sent} sent, ${failed} failed`);
    console.log('-'.repeat(40) + '\n');

  } catch (error) {
    console.error('❌ Batch execution error:', error.message);
  } finally {
    batchInProgress = false;
  }
}

/**
 * Start the cron scheduler
 * @returns {Object} The cron task (can be stopped with .stop())
 */
function startScheduler() {
  console.log('\n📅 Starting Email Scheduler');
  console.log(`   Schedule: ${CRON_SCHEDULE} (${TIMEZONE})`);
  console.log(`   Emails per day: ${EMAILS_PER_DAY}`);
  
  // Validate cron expression
  if (!cron.validate(CRON_SCHEDULE)) {
    throw new Error(`Invalid cron expression: ${CRON_SCHEDULE}`);
  }

  const task = cron.schedule(CRON_SCHEDULE, executeDailyBatch, {
    scheduled: true,
    timezone: TIMEZONE
  });

  console.log('✅ Scheduler started successfully\n');
  
  // Calculate next run time
  const now = new Date();
  const [minute, hour] = CRON_SCHEDULE.split(' ');
  const nextRun = new Date(now);
  nextRun.setHours(parseInt(hour), parseInt(minute), 0, 0);
  
  if (nextRun <= now) {
    nextRun.setDate(nextRun.getDate() + 1);
  }
  
  console.log(`⏰ Next scheduled run: ${nextRun.toLocaleString('en-IN', { timeZone: TIMEZONE })}`);

  return task;
}

/**
 * Get scheduler status information
 * @returns {Object} Status info including next run, pending count, etc.
 */
function getSchedulerStatus() {
  const pendingCount = db.prepare('SELECT COUNT(*) as count FROM recipients WHERE status = ?').get('pending').count;
  const sentTodayCount = db.prepare(`
    SELECT COUNT(*) as count FROM recipients 
    WHERE status = 'sent' AND DATE(sent_at) = DATE('now')
  `).get().count;
  
  const [minute, hour] = CRON_SCHEDULE.split(' ');
  const now = new Date();
  const nextRun = new Date(now);
  nextRun.setHours(parseInt(hour), parseInt(minute), 0, 0);
  
  if (nextRun <= now) {
    nextRun.setDate(nextRun.getDate() + 1);
  }

  return {
    schedule: CRON_SCHEDULE,
    timezone: TIMEZONE,
    emailsPerDay: EMAILS_PER_DAY,
    nextRun: nextRun.toISOString(),
    pendingCount,
    sentTodayCount,
    batchInProgress,
    todayComplete: isTodaysBatchComplete()
  };
}

/**
 * Manually trigger a batch (for testing or manual runs)
 * @returns {Promise<void>}
 */
async function triggerManualBatch() {
  console.log('\n🔧 Manual batch trigger requested');
  await executeDailyBatch();
}

module.exports = {
  startScheduler,
  executeDailyBatch,
  getSchedulerStatus,
  triggerManualBatch,
  getNextPendingRecipients,
  EMAILS_PER_DAY,
  CRON_SCHEDULE,
  TIMEZONE
};
