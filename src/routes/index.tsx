import { Link, createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(`/`)({
  component: Home,
})

function Home() {
  return (
    <main className="page-wrap px-4 pb-8 pt-14">
      <section className="island-shell rise-in relative overflow-hidden rounded-[2rem] px-6 py-10 sm:px-10 sm:py-14">
        <div className="pointer-events-none absolute -left-20 -top-24 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(79,184,178,0.32),transparent_66%)]" />
        <div className="pointer-events-none absolute -bottom-20 -right-20 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(47,106,74,0.18),transparent_66%)]" />
        <p className="island-kicker mb-3">TanStack Offline Transactions</p>
        <h1 className="display-title mb-5 max-w-3xl text-4xl leading-[1.02] font-bold tracking-tight text-[var(--sea-ink)] sm:text-6xl">
          Offline-first, sync later.
        </h1>
        <p className="mb-8 max-w-2xl text-base text-[var(--sea-ink-soft)] sm:text-lg">
          Experience offline-first development with automatic data persistence,
          multi-tab coordination, and seamless sync when connectivity returns.
        </p>
      </section>

      <section className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link to="/indexeddb">
          <article className="island-shell feature-card rise-in rounded-2xl p-5 cursor-pointer" style={{ animationDelay: `80ms` }}>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-sm font-bold rounded-lg bg-[rgba(79,184,178,0.14)] text-[var(--lagoon-deep)] px-2 py-0.5">DB</span>
              <h2 className="text-base font-semibold text-[var(--sea-ink)]">
                IndexedDB Storage
              </h2>
            </div>
            <p className="m-0 text-sm text-[var(--sea-ink-soft)] mb-3">
              Persistent offline storage with IndexedDB. Best performance and
              reliability for offline-first applications.
            </p>
            <div className="flex flex-wrap gap-2">
              <span className="px-2 py-1 bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 text-xs rounded">
                High Storage Limit
              </span>
              <span className="px-2 py-1 bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 text-xs rounded">
                Structured Data
              </span>
              <span className="px-2 py-1 bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300 text-xs rounded">
                Async API
              </span>
            </div>
          </article>
        </Link>

        <Link to="/localstorage">
          <article className="island-shell feature-card rise-in rounded-2xl p-5 cursor-pointer" style={{ animationDelay: `170ms` }}>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-sm font-bold rounded-lg bg-[rgba(79,184,178,0.14)] text-[var(--lagoon-deep)] px-2 py-0.5">LS</span>
              <h2 className="text-base font-semibold text-[var(--sea-ink)]">
                localStorage Fallback
              </h2>
            </div>
            <p className="m-0 text-sm text-[var(--sea-ink-soft)] mb-3">
              Reliable fallback storage using localStorage. Works everywhere but
              with storage limitations.
            </p>
            <div className="flex flex-wrap gap-2">
              <span className="px-2 py-1 bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300 text-xs rounded">
                Universal Support
              </span>
              <span className="px-2 py-1 bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300 text-xs rounded">
                Sync API
              </span>
              <span className="px-2 py-1 bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300 text-xs rounded">
                Limited Storage
              </span>
            </div>
          </article>
        </Link>

        <Link to="/wa-sqlite">
          <article className="island-shell feature-card rise-in rounded-2xl p-5 cursor-pointer border-2 border-emerald-200 dark:border-emerald-800" style={{ animationDelay: `260ms` }}>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-sm font-bold rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 px-2 py-0.5">SQL</span>
              <h2 className="text-base font-semibold text-[var(--sea-ink)]">
                wa-sqlite OPFS
              </h2>
              <span className="text-xs px-2 py-0.5 bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 rounded-full">
                NEW
              </span>
            </div>
            <p className="m-0 text-sm text-[var(--sea-ink-soft)] mb-3">
              Collection-level persistence using wa-sqlite with OPFS. Data is
              stored in a real SQLite database in the browser.
            </p>
            <div className="flex flex-wrap gap-2">
              <span className="px-2 py-1 bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300 text-xs rounded">
                SQLite in Browser
              </span>
              <span className="px-2 py-1 bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 text-xs rounded">
                OPFS Storage
              </span>
              <span className="px-2 py-1 bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300 text-xs rounded">
                Web Worker
              </span>
            </div>
          </article>
        </Link>
      </section>

      <section className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link to="/persisted-synced">
          <article className="island-shell feature-card rise-in rounded-2xl p-5 cursor-pointer border-2 border-[var(--lagoon)] sm:col-span-2" style={{ animationDelay: `350ms` }}>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-sm font-bold rounded-lg bg-gradient-to-r from-[rgba(79,184,178,0.2)] to-emerald-100 text-[var(--lagoon-deep)] dark:from-[rgba(79,184,178,0.15)] dark:to-emerald-900/30 px-2 py-0.5">SQL+</span>
              <h2 className="text-base font-semibold text-[var(--sea-ink)]">
                Persisted + Synced
              </h2>
              <span className="text-xs px-2 py-0.5 bg-[rgba(79,184,178,0.14)] text-[var(--lagoon-deep)] rounded-full">
                FULL STACK
              </span>
            </div>
            <p className="m-0 text-sm text-[var(--sea-ink-soft)] mb-3">
              The complete package: SQLite OPFS persistence + server sync via TanStack Query +
              offline transaction outbox. Data survives reloads, syncs when online, queues when offline.
            </p>
            <div className="flex flex-wrap gap-2">
              <span className="px-2 py-1 bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300 text-xs rounded">
                SQLite OPFS
              </span>
              <span className="px-2 py-1 bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 text-xs rounded">
                Server Sync
              </span>
              <span className="px-2 py-1 bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300 text-xs rounded">
                Offline Outbox
              </span>
              <span className="px-2 py-1 bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300 text-xs rounded">
                Multi-tab
              </span>
            </div>
          </article>
        </Link>
      </section>

      <section className="island-shell mt-8 rounded-2xl p-6 rise-in" style={{ animationDelay: `440ms` }}>
        <p className="island-kicker mb-4">Features Demonstrated</p>
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-base font-semibold text-[var(--sea-ink)] mb-2">
              Outbox Pattern
            </h3>
            <p className="text-sm text-[var(--sea-ink-soft)]">
              Mutations are persisted before being applied, ensuring zero data
              loss during offline periods.
            </p>
          </div>
          <div>
            <h3 className="text-base font-semibold text-[var(--sea-ink)] mb-2">
              Automatic Retry
            </h3>
            <p className="text-sm text-[var(--sea-ink-soft)]">
              Failed operations are retried with exponential backoff when
              connectivity is restored.
            </p>
          </div>
          <div>
            <h3 className="text-base font-semibold text-[var(--sea-ink)] mb-2">
              Multi-tab Coordination
            </h3>
            <p className="text-sm text-[var(--sea-ink-soft)]">
              Leader election ensures only one tab manages offline storage,
              preventing conflicts.
            </p>
          </div>
          <div>
            <h3 className="text-base font-semibold text-[var(--sea-ink)] mb-2">
              Optimistic Updates
            </h3>
            <p className="text-sm text-[var(--sea-ink-soft)]">
              UI updates immediately while mutations sync in the background,
              providing a snappy user experience.
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}
