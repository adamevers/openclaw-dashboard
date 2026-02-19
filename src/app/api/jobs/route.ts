import { NextResponse } from 'next/server'
import { openclawClient } from '@/lib/openclaw-client'
import { exec } from 'child_process'
import { promisify } from 'util'

const execAsync = promisify(exec)

export async function GET() {
  try {
    const jobData = await openclawClient.getJobs()
    const transformedJobs = openclawClient.formatJobsForDashboard(jobData.jobs)
    
    const runningJobs = transformedJobs.filter(job => job.status === 'scheduled').length
    
    return NextResponse.json({
      success: true,
      jobs: transformedJobs,
      total: transformedJobs.length,
      running: runningJobs
    })
  } catch (error) {
    console.error('Jobs API error:', error)
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch jobs',
        jobs: [],
        total: 0,
        running: 0
      },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { action, jobId, jobData } = body
    
    switch (action) {
      case 'create':
        try {
          // Create new job via OpenClaw CLI
          const jobJson = JSON.stringify(jobData).replace(/"/g, '\\"')
          const { stdout } = await execAsync(`openclaw cron add --json '${jobJson}'`)
          const result = JSON.parse(stdout)
          
          return NextResponse.json({ success: true, job: result })
        } catch (error: any) {
          console.error('Failed to create job:', error)
          return NextResponse.json(
            { success: false, error: `Failed to create job: ${error.message}` },
            { status: 400 }
          )
        }
        
      case 'toggle':
        try {
          // Toggle job enabled state
          const command = jobData.enabled 
            ? `openclaw cron disable ${jobId}` 
            : `openclaw cron enable ${jobId}`
          
          await execAsync(command)
          
          // Fetch updated job data
          const updatedJobData = await openclawClient.getJobs()
          const updatedJob = updatedJobData.jobs.find(job => job.id === jobId)
          
          if (!updatedJob) {
            throw new Error('Job not found after update')
          }
          
          const formattedJob = openclawClient.formatJobsForDashboard([updatedJob])[0]
          
          return NextResponse.json({ success: true, job: formattedJob })
        } catch (error: any) {
          console.error('Failed to toggle job:', error)
          return NextResponse.json(
            { success: false, error: `Failed to toggle job: ${error.message}` },
            { status: 400 }
          )
        }
        
      case 'delete':
        try {
          await execAsync(`openclaw cron rm ${jobId}`)
          return NextResponse.json({ success: true, message: 'Job deleted successfully' })
        } catch (error: any) {
          console.error('Failed to delete job:', error)
          return NextResponse.json(
            { success: false, error: `Failed to delete job: ${error.message}` },
            { status: 400 }
          )
        }
        
      case 'run':
        try {
          // Run job immediately for testing
          await execAsync(`openclaw cron run ${jobId}`)
          return NextResponse.json({ success: true, message: 'Job executed successfully' })
        } catch (error: any) {
          console.error('Failed to run job:', error)
          return NextResponse.json(
            { success: false, error: `Failed to run job: ${error.message}` },
            { status: 400 }
          )
        }
        
      default:
        return NextResponse.json(
          { success: false, error: 'Invalid action' },
          { status: 400 }
        )
    }
  } catch (error: any) {
    console.error('Jobs POST API error:', error)
    
    return NextResponse.json(
      { success: false, error: 'Failed to process request' },
      { status: 500 }
    )
  }
}