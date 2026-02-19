import Database from 'better-sqlite3'
import path from 'path'

const dbPath = path.join(process.cwd(), 'data', 'openclaw.db')
const db = new Database(dbPath)

// Initialize database schema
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
    input_rate REAL NOT NULL,  -- per 1k tokens
    output_rate REAL NOT NULL, -- per 1k tokens
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );
`)

// Insert default cost rates for Claude models
db.prepare(`
  INSERT OR REPLACE INTO cost_rates (model, input_rate, output_rate)
  VALUES (?, ?, ?)
`).run('claude-sonnet-4-20250514', 0.003, 0.015) // Anthropic Claude 4 Sonnet rates

export interface DailyUsage {
  date: string
  total_tokens: number
  input_tokens: number  
  output_tokens: number
  cost: number
  sessions: number
}

export interface SessionSnapshot {
  session_key: string
  session_id: string
  kind: string
  model: string
  total_tokens: number | null
  input_tokens: number | null
  output_tokens: number | null
  context_tokens: number | null
  updated_at: number
}

class DatabaseManager {
  private insertDailyUsage = db.prepare(`
    INSERT OR REPLACE INTO daily_usage 
    (date, total_tokens, input_tokens, output_tokens, cost, sessions)
    VALUES (?, ?, ?, ?, ?, ?)
  `)

  private insertSessionSnapshot = db.prepare(`
    INSERT INTO session_snapshots 
    (session_key, session_id, kind, model, total_tokens, input_tokens, output_tokens, context_tokens, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  private getDailyUsageStmt = db.prepare(`
    SELECT * FROM daily_usage 
    WHERE date >= ? 
    ORDER BY date DESC
  `)

  private getCostRateStmt = db.prepare(`
    SELECT input_rate, output_rate FROM cost_rates 
    WHERE model = ?
  `)

  saveDailyUsage(data: DailyUsage) {
    return this.insertDailyUsage.run(
      data.date,
      data.total_tokens,
      data.input_tokens,
      data.output_tokens,
      data.cost,
      data.sessions
    )
  }

  saveSessionSnapshot(data: SessionSnapshot) {
    return this.insertSessionSnapshot.run(
      data.session_key,
      data.session_id,
      data.kind,
      data.model,
      data.total_tokens,
      data.input_tokens,
      data.output_tokens,
      data.context_tokens,
      data.updated_at
    )
  }

  getDailyUsage(days: number = 7): DailyUsage[] {
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)
    return this.getDailyUsageStmt.all(startDate.toISOString().split('T')[0]) as DailyUsage[]
  }

  getCostRate(model: string): { input_rate: number; output_rate: number } | null {
    return this.getCostRateStmt.get(model) as { input_rate: number; output_rate: number } | null
  }

  calculateCost(model: string, inputTokens: number, outputTokens: number): number {
    const rates = this.getCostRate(model)
    if (!rates) return 0
    
    return (inputTokens / 1000 * rates.input_rate) + (outputTokens / 1000 * rates.output_rate)
  }
}

export const dbManager = new DatabaseManager()
export default db