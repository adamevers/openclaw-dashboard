import { NextResponse } from 'next/server'
import { exec } from 'child_process'
import { promisify } from 'util'
import * as os from 'os'
import * as fs from 'fs'

const execAsync = promisify(exec)

async function getCpuUsage(): Promise<number> {
  try {
    const { stdout } = await execAsync("top -bn1 | grep 'Cpu(s)' | awk '{print $2}'")
    return parseFloat(stdout.trim()) || 0
  } catch {
    // Fallback: calculate from /proc/stat
    try {
      const { stdout } = await execAsync(
        "awk '/^cpu / {u=$2+$4; t=$2+$4+$5; printf \"%.1f\", u*100/t}' /proc/stat"
      )
      return parseFloat(stdout.trim()) || 0
    } catch {
      return 0
    }
  }
}

async function getTemperature(): Promise<number | null> {
  try {
    const temp = fs.readFileSync('/sys/class/thermal/thermal_zone0/temp', 'utf8')
    return parseFloat(temp.trim()) / 1000
  } catch {
    return null
  }
}

async function getNetworkStats(): Promise<{ rx: number; tx: number; interface: string } | null> {
  try {
    const { stdout } = await execAsync(
      "cat /proc/net/dev | grep -E 'eth0|wlan0|end0' | head -1"
    )
    const parts = stdout.trim().split(/\s+/)
    if (parts.length < 10) return null
    const iface = parts[0].replace(':', '')
    return {
      interface: iface,
      rx: parseInt(parts[1]) || 0,
      tx: parseInt(parts[9]) || 0,
    }
  } catch {
    return null
  }
}

async function getGatewayStatus(): Promise<{ running: boolean; pid: number | null; port: number }> {
  try {
    const { stdout } = await execAsync('openclaw gateway status 2>&1')
    const running = stdout.includes('state active') || stdout.includes('RPC probe: ok')
    const pidMatch = stdout.match(/pid (\d+)/)
    const portMatch = stdout.match(/port=(\d+)/)
    return {
      running,
      pid: pidMatch ? parseInt(pidMatch[1]) : null,
      port: portMatch ? parseInt(portMatch[1]) : 18789,
    }
  } catch {
    return { running: false, pid: null, port: 18789 }
  }
}

export async function GET() {
  try {
    const [cpuUsage, temperature, network, gateway] = await Promise.all([
      getCpuUsage(),
      getTemperature(),
      getNetworkStats(),
      getGatewayStatus(),
    ])

    const totalMem = os.totalmem()
    const freeMem = os.freemem()
    const usedMem = totalMem - freeMem

    // Disk usage
    let disk = { total: 0, used: 0, available: 0, percent: 0 }
    try {
      const { stdout } = await execAsync("df -B1 / | tail -1")
      const parts = stdout.trim().split(/\s+/)
      disk = {
        total: parseInt(parts[1]) || 0,
        used: parseInt(parts[2]) || 0,
        available: parseInt(parts[3]) || 0,
        percent: parseInt(parts[4]) || 0,
      }
    } catch {}

    const loadAvg = os.loadavg()
    const uptimeSeconds = os.uptime()

    return NextResponse.json({
      success: true,
      timestamp: Date.now(),
      cpu: {
        usage: Math.round(cpuUsage * 10) / 10,
        cores: os.cpus().length,
        model: os.cpus()[0]?.model || 'Unknown',
      },
      memory: {
        total: totalMem,
        used: usedMem,
        free: freeMem,
        percent: Math.round((usedMem / totalMem) * 1000) / 10,
      },
      disk: {
        total: disk.total,
        used: disk.used,
        available: disk.available,
        percent: disk.percent,
      },
      load: {
        avg1: Math.round(loadAvg[0] * 100) / 100,
        avg5: Math.round(loadAvg[1] * 100) / 100,
        avg15: Math.round(loadAvg[2] * 100) / 100,
      },
      uptime: uptimeSeconds,
      temperature,
      network,
      gateway,
      hostname: os.hostname(),
      platform: `${os.type()} ${os.release()}`,
      arch: os.arch(),
    })
  } catch (error) {
    console.error('System stats error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch system stats' }, { status: 500 })
  }
}
