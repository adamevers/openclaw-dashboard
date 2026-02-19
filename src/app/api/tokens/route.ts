import { NextResponse } from 'next/server'

// OpenClaw Gateway configuration - loaded from environment variables
const OPENCLAW_GATEWAY_URL = process.env.OPENCLAW_GATEWAY_URL || 'ws://127.0.0.1:18789'
const OPENCLAW_TOKEN = process.env.OPENCLAW_AUTH_TOKEN || ''

interface TokenUsageRecord {
  timestamp: string
  provider: string
  model: string
  inputTokens: number
  outputTokens: number
  cost: number
  sessionId: string
  requestId: string
}

interface UsageSummary {
  provider: string
  model: string
  inputTokens: number
  outputTokens: number
  totalTokens: number
  cost: number
  requests: number
  date: string
}

async function fetchOpenClawTokenUsage(timeRange: string): Promise<TokenUsageRecord[]> {
  try {
    // For now, we'll use HTTP requests to the OpenClaw Gateway
    // In a production setup, you'd use the actual token usage API
    const response = await fetch(`http://127.0.0.1:18789/api/tokens/usage?range=${timeRange}`, {
      headers: {
        'Authorization': `Bearer ${OPENCLAW_TOKEN}`,
        'Content-Type': 'application/json'
      }
    })
    
    if (!response.ok) {
      throw new Error(`Failed to fetch token usage: ${response.statusText}`)
    }
    
    const data = await response.json()
    return data.usage || []
  } catch (error) {
    console.error('Error fetching OpenClaw token usage:', error)
    
    // Return mock data for development
    const now = Date.now()
    return [
      {
        timestamp: new Date(now - 86400000).toISOString(),
        provider: 'anthropic',
        model: 'claude-3.5-sonnet',
        inputTokens: 45200,
        outputTokens: 12800,
        cost: 0.87,
        sessionId: 'main',
        requestId: '1'
      },
      {
        timestamp: new Date(now - 86400000).toISOString(),
        provider: 'openai',
        model: 'gpt-4',
        inputTokens: 32100,
        outputTokens: 8900,
        cost: 1.23,
        sessionId: 'main',
        requestId: '2'
      },
      {
        timestamp: new Date(now - 172800000).toISOString(),
        provider: 'anthropic',
        model: 'claude-3-haiku',
        inputTokens: 125000,
        outputTokens: 32000,
        cost: 0.47,
        sessionId: 'isolated',
        requestId: '3'
      },
      {
        timestamp: new Date(now - 172800000).toISOString(),
        provider: 'openai',
        model: 'gpt-3.5-turbo',
        inputTokens: 89000,
        outputTokens: 21000,
        cost: 0.33,
        sessionId: 'main',
        requestId: '4'
      },
      {
        timestamp: new Date(now - 259200000).toISOString(),
        provider: 'anthropic',
        model: 'claude-3.5-sonnet',
        inputTokens: 67800,
        outputTokens: 19200,
        cost: 1.12,
        sessionId: 'main',
        requestId: '5'
      }
    ]
  }
}

function aggregateUsageByDay(records: TokenUsageRecord[]): UsageSummary[] {
  const dailySummary = new Map<string, Map<string, UsageSummary>>()

  records.forEach(record => {
    const date = new Date(record.timestamp).toISOString().split('T')[0]
    const key = `${record.provider}-${record.model}`

    if (!dailySummary.has(date)) {
      dailySummary.set(date, new Map())
    }

    const daySummary = dailySummary.get(date)!
    
    if (!daySummary.has(key)) {
      daySummary.set(key, {
        provider: record.provider,
        model: record.model,
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
        cost: 0,
        requests: 0,
        date
      })
    }

    const summary = daySummary.get(key)!
    summary.inputTokens += record.inputTokens
    summary.outputTokens += record.outputTokens
    summary.totalTokens += record.inputTokens + record.outputTokens
    summary.cost += record.cost
    summary.requests += 1
  })

  const result: UsageSummary[] = []
  dailySummary.forEach(daySummary => {
    daySummary.forEach(summary => {
      result.push(summary)
    })
  })

  return result.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
}

function getProviderStats(summaries: UsageSummary[]) {
  const providerMap = new Map<string, {
    provider: string
    totalCost: number
    totalTokens: number
    requests: number
    models: Set<string>
  }>()

  summaries.forEach(summary => {
    if (!providerMap.has(summary.provider)) {
      providerMap.set(summary.provider, {
        provider: summary.provider,
        totalCost: 0,
        totalTokens: 0,
        requests: 0,
        models: new Set()
      })
    }

    const stats = providerMap.get(summary.provider)!
    stats.totalCost += summary.cost
    stats.totalTokens += summary.totalTokens
    stats.requests += summary.requests
    stats.models.add(summary.model)
  })

  return Array.from(providerMap.values()).map(stats => ({
    ...stats,
    models: Array.from(stats.models)
  }))
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const timeRange = searchParams.get('range') || '7d'
    const provider = searchParams.get('provider')

    const records = await fetchOpenClawTokenUsage(timeRange)
    const summaries = aggregateUsageByDay(records)
    const providerStats = getProviderStats(summaries)

    // Filter by provider if specified
    const filteredSummaries = provider 
      ? summaries.filter(s => s.provider.toLowerCase() === provider.toLowerCase())
      : summaries

    // Calculate totals
    const totalCost = summaries.reduce((sum, s) => sum + s.cost, 0)
    const totalTokens = summaries.reduce((sum, s) => sum + s.totalTokens, 0)
    const totalRequests = summaries.reduce((sum, s) => sum + s.requests, 0)

    return NextResponse.json({
      success: true,
      usage: filteredSummaries,
      providerStats,
      totals: {
        cost: totalCost,
        tokens: totalTokens,
        requests: totalRequests,
        costPerThousandRequests: totalRequests > 0 ? (totalCost / totalRequests * 1000) : 0
      },
      timeRange
    })
  } catch (error) {
    console.error('Token usage API error:', error)
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch token usage',
        usage: [],
        providerStats: [],
        totals: { cost: 0, tokens: 0, requests: 0, costPerThousandRequests: 0 }
      },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { action, budgetData } = body
    
    switch (action) {
      case 'updateBudget':
        // Update budget settings via OpenClaw API
        const response = await fetch(`http://127.0.0.1:18789/api/tokens/budget`, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${OPENCLAW_TOKEN}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(budgetData)
        })
        
        if (!response.ok) {
          throw new Error(`Failed to update budget: ${response.statusText}`)
        }
        
        const result = await response.json()
        return NextResponse.json({ success: true, budget: result })
        
      case 'exportData':
        // Export token usage data
        const exportResponse = await fetch(`http://127.0.0.1:18789/api/tokens/export`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${OPENCLAW_TOKEN}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            format: body.format || 'csv',
            timeRange: body.timeRange || '30d'
          })
        })
        
        if (!exportResponse.ok) {
          throw new Error(`Failed to export data: ${exportResponse.statusText}`)
        }
        
        const exportResult = await exportResponse.json()
        return NextResponse.json({ success: true, exportUrl: exportResult.downloadUrl })
        
      default:
        return NextResponse.json(
          { success: false, error: 'Invalid action' },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error('Token usage POST API error:', error)
    
    return NextResponse.json(
      { success: false, error: 'Failed to process request' },
      { status: 500 }
    )
  }
}