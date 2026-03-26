import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import type { PersistedSyncedHandle } from '#/db/persisted-synced-todos'
import { createPersistedSyncedTodos } from '#/db/persisted-synced-todos'
import { PersistedSyncedTodoDemo } from '#/components/PersistedSyncedTodoDemo'

export const Route = createFileRoute(`/persisted-synced`)({
  component: PersistedSyncedDemo,
})

function PersistedSyncedDemo() {
  const [handle, setHandle] = useState<PersistedSyncedHandle | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let disposed = false
    let currentHandle: PersistedSyncedHandle | null = null

    createPersistedSyncedTodos()
      .then((h) => {
        if (disposed) {
          h.close()
          return
        }
        currentHandle = h
        setHandle(h)
      })
      .catch((err) => {
        if (!disposed) {
          console.error(`Failed to initialize persisted+synced todos:`, err)
          setError(
            err instanceof Error
              ? err.message
              : `Failed to initialize`,
          )
        }
      })

    return () => {
      disposed = true
      currentHandle?.close()
    }
  }, [])

  if (error) {
    return (
      <main className="page-wrap py-8">
        <div className="max-w-2xl mx-auto p-6">
          <div className="island-shell rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <span className="text-lg font-bold rounded-lg bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300 px-2.5 py-1">
                !!
              </span>
              <div>
                <h2 className="text-2xl font-bold text-[var(--sea-ink)]">
                  Initialization Failed
                </h2>
                <p className="text-[var(--sea-ink-soft)]">
                  Persisted + synced collection could not be initialized.
                </p>
              </div>
            </div>
            <div className="p-3 bg-red-100 border border-red-300 rounded-md dark:bg-red-900/20 dark:border-red-800">
              <p className="text-red-700 text-sm dark:text-red-300">{error}</p>
            </div>
            <p className="mt-4 text-sm text-[var(--sea-ink-soft)]">
              Requires OPFS support (Chrome 102+, Edge 102+, Firefox 111+,
              Safari 15.2+) and a secure context (HTTPS or localhost).
            </p>
          </div>
        </div>
      </main>
    )
  }

  if (!handle) {
    return (
      <main className="page-wrap py-8">
        <div className="max-w-2xl mx-auto p-6">
          <div className="island-shell rounded-2xl p-6 text-center">
            <div className="animate-spin w-6 h-6 border-2 border-[var(--lagoon)] border-t-transparent rounded-full mx-auto mb-2" />
            <p className="text-[var(--sea-ink-soft)]">
              Initializing SQLite + sync + offline queue...
            </p>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="page-wrap py-8">
      <PersistedSyncedTodoDemo handle={handle} />
    </main>
  )
}
