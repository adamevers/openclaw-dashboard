interface Provider {
  name: string
  model: string
  tokens: number
  cost: number
}

interface DailyUsage {
  day: string
  tokens: number
  cost: number
}

interface TokenUsageProps {
  todayTokens: number
  todaySpend: number
  monthlySpend: number
  providers: Provider[]
  dailyUsage: DailyUsage[]
}

const PROVIDER_COLORS: Record<string, string> = {
  'Anthropic': 'bg-orange-500',
  'OpenAI': 'bg-green-500',
  'Google': 'bg-blue-500',
}

export default function TokenUsage({ todayTokens, todaySpend, monthlySpend, providers, dailyUsage }: TokenUsageProps) {
  const maxTokens = Math.max(...dailyUsage.map(d => d.tokens), 1)
  const todayDayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date().getDay()]

  // Calculate provider percentages
  const totalProviderTokens = providers.reduce((sum, p) => sum + p.tokens, 0) || 1
  const providersWithMeta = providers.map(p => ({
    ...p,
    percentage: Math.round((p.tokens / totalProviderTokens) * 100),
    color: PROVIDER_COLORS[p.name] || 'bg-gray-500'
  }))

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Token Usage</h3>
        <div className="flex items-center space-x-2">
          <span className="text-sm text-gray-500">Today:</span>
          <span className="text-sm font-medium text-gray-900">${todaySpend.toFixed(2)}</span>
        </div>
      </div>

      {/* Daily Usage Chart */}
      {dailyUsage.length > 0 && (
        <div className="mb-8">
          <h4 className="text-sm font-medium text-gray-700 mb-4">Recent Days</h4>
          <div className="flex items-end space-x-2 h-32">
            {dailyUsage.map((day) => {
              const height = day.tokens > 0 ? (day.tokens / maxTokens) * 100 : 5
              const isToday = day.day === todayDayName
              
              return (
                <div key={day.day} className="flex-1 flex flex-col items-center">
                  <div 
                    className={`w-full rounded-t-sm transition-all duration-500 ${
                      isToday ? 'bg-primary-500' : 'bg-gray-300'
                    }`}
                    style={{ 
                      height: `${height}%`,
                      minHeight: day.tokens > 0 ? '8px' : '4px'
                    }}
                    title={`${day.tokens.toLocaleString()} tokens - $${day.cost.toFixed(2)}`}
                  />
                  <span className="text-xs text-gray-500 mt-2">{day.day}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Provider Breakdown */}
      <div className="mb-6">
        <h4 className="text-sm font-medium text-gray-700 mb-4">Providers Today</h4>
        {providersWithMeta.length === 0 ? (
          <p className="text-sm text-gray-400">No usage data yet</p>
        ) : (
          <div className="space-y-3">
            {providersWithMeta.map((provider) => (
              <div key={`${provider.name}-${provider.model}`} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className={`w-3 h-3 rounded-full ${provider.color}`} />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{provider.name}</p>
                    <p className="text-xs text-gray-500">{provider.model}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">{provider.tokens.toLocaleString()}</p>
                  <p className="text-xs text-gray-500">${provider.cost.toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Monthly Summary */}
      <div className="pt-4 border-t border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-900">Monthly Total</p>
            <p className="text-xs text-gray-500">{new Date().toLocaleString('default', { month: 'short', year: 'numeric' })}</p>
          </div>
          <div className="text-right">
            <p className="text-lg font-bold text-gray-900">${monthlySpend.toFixed(2)}</p>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <div className="flex space-x-3">
          <a href="/tokens" className="btn-secondary flex-1 text-sm text-center">
            View Details
          </a>
          <button className="btn-secondary flex-1 text-sm">
            Set Budget
          </button>
        </div>
      </div>
    </div>
  )
}
