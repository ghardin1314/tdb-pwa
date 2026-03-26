import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { TodoDemo } from '#/components/TodoDemo'
import { createLocalStorageOfflineExecutor } from '#/db/todos'
import type { OfflineExecutor } from '@tanstack/offline-transactions'

export const Route = createFileRoute(`/localstorage`)({
  component: LocalStorageDemo,
})

function LocalStorageDemo() {
  const [offline, setOffline] = useState<OfflineExecutor | null>(null)

  useEffect(() => {
    let offlineExecutor: OfflineExecutor | undefined

    createLocalStorageOfflineExecutor().then((executor) => {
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
        title="localStorage Storage Demo"
        description="Fallback offline storage with localStorage. Limited storage but works everywhere."
        storageType="localstorage"
        offline={offline}
      />
    </main>
  )
}
