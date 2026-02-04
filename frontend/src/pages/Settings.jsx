import { useState } from 'react';
import { loadExcel, triggerBatch, resetFailed, verifySMTP } from '../api';

/**
 * Settings Page
 * 
 * Provides controls for:
 * - Loading Excel file
 * - Manually triggering email batch
 * - Resetting failed emails
 * - Verifying SMTP connection
 */

export default function Settings() {
  const [loading, setLoading] = useState({});
  const [messages, setMessages] = useState({});

  // Handle action with loading state
  const handleAction = async (action, actionFn, successMsg) => {
    setLoading(prev => ({ ...prev, [action]: true }));
    setMessages(prev => ({ ...prev, [action]: null }));
    
    try {
      const result = await actionFn();
      setMessages(prev => ({
        ...prev,
        [action]: { type: 'success', text: successMsg || result.message || 'Success!' }
      }));
    } catch (err) {
      setMessages(prev => ({
        ...prev,
        [action]: { type: 'error', text: err.message }
      }));
    } finally {
      setLoading(prev => ({ ...prev, [action]: false }));
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Settings</h2>
        <p className="text-gray-500 mt-1">Manage your email automation system</p>
      </div>

      {/* Actions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Load Excel */}
        <div className="card">
          <div className="flex items-start space-x-4">
            <div className="p-3 bg-blue-100 rounded-lg">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-gray-900">Load Excel File</h3>
              <p className="text-sm text-gray-500 mt-1">
                Import HR contacts from the Excel file in the data folder.
              </p>
              <button
                onClick={() => handleAction('excel', loadExcel, 'Excel file loaded successfully!')}
                disabled={loading.excel}
                className="btn btn-primary mt-4"
              >
                {loading.excel ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Loading...
                  </>
                ) : (
                  'Load Excel'
                )}
              </button>
              {messages.excel && (
                <p className={`text-sm mt-2 ${messages.excel.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>
                  {messages.excel.text}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Verify SMTP */}
        <div className="card">
          <div className="flex items-start space-x-4">
            <div className="p-3 bg-green-100 rounded-lg">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-gray-900">Verify SMTP</h3>
              <p className="text-sm text-gray-500 mt-1">
                Test the Gmail SMTP connection to ensure emails can be sent.
              </p>
              <button
                onClick={() => handleAction('smtp', verifySMTP, 'SMTP connection verified!')}
                disabled={loading.smtp}
                className="btn btn-primary mt-4"
              >
                {loading.smtp ? 'Verifying...' : 'Verify Connection'}
              </button>
              {messages.smtp && (
                <p className={`text-sm mt-2 ${messages.smtp.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>
                  {messages.smtp.text}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Manual Trigger */}
        <div className="card">
          <div className="flex items-start space-x-4">
            <div className="p-3 bg-yellow-100 rounded-lg">
              <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-gray-900">Manual Trigger</h3>
              <p className="text-sm text-gray-500 mt-1">
                Manually trigger today's email batch. Use with caution!
              </p>
              <button
                onClick={() => {
                  if (window.confirm('Are you sure you want to trigger an email batch? This will send emails immediately.')) {
                    handleAction('trigger', triggerBatch, 'Batch triggered! Check server logs.');
                  }
                }}
                disabled={loading.trigger}
                className="btn bg-yellow-500 text-white hover:bg-yellow-600 mt-4"
              >
                {loading.trigger ? 'Triggering...' : 'Trigger Batch'}
              </button>
              {messages.trigger && (
                <p className={`text-sm mt-2 ${messages.trigger.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>
                  {messages.trigger.text}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Reset Failed */}
        <div className="card">
          <div className="flex items-start space-x-4">
            <div className="p-3 bg-red-100 rounded-lg">
              <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-gray-900">Reset Failed</h3>
              <p className="text-sm text-gray-500 mt-1">
                Reset all failed emails back to pending status for retry.
              </p>
              <button
                onClick={() => {
                  if (window.confirm('Reset all failed emails to pending? They will be queued for resend.')) {
                    handleAction('reset', resetFailed, 'Failed emails reset to pending!');
                  }
                }}
                disabled={loading.reset}
                className="btn bg-red-500 text-white hover:bg-red-600 mt-4"
              >
                {loading.reset ? 'Resetting...' : 'Reset Failed'}
              </button>
              {messages.reset && (
                <p className={`text-sm mt-2 ${messages.reset.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>
                  {messages.reset.text}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Configuration Info */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Configuration Guide</h3>
        <div className="prose prose-sm text-gray-600">
          <h4 className="text-gray-800 font-medium">Environment Variables (.env file)</h4>
          <pre className="bg-gray-100 p-4 rounded-lg text-sm overflow-x-auto">
{`# Email Configuration
EMAIL_USER=your.email@gmail.com
EMAIL_PASS=your-app-password

# Sender Info (appears in emails)
SENDER_NAME=Your Name
SENDER_PHONE=+91-XXXXXXXXXX

# Server Configuration
PORT=3001
FRONTEND_URL=http://localhost:5173

# Scheduler Settings
CRON_SCHEDULE=14 10 * * *
TIMEZONE=Asia/Kolkata
EMAILS_PER_DAY=10
EMAIL_DELAY_MS=5000

# File Paths
RESUME_PATH=../assets/resume.pdf
EXCEL_PATH=../data/hr_contacts.xlsx`}
          </pre>

          <h4 className="text-gray-800 font-medium mt-6">Excel File Format</h4>
          <p>Place your Excel file in the <code>data/</code> folder with these columns:</p>
          <table className="min-w-full mt-2">
            <thead>
              <tr className="bg-gray-100">
                <th className="px-4 py-2 text-left">Column</th>
                <th className="px-4 py-2 text-left">Required</th>
                <th className="px-4 py-2 text-left">Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="px-4 py-2 border-t">Name</td>
                <td className="px-4 py-2 border-t">Yes</td>
                <td className="px-4 py-2 border-t">HR contact name</td>
              </tr>
              <tr>
                <td className="px-4 py-2 border-t">Email</td>
                <td className="px-4 py-2 border-t">Yes</td>
                <td className="px-4 py-2 border-t">HR email address</td>
              </tr>
              <tr>
                <td className="px-4 py-2 border-t">Title</td>
                <td className="px-4 py-2 border-t">No</td>
                <td className="px-4 py-2 border-t">Job position</td>
              </tr>
              <tr>
                <td className="px-4 py-2 border-t">Company</td>
                <td className="px-4 py-2 border-t">Yes</td>
                <td className="px-4 py-2 border-t">Company name</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
