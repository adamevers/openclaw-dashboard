#!/usr/bin/env node

/**
 * Initialize the OpenClaw Dashboard database with historical data
 * This script should be run once to set up the database with some sample data
 */

const Database = require('better-sqlite3')
const path = require('path')
const fs = require('fs')

const dataDir = path.join(__dirname, '..', 'data')
const dbPath = path.join(dataDir, 'openclaw.db')

// Ensure data directory exists
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true })
}

console.log('🔧 Initializing OpenClaw Dashboard database...')
console.log(`📍 Database location: ${dbPath}`)

const db = new Database(dbPath)

try {
  // Create tables
  console.log('📋 Creating database schema...')
  
  db.exec(`
    CREATE TABLE IF NOT EXISTS daily_usage (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT UNIQUE NOT NULL,
      total_tokens INTEGER NOT NULL,
      input_tokens INTEGER NOT NULL,
      output_tokens INTEGER NOT NULL,
      cost REAL NOT NULL,
      sessions INTEGER NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS session_snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_key TEXT NOT NULL,
      session_id TEXT NOT NULL,
      kind TEXT NOT NULL,
      model TEXT NOT NULL,
      total_tokens INTEGER,
      input_tokens INTEGER,
      output_tokens INTEGER,
      context_tokens INTEGER,
      updated_at INTEGER NOT NULL,
      snapshot_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS cost_rates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      model TEXT UNIQUE NOT NULL,
      input_rate REAL NOT NULL,
      output_rate REAL NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `)

  // Insert cost rates
  console.log('💰 Setting up cost rates...')
  const insertRate = db.prepare(`
    INSERT OR REPLACE INTO cost_rates (model, input_rate, output_rate)
    VALUES (?, ?, ?)
  `)
  
  insertRate.run('claude-sonnet-4-20250514', 0.003, 0.015)
  insertRate.run('claude-sonnet-3-5-20241022', 0.003, 0.015)
  insertRate.run('claude-haiku-3-5-20241022', 0.0008, 0.004)
  
  // Generate some historical data for the past week
  console.log('📊 Generating historical usage data...')
  const insertDailyUsage = db.prepare(`
    INSERT OR REPLACE INTO daily_usage 
    (date, total_tokens, input_tokens, output_tokens, cost, sessions)
    VALUES (?, ?, ?, ?, ?, ?)
  `)

  const today = new Date()
  for (let i = 6; i >= 0; i--) {
    const date = new Date(today)
    date.setDate(date.getDate() - i)
    const dateStr = date.toISOString().split('T')[0]
    
    // Generate realistic-looking data
    const baseTokens = i === 0 ? 114451 : Math.floor(Math.random() * 80000 + 40000)
    const inputTokens = Math.floor(baseTokens * 0.3)
    const outputTokens = Math.floor(baseTokens * 0.1)
    const cost = (inputTokens / 1000 * 0.003) + (outputTokens / 1000 * 0.015)
    const sessions = Math.floor(Math.random() * 3) + 1
    
    insertDailyUsage.run(dateStr, baseTokens, inputTokens, outputTokens, cost, sessions)
    console.log(`  📅 ${dateStr}: ${baseTokens.toLocaleString()} tokens, $${cost.toFixed(2)}`)
  }

  // Test the database
  console.log('🧪 Testing database queries...')
  const recentUsage = db.prepare(`
    SELECT * FROM daily_usage 
    ORDER BY date DESC 
    LIMIT 7
  `).all()
  
  console.log(`✅ Found ${recentUsage.length} days of usage data`)
  
  const totalCost = recentUsage.reduce((sum, day) => sum + day.cost, 0)
  console.log(`💸 Weekly cost estimate: $${totalCost.toFixed(2)}`)

  console.log('🎉 Database initialization complete!')
  
} catch (error) {
  console.error('❌ Database initialization failed:', error)
  process.exit(1)
} finally {
  db.close()
}