import Database from 'better-sqlite3'
import fs from 'node:fs'
import path from 'node:path'

const DB_PATH = path.resolve('.data', 'todos.sqlite')

let db: Database.Database | null = null

function getDb(): Database.Database {
  if (!db) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true })

    db = new Database(DB_PATH)
    db.pragma('journal_mode = WAL')
    db.pragma('foreign_keys = ON')

    db.exec(`
      CREATE TABLE IF NOT EXISTS todos (
        id TEXT PRIMARY KEY,
        text TEXT NOT NULL,
        completed INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `)
  }
  return db
}

export interface Todo {
  id: string
  text: string
  completed: boolean
  createdAt: string
  updatedAt: string
}

interface TodoRow {
  id: string
  text: string
  completed: number
  created_at: string
  updated_at: string
}

function rowToTodo(row: TodoRow): Todo {
  return {
    id: row.id,
    text: row.text,
    completed: row.completed === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export const todoDb = {
  getAll(): Todo[] {
    const rows = getDb()
      .prepare('SELECT * FROM todos ORDER BY created_at DESC')
      .all() as TodoRow[]
    return rows.map(rowToTodo)
  },

  getById(id: string): Todo | undefined {
    const row = getDb()
      .prepare('SELECT * FROM todos WHERE id = ?')
      .get(id) as TodoRow | undefined
    return row ? rowToTodo(row) : undefined
  },

  create(input: { id?: string; text: string; completed?: boolean }): Todo {
    const id = input.id ?? crypto.randomUUID()
    const now = new Date().toISOString()
    getDb()
      .prepare(
        `INSERT INTO todos (id, text, completed, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           text = excluded.text,
           completed = excluded.completed,
           updated_at = excluded.updated_at`,
      )
      .run(id, input.text, input.completed ? 1 : 0, now, now)
    return this.getById(id)!
  },

  update(
    id: string,
    updates: { text?: string; completed?: boolean },
  ): Todo | null {
    const existing = this.getById(id)
    if (!existing) return null

    const now = new Date().toISOString()
    const text = updates.text ?? existing.text
    const completed =
      updates.completed !== undefined ? updates.completed : existing.completed

    getDb()
      .prepare(
        'UPDATE todos SET text = ?, completed = ?, updated_at = ? WHERE id = ?',
      )
      .run(text, completed ? 1 : 0, now, id)
    return this.getById(id)!
  },

  delete(id: string): boolean {
    const result = getDb().prepare('DELETE FROM todos WHERE id = ?').run(id)
    return result.changes > 0
  },
}
