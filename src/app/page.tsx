'use client'

import { useState, useEffect } from 'react'
import Navigation from '@/components/Navigation'
import StatsGrid from '@/components/StatsGrid'
import JobsList from '@/components/JobsList'
import TokenUsage from '@/components/TokenUsage'

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalJobs: 0,
    runningJobs: 0,
    todayTokens: 0,
    monthlySpend: 0,
    activeSessions: 0,
    gatewayStatus: 'offline'
  })

  const [tokenUsage, setTokenUsage] = useState({
    todayTokens: 0,
    todaySpend: 0,
    monthlySpend: 0,
    providers: [] as Array<{ name: string; model: string; tokens: number; cost: number }>,
    dailyUsage: [] as Array<{ day: string; tokens: number; cost: number }>
  })

  const [jobs, setJobs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Load initial data
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/stats')
      const data = await res.json()
      
      if (data.success) {
        setStats({
          totalJobs: data.stats.totalJobs,
          runningJobs: data.stats.runningJobs,
          todayTokens: data.stats.todayTokens,
          monthlySpend: data.stats.monthlySpend,
          activeSessions: data.stats.activeSessions || 0,
          gatewayStatus: data.stats.gatewayStatus || 'offline'
        })
        
        if (data.tokenUsage) {
          setTokenUsage(data.tokenUsage)
        }
        
        if (data.jobs && Array.isArray(data.jobs)) {
          setJobs(data.jobs)
        }
      }
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-2">Monitor your AI automation system</p>
        </div>

        {/* Stats Grid */}
        <StatsGrid stats={stats} />

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Jobs Overview */}
          <JobsList jobs={jobs} onRefresh={fetchDashboardData} />
          
          {/* Token Usage */}
          <TokenUsage 
            todayTokens={tokenUsage.todayTokens}
            todaySpend={tokenUsage.todaySpend}
            monthlySpend={tokenUsage.monthlySpend}
            providers={tokenUsage.providers}
            dailyUsage={tokenUsage.dailyUsage}
          />
        </div>

        {/* Quick Actions */}
        <div className="card animate-fade-in">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="flex flex-wrap gap-3">
            <button className="btn-primary">
              Create New Job
            </button>
            <button className="btn-secondary">
              View All Jobs
            </button>
            <button className="btn-secondary">
              Manage Secrets
            </button>
            <button className="btn-secondary">
              System Logs
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}