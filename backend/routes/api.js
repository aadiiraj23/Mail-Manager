/**
 * API Routes Module
 * 
 * Provides REST API endpoints for the frontend dashboard.
 * All routes are prefixed with /api
 * 
 * Endpoints:
 * - GET /api/status - Dashboard status and metrics
 * - GET /api/queue - Upcoming pending companies
 * - GET /api/history - Sent emails history
 * - GET /api/recipients - All recipients with pagination
 * - POST /api/load-excel - Trigger Excel file reload
 * - POST /api/trigger-batch - Manually trigger email batch
 * - GET /api/health - Health check endpoint
 */

const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const { loadExcelToDatabase, getExcelFiles } = require('../excelLoader');
const { getSchedulerStatus, triggerManualBatch, getNextPendingRecipients } = require('../scheduler');
const { verifyConnection } = require('../mailer');

/**
 * GET /api/status
 * Returns dashboard status including today's metrics
 */
router.get('/status', (req, res) => {
  try {
    // Get today's date in SQLite format
    const today = new Date().toISOString().split('T')[0];
    
    // Total counts by status
    const statusCounts = db.prepare(`
      SELECT 
        status,
        COUNT(*) as count
      FROM recipients
      GROUP BY status
    `).all();

    // Convert to object
    const counts = {
      pending: 0,
      sent: 0,
      failed: 0
    };
    statusCounts.forEach(row => {
      counts[row.status] = row.count;
    });

    // Today's counts
    const todayStats = db.prepare(`
      SELECT 
        COUNT(CASE WHEN status = 'sent' AND DATE(sent_at) = DATE(?) THEN 1 END) as sent_today,
        COUNT(CASE WHEN status = 'failed' AND DATE(sent_at) = DATE(?) THEN 1 END) as failed_today
      FROM recipients
    `).get(today, today);

    // Get scheduler status
    const schedulerStatus = getSchedulerStatus();

    // Get today's batch info
    const todayBatch = db.prepare(`
      SELECT * FROM email_logs
      WHERE DATE(started_at) = DATE(?)
      ORDER BY id DESC
      LIMIT 1
    `).get(today);

    res.json({
      success: true,
      data: {
        total: {
          pending: counts.pending,
          sent: counts.sent,
          failed: counts.failed,
          total: counts.pending + counts.sent + counts.failed
        },
        today: {
          sent: todayStats.sent_today,
          failed: todayStats.failed_today,
          scheduled: schedulerStatus.emailsPerDay,
          batch: todayBatch || null
        },
        scheduler: schedulerStatus
      }
    });
  } catch (error) {
    console.error('Status API error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/queue
 * Returns upcoming pending companies
 * Query params: limit (default 20)
 */
router.get('/queue', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    
    const queue = db.prepare(`
      SELECT id, name, email, title, company, created_at
      FROM recipients
      WHERE status = 'pending'
      ORDER BY id ASC
      LIMIT ?
    `).all(limit);

    // Calculate which batch each recipient will be in
    const emailsPerDay = parseInt(process.env.EMAILS_PER_DAY) || 10;
    const queueWithBatch = queue.map((item, index) => ({
      ...item,
      estimatedDay: Math.floor(index / emailsPerDay) + 1,
      positionInDay: (index % emailsPerDay) + 1
    }));

    res.json({
      success: true,
      data: {
        queue: queueWithBatch,
        totalPending: db.prepare('SELECT COUNT(*) as count FROM recipients WHERE status = ?').get('pending').count
      }
    });
  } catch (error) {
    console.error('Queue API error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/history
 * Returns sent emails history with pagination
 * Query params: page (default 1), limit (default 20)
 */
router.get('/history', (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;

    const history = db.prepare(`
      SELECT id, name, email, title, company, status, sent_at, day_number, error_message
      FROM recipients
      WHERE status IN ('sent', 'failed')
      ORDER BY sent_at DESC
      LIMIT ? OFFSET ?
    `).all(limit, offset);

    const totalCount = db.prepare(`
      SELECT COUNT(*) as count FROM recipients WHERE status IN ('sent', 'failed')
    `).get().count;

    res.json({
      success: true,
      data: {
        history,
        pagination: {
          page,
          limit,
          total: totalCount,
          totalPages: Math.ceil(totalCount / limit)
        }
      }
    });
  } catch (error) {
    console.error('History API error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/recipients
 * Returns all recipients with pagination and filtering
 * Query params: page, limit, status (pending|sent|failed)
 */
router.get('/recipients', (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const status = req.query.status;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM recipients';
    let countQuery = 'SELECT COUNT(*) as count FROM recipients';
    const params = [];

    if (status && ['pending', 'sent', 'failed'].includes(status)) {
      query += ' WHERE status = ?';
      countQuery += ' WHERE status = ?';
      params.push(status);
    }

    query += ' ORDER BY id ASC LIMIT ? OFFSET ?';

    const recipients = db.prepare(query).all(...params, limit, offset);
    const totalCount = db.prepare(countQuery).get(...params).count;

    res.json({
      success: true,
      data: {
        recipients,
        pagination: {
          page,
          limit,
          total: totalCount,
          totalPages: Math.ceil(totalCount / limit)
        }
      }
    });
  } catch (error) {
    console.error('Recipients API error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/daily-logs
 * Returns email batch logs by day
 */
router.get('/daily-logs', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 30;
    
    const logs = db.prepare(`
      SELECT * FROM email_logs
      ORDER BY day_number DESC
      LIMIT ?
    `).all(limit);

    res.json({
      success: true,
      data: { logs }
    });
  } catch (error) {
    console.error('Daily logs API error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/load-excel
 * Trigger Excel file reload
 * Body: { path?: string } - optional custom path
 */
router.post('/load-excel', (req, res) => {
  try {
    const customPath = req.body.path;
    const stats = loadExcelToDatabase(customPath);
    
    res.json({
      success: true,
      message: 'Excel file loaded successfully',
      data: stats
    });
  } catch (error) {
    console.error('Load Excel API error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/excel-files
 * List available Excel files in data directory
 */
router.get('/excel-files', (req, res) => {
  try {
    const files = getExcelFiles();
    res.json({
      success: true,
      data: { files }
    });
  } catch (error) {
    console.error('Excel files API error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/trigger-batch
 * Manually trigger an email batch (for testing)
 * Protected: requires confirmation in body
 */
router.post('/trigger-batch', async (req, res) => {
  try {
    const { confirm } = req.body;
    
    if (confirm !== true) {
      return res.status(400).json({
        success: false,
        error: 'Please confirm manual trigger by sending { confirm: true }'
      });
    }

    // Run batch asynchronously
    res.json({
      success: true,
      message: 'Manual batch triggered. Check server logs for progress.'
    });

    // Execute after response
    setImmediate(triggerManualBatch);
  } catch (error) {
    console.error('Trigger batch API error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/reset-failed
 * Reset failed emails back to pending status
 */
router.post('/reset-failed', (req, res) => {
  try {
    const result = db.prepare(`
      UPDATE recipients 
      SET status = 'pending', 
          sent_at = NULL, 
          day_number = NULL, 
          error_message = NULL
      WHERE status = 'failed'
    `).run();

    res.json({
      success: true,
      message: `Reset ${result.changes} failed emails to pending`
    });
  } catch (error) {
    console.error('Reset failed API error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/verify-smtp
 * Verify SMTP connection
 */
router.post('/verify-smtp', async (req, res) => {
  try {
    const isValid = await verifyConnection();
    res.json({
      success: true,
      data: { connected: isValid }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/health
 * Health check endpoint
 */
router.get('/health', (req, res) => {
  try {
    // Quick DB check
    db.prepare('SELECT 1').get();
    
    res.json({
      success: true,
      status: 'healthy',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      status: 'unhealthy',
      error: error.message
    });
  }
});

module.exports = router;
