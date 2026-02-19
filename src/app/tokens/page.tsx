'use client'

import { useState, useEffect } from 'react'
import Navigation from '@/components/Navigation'

interface TokenUsage {
  provider: string
  model: string
  inputTokens: number
  outputTokens: number
  totalTokens: number
  cost: number
  requests: number
  date: string
}

interface ProviderStats {
  provider: string
  totalCost: number
  totalTokens: number
  requests: number
  models: string[]
}

export default function TokensPage() {
  const [usage, setUsage] = useState<TokenUsage[]>([])
  const [providerStats, setProviderStats] = useState<ProviderStats[]>([])
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState('7d')
  const [selectedProvider, setSelectedProvider] = useState<string>('all')

  useEffect(() => {
    fetchTokenUsage()
  }, [timeRange])

  const fetchTokenUsage = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/stats')
      const data = await res.json()
      
      if (data.success && data.tokenUsage) {
        // Convert provider data from API into TokenUsage rows
        const apiProviders = data.tokenUsage.providers || []
        const usageRows: TokenUsage[] = apiProviders.map((p: any) => ({
          provider: p.name,
          model: p.model,
          inputTokens: 0, // API doesn't break down per-provider input/output yet
          outputTokens: 0,
          totalTokens: p.tokens,
          cost: p.cost,
          requests: 0,
          date: new Date().toISOString()
        }))
        
        setUsage(usageRows)

        // Aggregate provider stats from the same data
        const stats = usageRows.reduce((acc: Record<string, ProviderStats>, item) => {
          if (!acc[item.provider]) {
            acc[item.provider] = {
              provider: item.provider,
              totalCost: 0,
              totalTokens: 0,
              requests: 0,
              models: []
            }
          }
          
          acc[item.provider].totalCost += item.cost
          acc[item.provider].totalTokens += item.totalTokens
          acc[item.provider].requests += item.requests
          
          if (!acc[item.provider].models.includes(item.model)) {
            acc[item.provider].models.push(item.model)
          }
          
          return acc
        }, {})

        setProviderStats(Object.values(stats))
      }
    } catch (error) {
      console.error('Failed to fetch token usage:', error)
    } finally {
      setLoading(false)
    }
  }

  const totalCost = providerStats.reduce((sum, stats) => sum + stats.totalCost, 0)
  const totalTokens = providerStats.reduce((sum, stats) => sum + stats.totalTokens, 0)
  const totalRequests = providerStats.reduce((sum, stats) => sum + stats.requests, 0)

  const filteredUsage = selectedProvider === 'all' 
    ? usage 
    : usage.filter(item => item.provider === selectedProvider)

  const getProviderColor = (provider: string) => {
    switch (provider.toLowerCase()) {
      case 'anthropic': return 'bg-orange-100 text-orange-800'
      case 'openai': return 'bg-green-100 text-green-800'
      case 'google': return 'bg-blue-100 text-blue-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="flex items-center justify-center min-h-[calc(100vh-64px)]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Token Analytics</h1>
              <p className="text-gray-600 mt-2">Monitor AI model usage and costs</p>
            </div>
            <div className="mt-4 sm:mt-0 flex space-x-3">
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="1d">Last 24 hours</option>
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="90d">Last 90 days</option>
              </select>
              <button className="btn-primary">
                Export Data
              </button>
            </div>
          </div>
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="card">
            <div className="flex items-center">
              <div className="p-3 rounded-lg bg-green-100 text-green-600">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-2xl font-bold text-gray-900">${totalCost.toFixed(2)}</p>
                <p className="text-sm text-gray-600">Total Cost</p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="p-3 rounded-lg bg-blue-100 text-blue-600">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-2xl font-bold text-gray-900">
                  {(totalTokens / 1000).toFixed(1)}K
                </p>
                <p className="text-sm text-gray-600">Total Tokens</p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="p-3 rounded-lg bg-purple-100 text-purple-600">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-2xl font-bold text-gray-900">{totalRequests}</p>
                <p className="text-sm text-gray-600">API Requests</p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="p-3 rounded-lg bg-yellow-100 text-yellow-600">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-2xl font-bold text-gray-900">
                  ${(totalCost / totalRequests * 1000).toFixed(2)}
                </p>
                <p className="text-sm text-gray-600">Cost per 1K Req</p>
              </div>
            </div>
          </div>
        </div>

        {/* Provider Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Provider Stats */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Provider Breakdown</h3>
            <div className="space-y-4">
              {providerStats.map((stats) => (
                <div key={stats.provider} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center">
                    <div className="w-4 h-4 rounded-full mr-3" 
                         style={{ backgroundColor: stats.provider === 'Anthropic' ? '#ea580c' : '#10b981' }}></div>
                    <div>
                      <h4 className="font-medium text-gray-900">{stats.provider}</h4>
                      <p className="text-sm text-gray-500">
                        {stats.models.join(', ')}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-gray-900">${stats.totalCost.toFixed(2)}</p>
                    <p className="text-sm text-gray-500">
                      {(stats.totalTokens / 1000).toFixed(1)}K tokens
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Usage Chart Placeholder */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Usage Trends</h3>
            <div className="h-64 bg-gray-50 rounded-lg flex items-center justify-center">
              <div className="text-center">
                <svg className="w-12 h-12 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                <p className="text-gray-500">Chart visualization</p>
                <p className="text-sm text-gray-400">Coming soon</p>
              </div>
            </div>
          </div>
        </div>

        {/* Cost Optimization */}
        <div className="card mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Cost Optimization Insights</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center mb-2">
                <svg className="w-5 h-5 text-blue-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <h4 className="font-medium text-blue-900">Model Selection</h4>
              </div>
              <p className="text-sm text-blue-800">
                Consider using Claude Haiku for simple tasks - it's 3x cheaper than Sonnet
              </p>
            </div>

            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center mb-2">
                <svg className="w-5 h-5 text-green-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <h4 className="font-medium text-green-900">Efficiency</h4>
              </div>
              <p className="text-sm text-green-800">
                Your token usage is efficient - average cost per request is below industry benchmarks
              </p>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-center mb-2">
                <svg className="w-5 h-5 text-yellow-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <h4 className="font-medium text-yellow-900">Budget Alert</h4>
              </div>
              <p className="text-sm text-yellow-800">
                Set monthly budget limits to avoid unexpected costs - current trend suggests $75/month
              </p>
            </div>
          </div>
        </div>

        {/* Detailed Usage Table */}
        <div className="card mb-8">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Detailed Usage</h3>
            <div className="flex items-center space-x-3">
              <select
                value={selectedProvider}
                onChange={(e) => setSelectedProvider(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="all">All Providers</option>
                {providerStats.map(stats => (
                  <option key={stats.provider} value={stats.provider}>
                    {stats.provider}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Provider & Model
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Input Tokens
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Output Tokens
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Requests
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Cost
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredUsage.map((item, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <span className={`status-badge ${getProviderColor(item.provider)} mb-1`}>
                          {item.provider}
                        </span>
                        <div className="text-sm text-gray-900">{item.model}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {item.inputTokens.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {item.outputTokens.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {item.requests}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      ${item.cost.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(item.date).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Budget Management */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Budget Management</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium text-gray-900 mb-3">Monthly Budget</h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Current spend</span>
                  <span className="text-sm font-medium">${totalCost.toFixed(2)}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-primary-600 h-2 rounded-full" 
                    style={{ width: `${Math.min((totalCost / 100) * 100, 100)}%` }}
                  ></div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Budget limit</span>
                  <span className="text-sm font-medium">$100.00</span>
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-medium text-gray-900 mb-3">Alerts & Notifications</h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-sm text-gray-700">50% budget alert</label>
                  <input type="checkbox" className="h-4 w-4 text-primary-600 rounded" />
                </div>
                <div className="flex items-center justify-between">
                  <label className="text-sm text-gray-700">75% budget alert</label>
                  <input type="checkbox" className="h-4 w-4 text-primary-600 rounded" defaultChecked />
                </div>
                <div className="flex items-center justify-between">
                  <label className="text-sm text-gray-700">Daily spend limit</label>
                  <input type="checkbox" className="h-4 w-4 text-primary-600 rounded" />
                </div>
              </div>
            </div>
          </div>
          
          <div className="mt-6 pt-4 border-t">
            <button className="btn-primary">Update Budget Settings</button>
          </div>
        </div>
      </div>
    </div>
  )
}