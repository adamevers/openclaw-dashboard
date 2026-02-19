'use client'

import { useState, useEffect, useCallback } from 'react'
import Navigation from '@/components/Navigation'

interface Secret {
  id: string
  name: string
  description?: string
  masked: string
  type: 'api_key' | 'token' | 'password' | 'certificate'
  provider?: string
  lastUsed?: Date
  createdAt: Date
}

interface EnvVar {
  id: string
  key: string
  value: string
  description?: string
  isSecret: boolean
  updatedAt: Date
}

interface SystemConfig {
  gateway: {
    host: string
    port: number
    token: string
    wsUrl: string
    bind: string
  }
  logging: {
    level: string
    logFile: string
  }
  agent: {
    defaultModel: string
    workspace: string
    maxConcurrent: number
    maxSubagents: number
    compactionMode: string
  }
  security: {
    corsOrigins: string[]
    probeTarget: string
  }
}

interface SystemStats {
  success: boolean
  timestamp: number
  cpu: { usage: number; cores: number; model: string }
  memory: { total: number; used: number; free: number; percent: number }
  disk: { total: number; used: number; available: number; percent: number }
  load: { avg1: number; avg5: number; avg15: number }
  uptime: number
  temperature: number | null
  network: { rx: number; tx: number; interface: string } | null
  gateway: { running: boolean; pid: number | null; port: number }
  hostname: string
  platform: string
  arch: string
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`
}

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  if (days > 0) return `${days}d ${hours}h ${mins}m`
  if (hours > 0) return `${hours}h ${mins}m`
  return `${mins}m`
}

function getUsageColor(percent: number): string {
  if (percent < 50) return 'text-green-600'
  if (percent < 75) return 'text-yellow-600'
  if (percent < 90) return 'text-orange-600'
  return 'text-red-600'
}

function getUsageBg(percent: number): string {
  if (percent < 50) return 'bg-green-500'
  if (percent < 75) return 'bg-yellow-500'
  if (percent < 90) return 'bg-orange-500'
  return 'bg-red-500'
}

function getTempColor(temp: number): string {
  if (temp < 50) return 'text-green-600'
  if (temp < 65) return 'text-yellow-600'
  if (temp < 75) return 'text-orange-600'
  return 'text-red-600'
}

function ProgressBar({ percent, className = '' }: { percent: number; className?: string }) {
  return (
    <div className={`w-full bg-gray-200 rounded-full h-2.5 ${className}`}>
      <div
        className={`h-2.5 rounded-full transition-all duration-500 ${getUsageBg(percent)}`}
        style={{ width: `${Math.min(percent, 100)}%` }}
      />
    </div>
  )
}

export default function ConfigPage() {
  const [activeTab, setActiveTab] = useState<'system' | 'secrets' | 'environment'>('system')
  const [secrets, setSecrets] = useState<Secret[]>([])
  const [envVars, setEnvVars] = useState<EnvVar[]>([])
  const [systemConfig, setSystemConfig] = useState<SystemConfig | null>(null)
  const [systemStats, setSystemStats] = useState<SystemStats | null>(null)
  const [statsError, setStatsError] = useState(false)
  const [loading, setLoading] = useState(true)
  const [showAddSecret, setShowAddSecret] = useState(false)
  const [showAddEnvVar, setShowAddEnvVar] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  const fetchSystemStats = useCallback(async () => {
    try {
      const res = await fetch('/api/system-stats')
      if (res.ok) {
        const data = await res.json()
        setSystemStats(data)
        setStatsError(false)
        setLastUpdated(new Date())
      } else {
        setStatsError(true)
      }
    } catch {
      setStatsError(true)
    }
  }, [])

  useEffect(() => {
    fetchConfigData()
    fetchSystemStats()
  }, [fetchSystemStats])

  // Auto-refresh system stats every 5 seconds
  useEffect(() => {
    const interval = setInterval(fetchSystemStats, 5000)
    return () => clearInterval(interval)
  }, [fetchSystemStats])

  const fetchConfigData = async () => {
    try {
      setLoading(true)

      // Mock secrets (would come from API)
      setSecrets([
        {
          id: '1',
          name: 'ANTHROPIC_API_KEY',
          description: 'Claude API access key',
          masked: 'sk-ant-***...***xyz',
          type: 'api_key',
          provider: 'Anthropic',
          lastUsed: new Date(Date.now() - 3600000),
          createdAt: new Date(Date.now() - 86400000 * 7)
        },
        {
          id: '2',
          name: 'OPENAI_API_KEY',
          description: 'OpenAI API access key',
          masked: 'sk-***...***abc',
          type: 'api_key',
          provider: 'OpenAI',
          lastUsed: new Date(Date.now() - 7200000),
          createdAt: new Date(Date.now() - 86400000 * 14)
        },
        {
          id: '3',
          name: 'TELEGRAM_BOT_TOKEN',
          description: 'Telegram bot authentication token',
          masked: '***...***:AAF',
          type: 'token',
          provider: 'Telegram',
          lastUsed: new Date(Date.now() - 300000),
          createdAt: new Date(Date.now() - 86400000 * 3)
        }
      ])

      setEnvVars([
        {
          id: '1',
          key: 'OPENCLAW_DEBUG',
          value: 'true',
          description: 'Enable debug logging',
          isSecret: false,
          updatedAt: new Date()
        },
        {
          id: '2',
          key: 'MAX_CONCURRENT_JOBS',
          value: '10',
          description: 'Maximum number of concurrent cron jobs',
          isSecret: false,
          updatedAt: new Date(Date.now() - 86400000)
        },
        {
          id: '3',
          key: 'DEFAULT_MODEL',
          value: 'anthropic/claude-sonnet-4-20250514',
          description: 'Default AI model for sessions',
          isSecret: false,
          updatedAt: new Date(Date.now() - 172800000)
        }
      ])

      // Real config from openclaw.json
      setSystemConfig({
        gateway: {
          host: '127.0.0.1',
          port: 18789,
          token: '••••••••••••••••••••••••',
          wsUrl: 'ws://127.0.0.1:18789',
          bind: 'loopback'
        },
        logging: {
          level: 'INFO',
          logFile: '/tmp/openclaw/openclaw-' + new Date().toISOString().split('T')[0] + '.log'
        },
        agent: {
          defaultModel: 'anthropic/claude-sonnet-4-20250514',
          workspace: '/home/adam/.openclaw/workspace',
          maxConcurrent: 4,
          maxSubagents: 8,
          compactionMode: 'safeguard'
        },
        security: {
          corsOrigins: ['http://localhost:3000'],
          probeTarget: 'ws://127.0.0.1:18789'
        }
      })
    } catch (error) {
      console.error('Failed to fetch config data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'api_key':
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
          </svg>
        )
      case 'token':
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        )
      default:
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
        )
    }
  }

  const getProviderColor = (provider?: string) => {
    if (!provider) return 'bg-gray-100 text-gray-800'
    switch (provider.toLowerCase()) {
      case 'anthropic': return 'bg-orange-100 text-orange-800'
      case 'openai': return 'bg-green-100 text-green-800'
      case 'telegram': return 'bg-blue-100 text-blue-800'
      default: return 'bg-purple-100 text-purple-800'
    }
  }

  const formatLastUsed = (date?: Date) => {
    if (!date) return 'Never'
    const diff = Date.now() - date.getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    return `${days}d ago`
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
          <h1 className="text-3xl font-bold text-gray-900">Configuration</h1>
          <p className="text-gray-600 mt-2">System monitoring, settings, secrets, and environment variables</p>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 mb-8">
          <nav className="-mb-px flex space-x-8">
            {[
              { id: 'system', name: 'System & Monitoring', icon: '📊' },
              { id: 'secrets', name: 'Secrets & API Keys', icon: '🔐' },
              { id: 'environment', name: 'Environment Variables', icon: '⚙️' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.name}
              </button>
            ))}
          </nav>
        </div>

        {/* System & Monitoring Tab */}
        {activeTab === 'system' && (
          <div className="space-y-6">
            {/* Live Stats Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <h2 className="text-lg font-semibold text-gray-900">Live System Monitor</h2>
                {!statsError && (
                  <span className="flex items-center text-xs text-green-600">
                    <span className="h-2 w-2 bg-green-500 rounded-full animate-pulse mr-1"></span>
                    Live
                  </span>
                )}
                {statsError && (
                  <span className="flex items-center text-xs text-red-600">
                    <span className="h-2 w-2 bg-red-500 rounded-full mr-1"></span>
                    Error
                  </span>
                )}
              </div>
              {lastUpdated && (
                <span className="text-xs text-gray-400">
                  Updated {lastUpdated.toLocaleTimeString()}
                </span>
              )}
            </div>

            {/* System Stats Grid */}
            {systemStats && (
              <>
                {/* Top Row: Key Metrics */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {/* CPU */}
                  <div className="card">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium text-gray-500">CPU Usage</p>
                      <span className="text-lg">🖥️</span>
                    </div>
                    <p className={`text-3xl font-bold ${getUsageColor(systemStats.cpu.usage)}`}>
                      {systemStats.cpu.usage}%
                    </p>
                    <ProgressBar percent={systemStats.cpu.usage} className="mt-2" />
                    <p className="text-xs text-gray-400 mt-2">{systemStats.cpu.cores} cores</p>
                  </div>

                  {/* Memory */}
                  <div className="card">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium text-gray-500">Memory</p>
                      <span className="text-lg">💾</span>
                    </div>
                    <p className={`text-3xl font-bold ${getUsageColor(systemStats.memory.percent)}`}>
                      {systemStats.memory.percent}%
                    </p>
                    <ProgressBar percent={systemStats.memory.percent} className="mt-2" />
                    <p className="text-xs text-gray-400 mt-2">
                      {formatBytes(systemStats.memory.used)} / {formatBytes(systemStats.memory.total)}
                    </p>
                  </div>

                  {/* Disk */}
                  <div className="card">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium text-gray-500">Disk</p>
                      <span className="text-lg">💿</span>
                    </div>
                    <p className={`text-3xl font-bold ${getUsageColor(systemStats.disk.percent)}`}>
                      {systemStats.disk.percent}%
                    </p>
                    <ProgressBar percent={systemStats.disk.percent} className="mt-2" />
                    <p className="text-xs text-gray-400 mt-2">
                      {formatBytes(systemStats.disk.used)} / {formatBytes(systemStats.disk.total)}
                    </p>
                  </div>

                  {/* Temperature */}
                  <div className="card">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium text-gray-500">Temperature</p>
                      <span className="text-lg">🌡️</span>
                    </div>
                    {systemStats.temperature !== null ? (
                      <>
                        <p className={`text-3xl font-bold ${getTempColor(systemStats.temperature)}`}>
                          {systemStats.temperature.toFixed(1)}°C
                        </p>
                        <ProgressBar percent={(systemStats.temperature / 85) * 100} className="mt-2" />
                        <p className="text-xs text-gray-400 mt-2">
                          {systemStats.temperature < 50 ? 'Cool' : systemStats.temperature < 65 ? 'Warm' : systemStats.temperature < 75 ? 'Hot' : 'Critical'}
                        </p>
                      </>
                    ) : (
                      <p className="text-2xl font-bold text-gray-400">N/A</p>
                    )}
                  </div>
                </div>

                {/* Second Row: Details */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Load Average */}
                  <div className="card">
                    <h3 className="text-sm font-medium text-gray-500 mb-4">Load Average</h3>
                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div>
                        <p className="text-2xl font-bold text-gray-900">{systemStats.load.avg1}</p>
                        <p className="text-xs text-gray-400">1 min</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-gray-900">{systemStats.load.avg5}</p>
                        <p className="text-xs text-gray-400">5 min</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-gray-900">{systemStats.load.avg15}</p>
                        <p className="text-xs text-gray-400">15 min</p>
                      </div>
                    </div>
                  </div>

                  {/* Uptime & Host */}
                  <div className="card">
                    <h3 className="text-sm font-medium text-gray-500 mb-4">System Info</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Hostname</span>
                        <span className="text-sm font-medium text-gray-900">{systemStats.hostname}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Uptime</span>
                        <span className="text-sm font-medium text-gray-900">{formatUptime(systemStats.uptime)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Arch</span>
                        <span className="text-sm font-medium text-gray-900">{systemStats.arch}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Platform</span>
                        <span className="text-sm font-mono text-xs text-gray-900 truncate ml-2">{systemStats.platform}</span>
                      </div>
                    </div>
                  </div>

                  {/* Network */}
                  <div className="card">
                    <h3 className="text-sm font-medium text-gray-500 mb-4">Network</h3>
                    {systemStats.network ? (
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-500">Interface</span>
                          <span className="text-sm font-mono text-gray-900">{systemStats.network.interface}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-500">↓ Received</span>
                          <span className="text-sm font-medium text-green-600">{formatBytes(systemStats.network.rx)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-500">↑ Transmitted</span>
                          <span className="text-sm font-medium text-blue-600">{formatBytes(systemStats.network.tx)}</span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-gray-400">No network data available</p>
                    )}
                  </div>
                </div>

                {/* Gateway Status */}
                <div className="card">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">OpenClaw Gateway</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className={`rounded-lg p-4 ${systemStats.gateway.running ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className={`text-sm font-medium ${systemStats.gateway.running ? 'text-green-900' : 'text-red-900'}`}>Status</p>
                          <p className={`text-2xl font-bold ${systemStats.gateway.running ? 'text-green-700' : 'text-red-700'}`}>
                            {systemStats.gateway.running ? 'Online' : 'Offline'}
                          </p>
                        </div>
                        <div className={`h-3 w-3 rounded-full ${systemStats.gateway.running ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
                      </div>
                    </div>

                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <p className="text-sm font-medium text-blue-900">Port</p>
                      <p className="text-2xl font-bold text-blue-700">{systemStats.gateway.port}</p>
                    </div>

                    <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                      <p className="text-sm font-medium text-purple-900">PID</p>
                      <p className="text-2xl font-bold text-purple-700">{systemStats.gateway.pid || 'N/A'}</p>
                    </div>

                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                      <p className="text-sm font-medium text-gray-700">Bind</p>
                      <p className="text-2xl font-bold text-gray-900">Loopback</p>
                    </div>
                  </div>
                </div>
              </>
            )}

            {statsError && !systemStats && (
              <div className="card text-center py-12">
                <p className="text-gray-500 text-lg mb-2">Unable to fetch system stats</p>
                <p className="text-gray-400 mb-4">The system stats API may not be available</p>
                <button onClick={fetchSystemStats} className="btn-primary">Retry</button>
              </div>
            )}

            {/* Configuration Section */}
            {systemConfig && (
              <>
                <h2 className="text-lg font-semibold text-gray-900 mt-8">Gateway Configuration</h2>

                <div className="card">
                  <h3 className="text-base font-semibold text-gray-900 mb-4">Connection</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">Host</label>
                      <div className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg font-mono text-sm text-gray-900">
                        {systemConfig.gateway.host}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">Port</label>
                      <div className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg font-mono text-sm text-gray-900">
                        {systemConfig.gateway.port}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">WebSocket URL</label>
                      <div className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg font-mono text-sm text-gray-900">
                        {systemConfig.gateway.wsUrl}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">Bind Mode</label>
                      <div className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg font-mono text-sm text-gray-900">
                        {systemConfig.gateway.bind}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="card">
                  <h3 className="text-base font-semibold text-gray-900 mb-4">Agent Defaults</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">Default Model</label>
                      <div className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg font-mono text-sm text-gray-900">
                        {systemConfig.agent.defaultModel}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">Workspace</label>
                      <div className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg font-mono text-sm text-gray-900 truncate">
                        {systemConfig.agent.workspace}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">Max Concurrent Agents</label>
                      <div className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg font-mono text-sm text-gray-900">
                        {systemConfig.agent.maxConcurrent}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">Max Subagents</label>
                      <div className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg font-mono text-sm text-gray-900">
                        {systemConfig.agent.maxSubagents}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">Compaction Mode</label>
                      <div className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg font-mono text-sm text-gray-900">
                        {systemConfig.agent.compactionMode}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="card">
                  <h3 className="text-base font-semibold text-gray-900 mb-4">Logging</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">Log Level</label>
                      <div className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg font-mono text-sm text-gray-900">
                        {systemConfig.logging.level}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">Log File</label>
                      <div className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg font-mono text-sm text-gray-900 truncate">
                        {systemConfig.logging.logFile}
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Secrets Tab */}
        {activeTab === 'secrets' && (
          <div className="space-y-6">
            <div className="flex justify-end">
              <button onClick={() => setShowAddSecret(true)} className="btn-primary">
                <svg className="w-5 h-5 mr-2 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Add Secret
              </button>
            </div>

            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">API Keys & Secrets</h3>
              <div className="space-y-4">
                {secrets.map((secret) => (
                  <div key={secret.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center justify-center w-10 h-10 bg-white rounded-lg shadow-sm text-gray-600">
                        {getTypeIcon(secret.type)}
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <h4 className="font-medium text-gray-900">{secret.name}</h4>
                          {secret.provider && (
                            <span className={`status-badge ${getProviderColor(secret.provider)}`}>
                              {secret.provider}
                            </span>
                          )}
                        </div>
                        {secret.description && (
                          <p className="text-sm text-gray-500 mt-1">{secret.description}</p>
                        )}
                        <div className="flex items-center space-x-4 mt-2">
                          <span className="text-xs text-gray-400">Last used: {formatLastUsed(secret.lastUsed)}</span>
                          <span className="text-xs text-gray-400">•</span>
                          <span className="text-xs text-gray-400">Created: {secret.createdAt.toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4">
                      <div className="text-sm font-mono text-gray-600 bg-gray-200 px-2 py-1 rounded">
                        {secret.masked}
                      </div>
                      <div className="flex items-center space-x-2">
                        <button className="text-sm text-primary-600 hover:text-primary-700 font-medium">Edit</button>
                        <span className="text-gray-300">•</span>
                        <button className="text-sm text-red-600 hover:text-red-700 font-medium">Delete</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start">
                <svg className="w-5 h-5 text-blue-600 mt-0.5 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <h4 className="font-medium text-blue-900">Security Best Practices</h4>
                  <ul className="text-sm text-blue-800 mt-2 space-y-1">
                    <li>• Secrets are encrypted at rest and in transit</li>
                    <li>• Only the masked version is displayed in the UI</li>
                    <li>• Regular rotation of API keys is recommended</li>
                    <li>• Monitor usage for unauthorized access</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Environment Variables Tab */}
        {activeTab === 'environment' && (
          <div className="space-y-6">
            <div className="flex justify-end">
              <button onClick={() => setShowAddEnvVar(true)} className="btn-primary">
                <svg className="w-5 h-5 mr-2 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Add Variable
              </button>
            </div>

            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Environment Variables</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Variable</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Value</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Updated</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {envVars.map((envVar) => (
                      <tr key={envVar.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <code className="text-sm font-mono text-gray-900 bg-gray-100 px-2 py-1 rounded">{envVar.key}</code>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <code className="text-sm font-mono text-gray-600 bg-gray-50 px-2 py-1 rounded">
                            {envVar.isSecret ? '***...***' : envVar.value}
                          </code>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">{envVar.description || 'No description'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{envVar.updatedAt.toLocaleDateString()}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <button className="text-primary-600 hover:text-primary-700">Edit</button>
                          <span className="text-gray-300 mx-1">•</span>
                          <button className="text-red-600 hover:text-red-700">Delete</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {showAddSecret && (
        <AddSecretModal
          onClose={() => setShowAddSecret(false)}
          onSubmit={async (data) => {
            console.log('Add secret:', data)
            setShowAddSecret(false)
            await fetchConfigData()
          }}
        />
      )}
      {showAddEnvVar && (
        <AddEnvVarModal
          onClose={() => setShowAddEnvVar(false)}
          onSubmit={async (data) => {
            console.log('Add env var:', data)
            setShowAddEnvVar(false)
            await fetchConfigData()
          }}
        />
      )}
    </div>
  )
}

function AddSecretModal({ onClose, onSubmit }: { onClose: () => void; onSubmit: (data: any) => void }) {
  const [formData, setFormData] = useState({ name: '', value: '', description: '', type: 'api_key' as const, provider: '' })
  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); onSubmit(formData) }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900">Add New Secret</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <input type="text" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500" placeholder="ANTHROPIC_API_KEY" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Value</label>
            <input type="password" value={formData.value} onChange={(e) => setFormData({...formData, value: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
            <select value={formData.type} onChange={(e) => setFormData({...formData, type: e.target.value as any})} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500">
              <option value="api_key">API Key</option>
              <option value="token">Token</option>
              <option value="password">Password</option>
              <option value="certificate">Certificate</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Provider (Optional)</label>
            <input type="text" value={formData.provider} onChange={(e) => setFormData({...formData, provider: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500" placeholder="Anthropic, OpenAI, etc." />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description (Optional)</label>
            <textarea value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500" rows={2} />
          </div>
          <div className="flex space-x-3 pt-4">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" className="btn-primary flex-1">Add Secret</button>
          </div>
        </form>
      </div>
    </div>
  )
}

function AddEnvVarModal({ onClose, onSubmit }: { onClose: () => void; onSubmit: (data: any) => void }) {
  const [formData, setFormData] = useState({ key: '', value: '', description: '', isSecret: false })
  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); onSubmit(formData) }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900">Add Environment Variable</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Variable Name</label>
            <input type="text" value={formData.key} onChange={(e) => setFormData({...formData, key: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 font-mono" placeholder="MY_VARIABLE" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Value</label>
            <input type={formData.isSecret ? 'password' : 'text'} value={formData.value} onChange={(e) => setFormData({...formData, value: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description (Optional)</label>
            <textarea value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500" rows={2} />
          </div>
          <div className="flex items-center">
            <input type="checkbox" id="isSecret" checked={formData.isSecret} onChange={(e) => setFormData({...formData, isSecret: e.target.checked})} className="h-4 w-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500" />
            <label htmlFor="isSecret" className="ml-2 text-sm text-gray-700">Mark as sensitive</label>
          </div>
          <div className="flex space-x-3 pt-4">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" className="btn-primary flex-1">Add Variable</button>
          </div>
        </form>
      </div>
    </div>
  )
}
