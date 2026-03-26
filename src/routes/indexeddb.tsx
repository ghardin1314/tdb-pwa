import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { TodoDemo } from '#/components/TodoDemo'
import { createIndexedDBOfflineExecutor } from '#/db/todos'
import type { OfflineExecutor } from '@tanstack/offline-transactions'

export const Route = createFileRoute(`/indexeddb`)({
  component: IndexedDBDemo,
})

function IndexedDBDemo() {
  const [offline, setOffline] = useState<OfflineExecutor | null>(null)

  useEffect(() => {
    let offlineExecutor: OfflineExecutor | undefined

    createIndexedDBOfflineExecutor().then((executor) => {
      offlineExecutor = executor
      setOffline(executor)
    })

    return () => {
      offlineExecutor?.dispose()
    }
  }, [])

  return (
    <main className="page-wrap py-8">
      <TodoDemo
        title="IndexedDB Storage Demo"
        description="Persistent offline storage with IndexedDB. Data survives browser restarts and provides the best offline experience."
        storageType="indexeddb"
        offline={offline}
      />
    </main>
  )
}
