// Dashboard Types
// Shared TypeScript types for the OpenClaw Dashboard

export interface Job {
  id: string
  name: string
  type: 'cron' | 'subagent' | 'oneoff'
  status: 'running' | 'scheduled' | 'completed' | 'failed' | 'disabled'
  schedule?: string
  nextRun?: Date | null
  lastRun?: Date | null
  enabled: boolean
  sessionTarget?: string
  description?: string
  createdAt?: Date
  updatedAt?: Date
}

export interface TokenUsage {
  provider: string
  model: string
  inputTokens: number
  outputTokens: number
  totalTokens: number
  cost: number
  requests: number
  date: string
}

export interface ProviderStats {
  provider: string
  totalCost: number
  totalTokens: number
  requests: number
  models: string[]
}

export interface Secret {
  id: string
  name: string
  description?: string
  masked: string
  type: 'api_key' | 'token' | 'password' | 'certificate'
  provider?: string
  lastUsed?: Date
  createdAt: Date
}

export interface EnvVar {
  id: string
  key: string
  value: string
  description?: string
  isSecret: boolean
  updatedAt: Date
}

export interface SystemConfig {
  gateway: {
    host: string
    port: number
    token: string
    wsUrl: string
  }
  logging: {
    level: string
    retentionDays: number
  }
  security: {
    corsOrigins: string[]
    rateLimit: number
    sessionTimeout: number
  }
}

export interface DashboardStats {
  totalJobs: number
  runningJobs: number
  todayTokens: number
  monthlySpend: number
  gatewayStatus: 'online' | 'offline' | 'degraded'
  activeSessions: number
}

export interface BudgetSettings {
  monthlyLimit: number
  alertThresholds: {
    fifty: boolean
    seventyFive: boolean
    ninety: boolean
  }
  dailyLimit?: number
  notifications: {
    email: boolean
    dashboard: boolean
    webhook?: string
  }
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean
  error?: string
  data?: T
}

export interface JobsApiResponse extends ApiResponse {
  jobs: Job[]
  total: number
  running: number
}

export interface TokensApiResponse extends ApiResponse {
  usage: TokenUsage[]
  providerStats: ProviderStats[]
  totals: {
    cost: number
    tokens: number
    requests: number
    costPerThousandRequests: number
  }
  timeRange: string
}

export interface ConfigApiResponse extends ApiResponse {
  secrets?: Secret[]
  envVars?: EnvVar[]
  systemConfig?: SystemConfig
}

// Form types for modals/components
export interface CreateJobForm {
  name: string
  description?: string
  type: 'cron'
  schedule: string
  sessionTarget: string
  enabled: boolean
}

export interface CreateSecretForm {
  name: string
  value: string
  description?: string
  type: 'api_key' | 'token' | 'password' | 'certificate'
  provider?: string
}

export interface CreateEnvVarForm {
  key: string
  value: string
  description?: string
  isSecret: boolean
}

// UI State types
export interface ModalState {
  isOpen: boolean
  type?: 'create' | 'edit' | 'delete' | 'view'
  data?: any
}

export interface TabState {
  active: string
  available: string[]
}

// Utility types
export type TimeRange = '1d' | '7d' | '30d' | '90d'
export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR'
export type SecretType = 'api_key' | 'token' | 'password' | 'certificate'
export type JobType = 'cron' | 'subagent' | 'oneoff'
export type JobStatus = 'running' | 'scheduled' | 'completed' | 'failed' | 'disabled'