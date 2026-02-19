interface Job {
  id: string
  name: string
  type: 'cron' | 'subagent' | 'oneoff'
  status: 'running' | 'scheduled' | 'completed' | 'failed'
  schedule?: string
  nextRun?: Date
  enabled: boolean
}

interface JobsListProps {
  jobs: Job[]
  onRefresh: () => void
}

export default function JobsList({ jobs, onRefresh }: JobsListProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'running': return 'status-success'
      case 'scheduled': return 'status-info'
      case 'completed': return 'status-success'
      case 'failed': return 'status-error'
      default: return 'status-info'
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'cron':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        )
      case 'subagent':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
        )
      case 'oneoff':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        )
    }
  }

  const formatNextRun = (date: Date) => {
    const now = new Date()
    const diff = date.getTime() - now.getTime()
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
    
    if (hours > 24) {
      return `in ${Math.floor(hours / 24)}d ${hours % 24}h`
    } else if (hours > 0) {
      return `in ${hours}h ${minutes}m`
    } else if (minutes > 0) {
      return `in ${minutes}m`
    } else {
      return 'soon'
    }
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Active Jobs</h3>
        <button 
          onClick={onRefresh}
          className="p-2 text-gray-400 hover:text-gray-600 transition-colors duration-200"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0V9a8 8 0 1115.356 2M15 15v5h-.582M4.644 12A8.001 8.001 0 0019.418 15m0 0V15a8 8 0 01-15.356-2" />
          </svg>
        </button>
      </div>

      <div className="space-y-4">
        {jobs.length === 0 ? (
          <div className="text-center py-8">
            <svg className="w-12 h-12 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <p className="text-gray-500">No jobs running</p>
          </div>
        ) : (
          jobs.map((job) => (
            <div key={job.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors duration-200">
              <div className="flex items-center space-x-4">
                <div className="flex items-center justify-center w-8 h-8 bg-white rounded-lg shadow-sm">
                  <div className="text-gray-600">
                    {getTypeIcon(job.type)}
                  </div>
                </div>
                
                <div>
                  <h4 className="font-medium text-gray-900">{job.name}</h4>
                  <div className="flex items-center space-x-2 mt-1">
                    <span className={`status-badge ${getStatusColor(job.status)}`}>
                      {job.status}
                    </span>
                    <span className="text-sm text-gray-500 capitalize">{job.type}</span>
                  </div>
                </div>
              </div>

              <div className="text-right">
                {job.nextRun && (
                  <>
                    <p className="text-sm font-medium text-gray-900">
                      {formatNextRun(job.nextRun)}
                    </p>
                    <p className="text-xs text-gray-500">
                      {job.schedule}
                    </p>
                  </>
                )}
                
                <div className="flex items-center justify-end space-x-2 mt-2">
                  <button className="text-sm text-primary-600 hover:text-primary-700 font-medium">
                    View
                  </button>
                  <span className="text-gray-300">•</span>
                  <button className="text-sm text-gray-500 hover:text-gray-700">
                    {job.enabled ? 'Disable' : 'Enable'}
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="mt-6 pt-4 border-t border-gray-200">
        <button className="btn-primary w-full">
          Create New Job
        </button>
      </div>
    </div>
  )
}