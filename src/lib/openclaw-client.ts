import { exec } from 'child_process'
import { promisify } from 'util'

const execAsync = promisify(exec)

export interface OpenClawSession {
  key: string
  kind: string
  updatedAt: number
  ageMs: number
  sessionId: string
  systemSent?: boolean
  abortedLastRun?: boolean
  inputTokens?: number
  outputTokens?: number
  totalTokens?: number
  totalTokensFresh?: boolean
  model: string
  contextTokens?: number
}

export interface OpenClawJob {
  id: string
  agentId: string
  name: string
  enabled: boolean
  notify: boolean
  createdAtMs: number
  updatedAtMs: number
  schedule: {
    kind: string
    expr?: string
    everyMs?: number
    tz?: string
  }
  sessionTarget: string
  wakeMode: string
  state: {
    nextRunAtMs: number
  }
  delivery: {
    mode: string
  }
}

export interface SessionData {
  path: string
  count: number
  activeMinutes: number | null
  sessions: OpenClawSession[]
}

export interface JobData {
  jobs: OpenClawJob[]
}

class OpenClawClient {
  async getSessions(): Promise<SessionData> {
    try {
      const { stdout } = await execAsync('openclaw sessions --json')
      return JSON.parse(stdout)
    } catch (error) {
      console.error('Error fetching OpenClaw sessions:', error)
      return {
        path: '',
        count: 0,
        activeMinutes: null,
        sessions: []
      }
    }
  }

  async getJobs(): Promise<JobData> {
    try {
      const { stdout } = await execAsync('openclaw cron list --json')
      return JSON.parse(stdout)
    } catch (error) {
      console.error('Error fetching OpenClaw jobs:', error)
      return {
        jobs: []
      }
    }
  }

  async getActiveSessions(minutes: number = 60): Promise<SessionData> {
    try {
      const { stdout } = await execAsync(`openclaw sessions --active ${minutes} --json`)
      return JSON.parse(stdout)
    } catch (error) {
      console.error('Error fetching active OpenClaw sessions:', error)
      return {
        path: '',
        count: 0,
        activeMinutes: minutes,
        sessions: []
      }
    }
  }

  calculateTotalTokens(sessions: OpenClawSession[]): {
    totalTokens: number
    inputTokens: number
    outputTokens: number
    sessionsWithTokens: number
  } {
    let totalTokens = 0
    let inputTokens = 0
    let outputTokens = 0
    let sessionsWithTokens = 0

    sessions.forEach(session => {
      if (session.totalTokens && session.totalTokens > 0) {
        totalTokens += session.totalTokens
        sessionsWithTokens++
      }
      if (session.inputTokens) {
        inputTokens += session.inputTokens
      }
      if (session.outputTokens) {
        outputTokens += session.outputTokens
      }
    })

    return {
      totalTokens,
      inputTokens,
      outputTokens,
      sessionsWithTokens
    }
  }

  calculateCostByModel(sessions: OpenClawSession[]): Array<{
    name: string
    model: string
    tokens: number
    cost: number
  }> {
    const modelStats = new Map<string, { tokens: number; inputTokens: number; outputTokens: number }>()

    sessions.forEach(session => {
      const model = session.model || 'unknown'
      const tokens = session.totalTokens || 0
      const inputTokens = session.inputTokens || 0
      const outputTokens = session.outputTokens || 0

      if (!modelStats.has(model)) {
        modelStats.set(model, { tokens: 0, inputTokens: 0, outputTokens: 0 })
      }

      const stats = modelStats.get(model)!
      stats.tokens += tokens
      stats.inputTokens += inputTokens
      stats.outputTokens += outputTokens
    })

    const providers = []
    for (const [model, stats] of modelStats.entries()) {
      let cost = 0
      
      // Calculate cost based on model
      if (model.includes('claude-sonnet-4')) {
        if (stats.inputTokens > 0 && stats.outputTokens > 0) {
          // Use precise input/output rates if available
          cost = (stats.inputTokens / 1000 * 0.003) + (stats.outputTokens / 1000 * 0.015)
        } else {
          // Fallback: assume 70% input, 30% output for realistic cost estimate
          const estimatedInput = stats.tokens * 0.7
          const estimatedOutput = stats.tokens * 0.3
          cost = (estimatedInput / 1000 * 0.003) + (estimatedOutput / 1000 * 0.015)
        }
      } else if (model.includes('claude')) {
        // Default Anthropic pricing estimate
        cost = (stats.tokens / 1000 * 0.01)
      } else {
        // Generic estimate
        cost = (stats.tokens / 1000 * 0.005)
      }

      providers.push({
        name: model.includes('claude') ? 'Anthropic' : 'Other',
        model: model,
        tokens: stats.tokens,
        cost: cost
      })
    }

    return providers
  }

  formatJobsForDashboard(jobs: OpenClawJob[]) {
    return jobs.map(job => ({
      id: job.id,
      name: job.name,
      type: job.schedule.kind,
      status: job.enabled ? 'scheduled' : 'disabled',
      schedule: job.schedule.expr || `every ${job.schedule.everyMs}ms`,
      nextRun: job.state?.nextRunAtMs ? new Date(job.state.nextRunAtMs) : null,
      enabled: job.enabled,
      sessionTarget: job.sessionTarget,
      agentId: job.agentId
    }))
  }
}

export const openclawClient = new OpenClawClient()