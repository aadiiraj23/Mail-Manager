import { useState, useEffect } from 'react';
import { getStatus } from '../api';
import StatCard from '../components/StatCard';
import SchedulerInfo from '../components/SchedulerInfo';

/**
 * Dashboard Page
 * 
 * Shows overview of email automation status:
 * - Today's progress (sent/failed/pending)
 * - Total statistics
 * - Scheduler information
 */

export default function Dashboard({ refreshKey }) {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchStatus() {
      try {
        setLoading(true);
        const response = await getStatus();
        setStatus(response.data);
        setError(null);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchStatus();
  }, [refreshKey]);

  if (loading && !status) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
        <svg className="w-12 h-12 text-red-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <h3 className="text-lg font-medium text-red-800">Connection Error</h3>
        <p className="text-red-600 mt-1">{error}</p>
        <p className="text-sm text-red-500 mt-4">Make sure the backend server is running on port 3001</p>
      </div>
    );
  }

  const { total, today, scheduler } = status;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Dashboard</h2>
        <p className="text-gray-500 mt-1">Overview of your email automation system</p>
      </div>

      {/* Today's Status Section */}
      <section>
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
          <svg className="w-5 h-5 mr-2 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          Today's Status
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatCard
            title="Scheduled Today"
            value={today.scheduled}
            icon="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
            color="blue"
          />
          <StatCard
            title="Sent Today"
            value={today.sent}
            icon="M5 13l4 4L19 7"
            color="green"
            subtitle={today.sent > 0 ? `${Math.round((today.sent / today.scheduled) * 100)}% complete` : null}
          />
          <StatCard
            title="Failed Today"
            value={today.failed}
            icon="M6 18L18 6M6 6l12 12"
            color="red"
          />
          <StatCard
            title="Remaining"
            value={total.pending}
            icon="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
            color="yellow"
          />
        </div>
      </section>

      {/* Progress Bar */}
      {today.scheduled > 0 && (
        <section className="card">
          <h4 className="text-sm font-medium text-gray-700 mb-3">Today's Progress</h4>
          <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
            <div className="h-full flex">
              <div 
                className="bg-green-500 transition-all duration-500"
                style={{ width: `${(today.sent / today.scheduled) * 100}%` }}
              ></div>
              <div 
                className="bg-red-500 transition-all duration-500"
                style={{ width: `${(today.failed / today.scheduled) * 100}%` }}
              ></div>
            </div>
          </div>
          <div className="flex justify-between mt-2 text-xs text-gray-500">
            <span>{today.sent} sent</span>
            <span>{today.failed} failed</span>
            <span>{today.scheduled - today.sent - today.failed} remaining</span>
          </div>
        </section>
      )}

      {/* Overall Statistics */}
      <section>
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
          <svg className="w-5 h-5 mr-2 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          Overall Statistics
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatCard
            title="Total Recipients"
            value={total.total}
            icon="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
            color="gray"
          />
          <StatCard
            title="Total Sent"
            value={total.sent}
            icon="M3 19v-8.93a2 2 0 01.89-1.664l7-4.666a2 2 0 012.22 0l7 4.666A2 2 0 0121 10.07V19M3 19a2 2 0 002 2h14a2 2 0 002-2M3 19l6.75-4.5M21 19l-6.75-4.5M3 10l6.75 4.5M21 10l-6.75 4.5m0 0l-1.14.76a2 2 0 01-2.22 0l-1.14-.76"
            color="green"
          />
          <StatCard
            title="Total Failed"
            value={total.failed}
            icon="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            color="red"
          />
          <StatCard
            title="Success Rate"
            value={total.sent + total.failed > 0 ? `${Math.round((total.sent / (total.sent + total.failed)) * 100)}%` : 'N/A'}
            icon="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
            color="blue"
          />
        </div>
      </section>

      {/* Scheduler Info */}
      <SchedulerInfo scheduler={scheduler} />
    </div>
  );
}
