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
      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        should_fail INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `)

    // Drop old todos table without project_id if it exists (dev migration)
    const tableInfo = db
      .prepare(`PRAGMA table_info(todos)`)
      .all() as Array<{ name: string }>
    const hasProjectId = tableInfo.some((col) => col.name === 'project_id')

    if (tableInfo.length > 0 && !hasProjectId) {
      db.exec(`DROP TABLE todos`)
    }

    db.exec(`
      CREATE TABLE IF NOT EXISTS todos (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL,
        text TEXT NOT NULL,
        completed INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (project_id) REFERENCES projects(id)
      )
    `)
  }
  return db
}

// --- Projects ---

export interface Project {
  id: string
  name: string
  shouldFail: boolean
  createdAt: string
  updatedAt: string
}

interface ProjectRow {
  id: string
  name: string
  should_fail: number
  created_at: string
  updated_at: string
}

function rowToProject(row: ProjectRow): Project {
  return {
    id: row.id,
    name: row.name,
    shouldFail: row.should_fail === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export const projectDb = {
  getAll(): Project[] {
    const rows = getDb()
      .prepare('SELECT * FROM projects ORDER BY created_at DESC')
      .all() as ProjectRow[]
    return rows.map(rowToProject)
  },

  getById(id: string): Project | undefined {
    const row = getDb()
      .prepare('SELECT * FROM projects WHERE id = ?')
      .get(id) as ProjectRow | undefined
    return row ? rowToProject(row) : undefined
  },

  create(input: {
    id?: string
    name: string
    shouldFail?: boolean
  }): Project {
    const id = input.id ?? crypto.randomUUID()
    const now = new Date().toISOString()
    getDb()
      .prepare(
        `INSERT INTO projects (id, name, should_fail, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           should_fail = excluded.should_fail,
           updated_at = excluded.updated_at`,
      )
      .run(id, input.name, input.shouldFail ? 1 : 0, now, now)
    return this.getById(id)!
  },

  update(
    id: string,
    updates: { name?: string; shouldFail?: boolean },
  ): Project | null {
    const existing = this.getById(id)
    if (!existing) return null

    const now = new Date().toISOString()
    const name = updates.name ?? existing.name
    const shouldFail =
      updates.shouldFail !== undefined
        ? updates.shouldFail
        : existing.shouldFail

    getDb()
      .prepare(
        'UPDATE projects SET name = ?, should_fail = ?, updated_at = ? WHERE id = ?',
      )
      .run(name, shouldFail ? 1 : 0, now, id)
    return this.getById(id)!
  },

  delete(id: string): boolean {
    const result = getDb()
      .prepare('DELETE FROM projects WHERE id = ?')
      .run(id)
    return result.changes > 0
  },
}

// --- Todos ---

export interface Todo {
  id: string
  projectId: string
  text: string
  completed: boolean
  createdAt: string
  updatedAt: string
}

interface TodoRow {
  id: string
  project_id: string
  text: string
  completed: number
  created_at: string
  updated_at: string
}

function rowToTodo(row: TodoRow): Todo {
  return {
    id: row.id,
    projectId: row.project_id,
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

  create(input: {
    id?: string
    projectId: string
    text: string
    completed?: boolean
  }): Todo {
    const id = input.id ?? crypto.randomUUID()
    const now = new Date().toISOString()
    getDb()
      .prepare(
        `INSERT INTO todos (id, project_id, text, completed, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           project_id = excluded.project_id,
           text = excluded.text,
           completed = excluded.completed,
           updated_at = excluded.updated_at`,
      )
      .run(id, input.projectId, input.text, input.completed ? 1 : 0, now, now)
    return this.getById(id)!
  },

  update(
    id: string,
    updates: { text?: string; completed?: boolean; projectId?: string },
  ): Todo | null {
    const existing = this.getById(id)
    if (!existing) return null

    const now = new Date().toISOString()
    const text = updates.text ?? existing.text
    const completed =
      updates.completed !== undefined ? updates.completed : existing.completed
    const projectId = updates.projectId ?? existing.projectId

    getDb()
      .prepare(
        'UPDATE todos SET project_id = ?, text = ?, completed = ?, updated_at = ? WHERE id = ?',
      )
      .run(projectId, text, completed ? 1 : 0, now, id)
    return this.getById(id)!
  },

  delete(id: string): boolean {
    const result = getDb().prepare('DELETE FROM todos WHERE id = ?').run(id)
    return result.changes > 0
  },
}
