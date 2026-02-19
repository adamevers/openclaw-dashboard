import { NextResponse } from 'next/server'
import { openclawClient } from '@/lib/openclaw-client'
import { dbManager } from '@/lib/database'

export async function GET() {
  const healthCheck = {
    timestamp: new Date().toISOString(),
    database: false,
    openclaw: false,
    sessions: 0,
    jobs: 0,
    errors: [] as string[]
  }

  // Test database connection
  try {
    const recentUsage = dbManager.getDailyUsage(1)
    healthCheck.database = true
  } catch (error: any) {
    healthCheck.errors.push(`Database error: ${error.message}`)
  }

  // Test OpenClaw connection
  try {
    const [sessions, jobs] = await Promise.all([
      openclawClient.getSessions(),
      openclawClient.getJobs()
    ])
    
    healthCheck.openclaw = true
    healthCheck.sessions = sessions.count
    healthCheck.jobs = jobs.jobs.length
  } catch (error: any) {
    healthCheck.errors.push(`OpenClaw error: ${error.message}`)
  }

  const isHealthy = healthCheck.database && healthCheck.openclaw && healthCheck.errors.length === 0
  
  return NextResponse.json(
    {
      status: isHealthy ? 'healthy' : 'degraded',
      ...healthCheck
    },
    { status: isHealthy ? 200 : 503 }
  )
}