/**
 * API Client Module
 * 
 * Handles all API calls to the backend server.
 * Includes error handling and response formatting.
 */

const API_BASE = '/api';

/**
 * Generic fetch wrapper with error handling
 */
async function fetchApi(endpoint, options = {}) {
  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `HTTP error ${response.status}`);
    }

    return data;
  } catch (error) {
    console.error(`API Error (${endpoint}):`, error);
    throw error;
  }
}

/**
 * Get dashboard status and metrics
 */
export async function getStatus() {
  return fetchApi('/status');
}

/**
 * Get pending queue
 * @param {number} limit - Maximum number of items to fetch
 */
export async function getQueue(limit = 20) {
  return fetchApi(`/queue?limit=${limit}`);
}

/**
 * Get sent emails history
 * @param {number} page - Page number
 * @param {number} limit - Items per page
 */
export async function getHistory(page = 1, limit = 20) {
  return fetchApi(`/history?page=${page}&limit=${limit}`);
}

/**
 * Get all recipients with optional filtering
 * @param {Object} params - { page, limit, status }
 */
export async function getRecipients(params = {}) {
  const query = new URLSearchParams(params).toString();
  return fetchApi(`/recipients?${query}`);
}

/**
 * Get daily batch logs
 * @param {number} limit - Number of days to fetch
 */
export async function getDailyLogs(limit = 30) {
  return fetchApi(`/daily-logs?limit=${limit}`);
}

/**
 * Trigger Excel file reload
 * @param {string} path - Optional custom path
 */
export async function loadExcel(path = null) {
  return fetchApi('/load-excel', {
    method: 'POST',
    body: JSON.stringify({ path })
  });
}

/**
 * Manually trigger email batch
 */
export async function triggerBatch() {
  return fetchApi('/trigger-batch', {
    method: 'POST',
    body: JSON.stringify({ confirm: true })
  });
}

/**
 * Reset failed emails to pending
 */
export async function resetFailed() {
  return fetchApi('/reset-failed', {
    method: 'POST'
  });
}

/**
 * Verify SMTP connection
 */
export async function verifySMTP() {
  return fetchApi('/verify-smtp', {
    method: 'POST'
  });
}

/**
 * Health check
 */
export async function healthCheck() {
  return fetchApi('/health');
}
