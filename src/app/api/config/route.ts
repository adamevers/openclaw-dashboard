import { NextResponse } from 'next/server'

// OpenClaw Gateway configuration - loaded from environment variables
const OPENCLAW_GATEWAY_URL = process.env.OPENCLAW_GATEWAY_URL || 'ws://127.0.0.1:18789'
const OPENCLAW_TOKEN = process.env.OPENCLAW_AUTH_TOKEN || ''

interface Secret {
  id: string
  name: string
  description?: string
  type: 'api_key' | 'token' | 'password' | 'certificate'
  provider?: string
  masked: string
  lastUsed?: string
  createdAt: string
}

interface EnvVar {
  id: string
  key: string
  value: string
  description?: string
  isSecret: boolean
  updatedAt: string
}

interface SystemConfig {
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

async function fetchSecrets(): Promise<Secret[]> {
  try {
    const response = await fetch(`http://127.0.0.1:18789/api/config/secrets`, {
      headers: {
        'Authorization': `Bearer ${OPENCLAW_TOKEN}`,
        'Content-Type': 'application/json'
      }
    })
    
    if (!response.ok) {
      throw new Error(`Failed to fetch secrets: ${response.statusText}`)
    }
    
    const data = await response.json()
    return data.secrets || []
  } catch (error) {
    console.error('Error fetching secrets:', error)
    
    // Return mock data for development
    return [
      {
        id: '1',
        name: 'ANTHROPIC_API_KEY',
        description: 'Claude API access key',
        type: 'api_key',
        provider: 'Anthropic',
        masked: 'sk-ant-***...***xyz',
        lastUsed: new Date(Date.now() - 3600000).toISOString(),
        createdAt: new Date(Date.now() - 86400000 * 7).toISOString()
      },
      {
        id: '2',
        name: 'OPENAI_API_KEY', 
        description: 'OpenAI API access key',
        type: 'api_key',
        provider: 'OpenAI',
        masked: 'sk-***...***abc',
        lastUsed: new Date(Date.now() - 7200000).toISOString(),
        createdAt: new Date(Date.now() - 86400000 * 14).toISOString()
      },
      {
        id: '3',
        name: 'TELEGRAM_BOT_TOKEN',
        description: 'Telegram bot authentication token',
        type: 'token',
        provider: 'Telegram',
        masked: '***...***:AAF',
        lastUsed: new Date(Date.now() - 300000).toISOString(),
        createdAt: new Date(Date.now() - 86400000 * 3).toISOString()
      }
    ]
  }
}

async function fetchEnvVars(): Promise<EnvVar[]> {
  try {
    const response = await fetch(`http://127.0.0.1:18789/api/config/env`, {
      headers: {
        'Authorization': `Bearer ${OPENCLAW_TOKEN}`,
        'Content-Type': 'application/json'
      }
    })
    
    if (!response.ok) {
      throw new Error(`Failed to fetch environment variables: ${response.statusText}`)
    }
    
    const data = await response.json()
    return data.envVars || []
  } catch (error) {
    console.error('Error fetching environment variables:', error)
    
    // Return mock data for development
    return [
      {
        id: '1',
        key: 'OPENCLAW_DEBUG',
        value: 'true',
        description: 'Enable debug logging',
        isSecret: false,
        updatedAt: new Date().toISOString()
      },
      {
        id: '2',
        key: 'MAX_CONCURRENT_JOBS',
        value: '10',
        description: 'Maximum number of concurrent cron jobs',
        isSecret: false,
        updatedAt: new Date(Date.now() - 86400000).toISOString()
      },
      {
        id: '3',
        key: 'DEFAULT_MODEL',
        value: 'anthropic/claude-3.5-sonnet',
        description: 'Default AI model for sessions',
        isSecret: false,
        updatedAt: new Date(Date.now() - 172800000).toISOString()
      }
    ]
  }
}

async function fetchSystemConfig(): Promise<SystemConfig> {
  try {
    const response = await fetch(`http://127.0.0.1:18789/api/config/system`, {
      headers: {
        'Authorization': `Bearer ${OPENCLAW_TOKEN}`,
        'Content-Type': 'application/json'
      }
    })
    
    if (!response.ok) {
      throw new Error(`Failed to fetch system config: ${response.statusText}`)
    }
    
    const data = await response.json()
    return data.config
  } catch (error) {
    console.error('Error fetching system config:', error)
    
    // Return mock data for development
    return {
      gateway: {
        host: '127.0.0.1',
        port: 18789,
        token: OPENCLAW_TOKEN ? '***configured***' : '***not set***',
        wsUrl: 'ws://127.0.0.1:18789'
      },
      logging: {
        level: 'INFO',
        retentionDays: 30
      },
      security: {
        corsOrigins: ['http://localhost:3000'],
        rateLimit: 100,
        sessionTimeout: 3600
      }
    }
  }
}

function maskSecret(value: string, type: string): string {
  if (type === 'api_key') {
    if (value.startsWith('sk-ant-')) {
      return `sk-ant-***...***${value.slice(-3)}`
    } else if (value.startsWith('sk-')) {
      return `sk-***...***${value.slice(-3)}`
    }
  } else if (type === 'token') {
    if (value.includes(':')) {
      const parts = value.split(':')
      return `***...***:${parts[parts.length - 1].slice(-3)}`
    }
  }
  
  return `***...***${value.slice(-3)}`
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type') // secrets, env, system, or all

    let response: any = { success: true }

    if (!type || type === 'all') {
      const [secrets, envVars, systemConfig] = await Promise.all([
        fetchSecrets(),
        fetchEnvVars(), 
        fetchSystemConfig()
      ])
      
      response = {
        success: true,
        secrets,
        envVars,
        systemConfig
      }
    } else if (type === 'secrets') {
      const secrets = await fetchSecrets()
      response.secrets = secrets
    } else if (type === 'env') {
      const envVars = await fetchEnvVars()
      response.envVars = envVars
    } else if (type === 'system') {
      const systemConfig = await fetchSystemConfig()
      response.systemConfig = systemConfig
    } else {
      return NextResponse.json(
        { success: false, error: 'Invalid type parameter' },
        { status: 400 }
      )
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Config API GET error:', error)
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch configuration data',
        secrets: [],
        envVars: [],
        systemConfig: null
      },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { action, type, data } = body
    
    switch (action) {
      case 'add':
        if (type === 'secret') {
          // Add new secret
          const response = await fetch(`http://127.0.0.1:18789/api/config/secrets`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${OPENCLAW_TOKEN}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              name: data.name,
              value: data.value,
              description: data.description,
              type: data.type,
              provider: data.provider
            })
          })
          
          if (!response.ok) {
            throw new Error(`Failed to add secret: ${response.statusText}`)
          }
          
          const result = await response.json()
          return NextResponse.json({ 
            success: true, 
            secret: {
              ...result.secret,
              masked: maskSecret(data.value, data.type)
            }
          })
          
        } else if (type === 'envVar') {
          // Add new environment variable
          const response = await fetch(`http://127.0.0.1:18789/api/config/env`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${OPENCLAW_TOKEN}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              key: data.key,
              value: data.value,
              description: data.description,
              isSecret: data.isSecret
            })
          })
          
          if (!response.ok) {
            throw new Error(`Failed to add environment variable: ${response.statusText}`)
          }
          
          const result = await response.json()
          return NextResponse.json({ success: true, envVar: result.envVar })
        }
        break
        
      case 'update':
        if (type === 'secret') {
          // Update existing secret
          const response = await fetch(`http://127.0.0.1:18789/api/config/secrets/${data.id}`, {
            method: 'PUT',
            headers: {
              'Authorization': `Bearer ${OPENCLAW_TOKEN}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
          })
          
          if (!response.ok) {
            throw new Error(`Failed to update secret: ${response.statusText}`)
          }
          
          const result = await response.json()
          return NextResponse.json({ success: true, secret: result.secret })
          
        } else if (type === 'envVar') {
          // Update existing environment variable
          const response = await fetch(`http://127.0.0.1:18789/api/config/env/${data.id}`, {
            method: 'PUT',
            headers: {
              'Authorization': `Bearer ${OPENCLAW_TOKEN}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
          })
          
          if (!response.ok) {
            throw new Error(`Failed to update environment variable: ${response.statusText}`)
          }
          
          const result = await response.json()
          return NextResponse.json({ success: true, envVar: result.envVar })
          
        } else if (type === 'system') {
          // Update system configuration
          const response = await fetch(`http://127.0.0.1:18789/api/config/system`, {
            method: 'PUT',
            headers: {
              'Authorization': `Bearer ${OPENCLAW_TOKEN}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
          })
          
          if (!response.ok) {
            throw new Error(`Failed to update system config: ${response.statusText}`)
          }
          
          const result = await response.json()
          return NextResponse.json({ success: true, systemConfig: result.config })
        }
        break
        
      case 'delete':
        if (type === 'secret') {
          // Delete secret
          const response = await fetch(`http://127.0.0.1:18789/api/config/secrets/${data.id}`, {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${OPENCLAW_TOKEN}`,
              'Content-Type': 'application/json'
            }
          })
          
          if (!response.ok) {
            throw new Error(`Failed to delete secret: ${response.statusText}`)
          }
          
          return NextResponse.json({ success: true })
          
        } else if (type === 'envVar') {
          // Delete environment variable
          const response = await fetch(`http://127.0.0.1:18789/api/config/env/${data.id}`, {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${OPENCLAW_TOKEN}`,
              'Content-Type': 'application/json'
            }
          })
          
          if (!response.ok) {
            throw new Error(`Failed to delete environment variable: ${response.statusText}`)
          }
          
          return NextResponse.json({ success: true })
        }
        break
        
      case 'regenerateToken':
        // Regenerate gateway access token
        const response = await fetch(`http://127.0.0.1:18789/api/config/regenerateToken`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${OPENCLAW_TOKEN}`,
            'Content-Type': 'application/json'
          }
        })
        
        if (!response.ok) {
          throw new Error(`Failed to regenerate token: ${response.statusText}`)
        }
        
        const result = await response.json()
        return NextResponse.json({ success: true, newToken: result.token })
        
      case 'exportConfig':
        // Export configuration
        const exportResponse = await fetch(`http://127.0.0.1:18789/api/config/export`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${OPENCLAW_TOKEN}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            includeSecrets: data.includeSecrets || false,
            format: data.format || 'json'
          })
        })
        
        if (!exportResponse.ok) {
          throw new Error(`Failed to export config: ${exportResponse.statusText}`)
        }
        
        const exportResult = await exportResponse.json()
        return NextResponse.json({ success: true, exportUrl: exportResult.downloadUrl })
        
      default:
        return NextResponse.json(
          { success: false, error: 'Invalid action' },
          { status: 400 }
        )
    }
    
    return NextResponse.json(
      { success: false, error: 'Invalid request' },
      { status: 400 }
    )
    
  } catch (error) {
    console.error('Config API POST error:', error)
    
    return NextResponse.json(
      { success: false, error: 'Failed to process configuration request' },
      { status: 500 }
    )
  }
}