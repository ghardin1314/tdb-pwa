import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from '@tanstack/react-db'
import { createTodoActions, todoCollection } from '#/db/todos'
import type { OfflineExecutor } from '@tanstack/offline-transactions'

interface TodoDemoProps {
  title: string
  description: string
  storageType: `indexeddb` | `localstorage`
  offline: OfflineExecutor | null
}

export function TodoDemo({
  title,
  description,
  storageType,
  offline,
}: TodoDemoProps) {
  const [newTodoText, setNewTodoText] = useState(``)
  const [error, setError] = useState<string | null>(null)
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== `undefined` ? navigator.onLine : true,
  )
  const [pendingCount, setPendingCount] = useState(0)

  const actions = useMemo(
    () => (offline ? createTodoActions(offline) : null),
    [offline],
  )

  const { data: todoList = [], isLoading } = useLiveQuery((q) =>
    q
      .from({ todo: todoCollection })
      .orderBy(({ todo }) => todo.createdAt, `desc`),
  )

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true)
      if (offline) {
        offline.getOnlineDetector().notifyOnline()
      }
    }
    const handleOffline = () => setIsOnline(false)

    window.addEventListener(`online`, handleOnline)
    window.addEventListener(`offline`, handleOffline)

    return () => {
      window.removeEventListener(`online`, handleOnline)
      window.removeEventListener(`offline`, handleOffline)
    }
  }, [offline])

  useEffect(() => {
    if (!offline) return

    const interval = setInterval(() => {
      setPendingCount(offline.getPendingCount())
    }, 100)

    return () => clearInterval(interval)
  }, [offline])

  const handleAddTodo = async () => {
    if (!newTodoText.trim() || !actions) return

    try {
      setError(null)
      actions.addTodo(newTodoText)
      setNewTodoText(``)
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to add todo`)
    }
  }

  const handleToggleTodo = (id: string) => {
    if (!actions) return
    try {
      setError(null)
      actions.toggleTodo(id)
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to toggle todo`)
    }
  }

  const handleDeleteTodo = (id: string) => {
    if (!actions) return
    try {
      setError(null)
      actions.deleteTodo(id)
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to delete todo`)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === `Enter`) {
      handleAddTodo()
    }
  }

  const getStorageIcon = () => {
    switch (storageType) {
      case `indexeddb`:
        return `DB`
      case `localstorage`:
        return `LS`
      default:
        return `--`
    }
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="island-shell rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-lg font-bold rounded-lg bg-[rgba(79,184,178,0.14)] text-[var(--lagoon-deep)] px-2.5 py-1">
            {getStorageIcon()}
          </span>
          <div>
            <h2 className="text-2xl font-bold text-[var(--sea-ink)]">{title}</h2>
            <p className="text-[var(--sea-ink-soft)]">{description}</p>
          </div>
        </div>

        {/* Status indicators */}
        <div className="flex flex-wrap gap-4 mb-6 text-sm">
          <div
            className={`flex items-center gap-2 px-3 py-1 rounded-full ${
              isOnline
                ? `bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300`
                : `bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300`
            }`}
          >
            <div
              className={`w-2 h-2 rounded-full ${
                isOnline ? `bg-green-500` : `bg-red-500`
              }`}
            />
            {isOnline ? `Online` : `Offline`}
          </div>

          <div
            className={`flex items-center gap-2 px-3 py-1 rounded-full ${
              offline?.isOfflineEnabled
                ? `bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300`
                : `bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300`
            }`}
          >
            <div
              className={`w-2 h-2 rounded-full ${
                offline?.isOfflineEnabled ? `bg-blue-500` : `bg-gray-500`
              }`}
            />
            {offline?.isOfflineEnabled ? `Offline Mode Enabled` : `Online Only`}
          </div>

          {pendingCount > 0 && (
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300">
              <div className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse" />
              {pendingCount} pending sync{pendingCount !== 1 ? `s` : ``}
            </div>
          )}
        </div>

        {/* Error display */}
        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-300 rounded-md dark:bg-red-900/20 dark:border-red-800">
            <p className="text-red-700 text-sm dark:text-red-300">{error}</p>
          </div>
        )}

        {/* Add new todo */}
        <div className="flex gap-2 mb-6">
          <input
            type="text"
            value={newTodoText}
            onChange={(e) => setNewTodoText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Add a new todo..."
            className="flex-1 px-3 py-2 border border-[var(--line)] rounded-md bg-[var(--surface-strong)] text-[var(--sea-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--lagoon)]"
            disabled={isLoading}
          />
          <button
            onClick={handleAddTodo}
            disabled={isLoading || !newTodoText.trim()}
            className="px-4 py-2 bg-[var(--lagoon)] text-white rounded-md hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Add
          </button>
        </div>

        {/* Todo list */}
        <div className="space-y-2">
          {isLoading && todoList.length === 0 ? (
            <div className="text-center py-8 text-[var(--sea-ink-soft)]">
              <div className="animate-spin w-6 h-6 border-2 border-[var(--lagoon)] border-t-transparent rounded-full mx-auto mb-2" />
              Loading todos...
            </div>
          ) : todoList.length === 0 ? (
            <div className="text-center py-8 text-[var(--sea-ink-soft)]">
              No todos yet. Add one above to get started!
              <br />
              <span className="text-xs">
                Try going offline to see how it works
              </span>
            </div>
          ) : (
            todoList.map((todo) => (
              <div
                key={todo.id}
                className="flex items-center gap-3 p-3 border border-[var(--line)] rounded-md hover:bg-[var(--surface)]"
              >
                <button
                  onClick={() => handleToggleTodo(todo.id)}
                  className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                    todo.completed
                      ? `bg-green-500 border-green-500 text-white`
                      : `border-gray-300 hover:border-green-400`
                  }`}
                >
                  {todo.completed && <span className="text-xs">&#10003;</span>}
                </button>
                <span
                  className={`flex-1 ${
                    todo.completed
                      ? `line-through text-[var(--sea-ink-soft)]`
                      : `text-[var(--sea-ink)]`
                  }`}
                >
                  {todo.text}
                </span>
                <span className="text-xs text-[var(--sea-ink-soft)]">
                  {new Date(todo.createdAt).toLocaleDateString()}
                </span>
                <button
                  onClick={() => handleDeleteTodo(todo.id)}
                  className="px-2 py-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded text-sm"
                >
                  Delete
                </button>
              </div>
            ))
          )}
        </div>

        {/* Instructions */}
        <div className="mt-6 p-4 bg-[var(--surface)] rounded-md border border-[var(--line)]">
          <h3 className="font-medium text-[var(--sea-ink)] mb-2">Try this:</h3>
          <ol className="text-sm text-[var(--sea-ink-soft)] space-y-1">
            <li>1. Add some todos while online</li>
            <li>2. Go offline (DevTools &gt; Network &gt; Offline)</li>
            <li>3. Add more todos (they'll be stored locally)</li>
            <li>4. Go back online to see them sync</li>
            <li>
              5. Open this page in another tab to test multi-tab coordination
            </li>
          </ol>
        </div>
      </div>
    </div>
  )
}
