#!/usr/bin/env node

/**
 * Initialize the OpenClaw Dashboard database WITHOUT fake historical data
 * Only creates schema and cost rates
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

console.log('🔧 Initializing clean OpenClaw Dashboard database...')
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

  // Insert cost rates only
  console.log('💰 Setting up cost rates...')
  const insertRate = db.prepare(`
    INSERT OR REPLACE INTO cost_rates (model, input_rate, output_rate)
    VALUES (?, ?, ?)
  `)
  
  insertRate.run('claude-sonnet-4-20250514', 0.003, 0.015)
  insertRate.run('claude-sonnet-3-5-20241022', 0.003, 0.015)
  insertRate.run('claude-haiku-3-5-20241022', 0.0008, 0.004)
  
  console.log('🎉 Clean database initialization complete!')
  console.log('📊 No historical data - will track real usage from now on')
  
} catch (error) {
  console.error('❌ Database initialization failed:', error)
  process.exit(1)
} finally {
  db.close()
}