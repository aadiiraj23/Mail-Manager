/**
 * SchedulerInfo Component
 * 
 * Displays scheduler configuration and status.
 * Shows next run time, schedule, and current batch status.
 */

export default function SchedulerInfo({ scheduler }) {
  if (!scheduler) return null;

  // Format next run time
  const formatNextRun = (isoString) => {
    const date = new Date(isoString);
    return date.toLocaleString('en-IN', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      timeZoneName: 'short'
    });
  };

  // Parse cron schedule for display
  const parseCronSchedule = (cron) => {
    const parts = cron.split(' ');
    if (parts.length >= 2) {
      const minute = parts[0].padStart(2, '0');
      const hour = parts[1].padStart(2, '0');
      return `${hour}:${minute}`;
    }
    return cron;
  };

  return (
    <section>
      <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
        <svg className="w-5 h-5 mr-2 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        Scheduler Status
      </h3>
      
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Schedule Time */}
          <div className="flex items-start space-x-3">
            <div className="p-2 bg-purple-100 rounded-lg">
              <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Daily Schedule</p>
              <p className="text-lg font-semibold text-gray-900">
                {parseCronSchedule(scheduler.schedule)}
              </p>
              <p className="text-xs text-gray-400">{scheduler.timezone}</p>
            </div>
          </div>

          {/* Next Run */}
          <div className="flex items-start space-x-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Next Run</p>
              <p className="text-sm font-semibold text-gray-900">
                {formatNextRun(scheduler.nextRun)}
              </p>
            </div>
          </div>

          {/* Emails Per Day */}
          <div className="flex items-start space-x-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Emails Per Day</p>
              <p className="text-lg font-semibold text-gray-900">{scheduler.emailsPerDay}</p>
            </div>
          </div>

          {/* Status */}
          <div className="flex items-start space-x-3">
            <div className={`p-2 rounded-lg ${scheduler.batchInProgress ? 'bg-yellow-100' : scheduler.todayComplete ? 'bg-green-100' : 'bg-gray-100'}`}>
              <svg className={`w-5 h-5 ${scheduler.batchInProgress ? 'text-yellow-600' : scheduler.todayComplete ? 'text-green-600' : 'text-gray-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {scheduler.batchInProgress ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                ) : scheduler.todayComplete ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                )}
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Status</p>
              <p className={`text-sm font-semibold ${
                scheduler.batchInProgress ? 'text-yellow-700' : scheduler.todayComplete ? 'text-green-700' : 'text-gray-700'
              }`}>
                {scheduler.batchInProgress ? 'Batch In Progress' : scheduler.todayComplete ? 'Today Complete' : 'Waiting'}
              </p>
            </div>
          </div>
        </div>

        {/* Additional Info */}
        <div className="mt-6 pt-6 border-t border-gray-200">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center space-x-4">
              <span className="text-gray-500">
                <strong className="text-gray-900">{scheduler.pendingCount}</strong> emails pending
              </span>
              <span className="text-gray-300">|</span>
              <span className="text-gray-500">
                <strong className="text-gray-900">{scheduler.sentTodayCount}</strong> sent today
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
              <span className="text-gray-500">Scheduler Active</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
