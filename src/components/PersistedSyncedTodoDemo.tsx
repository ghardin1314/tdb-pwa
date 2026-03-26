import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from '@tanstack/react-db'
import type { PersistedSyncedHandle } from '#/db/persisted-synced-todos'
import { createPersistedSyncedTodoActions } from '#/db/persisted-synced-todos'

interface Props {
  handle: PersistedSyncedHandle
  projectId: string
}

export function PersistedSyncedTodoDemo({ handle, projectId }: Props) {
  const { todosCollection, executor } = handle
  const [newTodoText, setNewTodoText] = useState(``)
  const [error, setError] = useState<string | null>(null)
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== `undefined` ? navigator.onLine : true,
  )
  const [pendingCount, setPendingCount] = useState(0)

  const actions = useMemo(
    () => createPersistedSyncedTodoActions(executor, todosCollection),
    [executor, todosCollection],
  )

  const { data: todoList = [], isLoading } = useLiveQuery((q) =>
    q
      .from({ todo: todosCollection })
      .where(({ todo }) => todo.projectId === projectId)
      .orderBy(({ todo }) => todo.createdAt, `desc`),
  )

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true)
      executor.getOnlineDetector().notifyOnline()
    }
    const handleOffline = () => setIsOnline(false)

    window.addEventListener(`online`, handleOnline)
    window.addEventListener(`offline`, handleOffline)

    return () => {
      window.removeEventListener(`online`, handleOnline)
      window.removeEventListener(`offline`, handleOffline)
    }
  }, [executor])

  useEffect(() => {
    const interval = setInterval(() => {
      setPendingCount(executor.getPendingCount())
    }, 100)
    return () => clearInterval(interval)
  }, [executor])

  const handleAddTodo = () => {
    if (!newTodoText.trim()) return
    try {
      setError(null)
      actions.addTodo({ text: newTodoText, projectId })
      setNewTodoText(``)
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to add todo`)
    }
  }

  const handleToggleTodo = (id: string) => {
    try {
      setError(null)
      actions.toggleTodo(id)
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to toggle todo`)
    }
  }

  const handleDeleteTodo = (id: string) => {
    try {
      setError(null)
      actions.deleteTodo(id)
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to delete todo`)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === `Enter`) handleAddTodo()
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="island-shell rounded-2xl p-6">
        <div className="flex flex-wrap gap-3 mb-6 text-sm">
          <div
            className={`flex items-center gap-2 px-3 py-1 rounded-full ${
              isOnline
                ? `bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300`
                : `bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300`
            }`}
          >
            <div
              className={`w-2 h-2 rounded-full ${isOnline ? `bg-green-500` : `bg-red-500`}`}
            />
            {isOnline ? `Online` : `Offline`}
          </div>

          {pendingCount > 0 && (
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300">
              <div className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse" />
              {pendingCount} pending sync{pendingCount !== 1 ? `s` : ``}
            </div>
          )}
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-300 rounded-md dark:bg-red-900/20 dark:border-red-800">
            <p className="text-red-700 text-sm dark:text-red-300">{error}</p>
          </div>
        )}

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

        <div className="space-y-2">
          {isLoading && todoList.length === 0 ? (
            <div className="text-center py-8 text-[var(--sea-ink-soft)]">
              <div className="animate-spin w-6 h-6 border-2 border-[var(--lagoon)] border-t-transparent rounded-full mx-auto mb-2" />
              Loading todos...
            </div>
          ) : todoList.length === 0 ? (
            <div className="text-center py-8 text-[var(--sea-ink-soft)]">
              No todos yet. Add one above to get started!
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
      </div>
    </div>
  )
}
