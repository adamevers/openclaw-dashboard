import { NextResponse } from 'next/server'
import { openclawClient } from '@/lib/openclaw-client'
import { dbManager } from '@/lib/database'

interface TokenUsageData {
  todayTokens: number
  todaySpend: number
  monthlySpend: number
  providers: Array<{
    name: string
    model: string
    tokens: number
    cost: number
  }>
}

async function fetchAndStoreTokenUsage(): Promise<TokenUsageData> {
  try {
    // Fetch real session data from OpenClaw
    const sessionData = await openclawClient.getSessions()
    const tokenStats = openclawClient.calculateTotalTokens(sessionData.sessions)
    const providerStats = openclawClient.calculateCostByModel(sessionData.sessions)
    
    // Calculate total cost
    const totalCost = providerStats.reduce((sum, provider) => sum + provider.cost, 0)
    
    // Store daily usage snapshot
    const today = new Date().toISOString().split('T')[0]
    try {
      dbManager.saveDailyUsage({
        date: today,
        total_tokens: tokenStats.totalTokens,
        input_tokens: tokenStats.inputTokens,
        output_tokens: tokenStats.outputTokens,
        cost: totalCost,
        sessions: sessionData.count
      })
    } catch (dbError) {
      console.warn('Database save failed, continuing with live data:', dbError)
    }

    // Store session snapshots for detailed tracking
    sessionData.sessions.forEach(session => {
      try {
        dbManager.saveSessionSnapshot({
          session_key: session.key,
          session_id: session.sessionId,
          kind: session.kind,
          model: session.model,
          total_tokens: session.totalTokens || null,
          input_tokens: session.inputTokens || null,
          output_tokens: session.outputTokens || null,
          context_tokens: session.contextTokens || null,
          updated_at: session.updatedAt
        })
      } catch (error) {
        // Continue if individual session save fails
      }
    })

    // Get historical data for monthly estimate
    const historicalUsage = dbManager.getDailyUsage(30)
    const monthlySpend = historicalUsage.reduce((sum, day) => sum + day.cost, 0)

    return {
      todayTokens: tokenStats.totalTokens,
      todaySpend: totalCost,
      monthlySpend: monthlySpend || totalCost, // Use today's cost as monthly if no history
      providers: providerStats
    }
  } catch (error) {
    console.error('Error fetching token usage:', error)
    
    // Return minimal data if everything fails
    return {
      todayTokens: 0,
      todaySpend: 0,
      monthlySpend: 0,
      providers: []
    }
  }
}

async function fetchSystemStats() {
  try {
    const [sessionData, jobData] = await Promise.all([
      openclawClient.getActiveSessions(60), // Last hour
      openclawClient.getJobs()
    ])
    
    return {
      gatewayStatus: 'online',
      activeSessions: sessionData.count,
      uptime: Date.now() - Math.min(...sessionData.sessions.map(s => s.updatedAt - s.ageMs)),
      totalJobs: jobData.jobs.length,
      runningJobs: jobData.jobs.filter(job => job.enabled).length
    }
  } catch (error) {
    console.error('Error fetching system stats:', error)
    
    return {
      gatewayStatus: 'offline',
      activeSessions: 0,
      uptime: 0,
      totalJobs: 0,
      runningJobs: 0
    }
  }
}

function generateDailyUsageChart() {
  try {
    const historicalData = dbManager.getDailyUsage(7)
    
    if (historicalData.length === 0) {
      // No historical data - return empty array (no mock data)
      return []
    }

    // Convert database data to chart format
    return historicalData.slice(-7).map((data, index) => {
      const date = new Date(data.date)
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
      return {
        day: dayNames[date.getDay()],
        tokens: data.total_tokens,
        cost: Math.round(data.cost * 100) / 100
      }
    }).reverse()
  } catch (error) {
    console.error('Error generating chart data:', error)
    return []
  }
}

export async function GET() {
  try {
    const [tokenUsage, systemStats] = await Promise.all([
      fetchAndStoreTokenUsage(),
      fetchSystemStats()
    ])
    
    const dailyChart = generateDailyUsageChart()
    
    return NextResponse.json({
      success: true,
      stats: {
        totalJobs: systemStats.totalJobs,
        runningJobs: systemStats.runningJobs,
        todayTokens: tokenUsage.todayTokens,
        monthlySpend: tokenUsage.monthlySpend,
        gatewayStatus: systemStats.gatewayStatus,
        activeSessions: systemStats.activeSessions
      },
      tokenUsage: {
        todayTokens: tokenUsage.todayTokens,
        todaySpend: tokenUsage.todaySpend,
        monthlySpend: tokenUsage.monthlySpend,
        providers: tokenUsage.providers,
        dailyUsage: dailyChart
      }
    })
  } catch (error) {
    console.error('Stats API error:', error)
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch stats',
        stats: {
          totalJobs: 0,
          runningJobs: 0,
          todayTokens: 0,
          monthlySpend: 0,
          gatewayStatus: 'offline',
          activeSessions: 0
        },
        tokenUsage: {
          todayTokens: 0,
          todaySpend: 0,
          monthlySpend: 0,
          providers: [],
          dailyUsage: []
        }
      },
      { status: 500 }
    )
  }
}