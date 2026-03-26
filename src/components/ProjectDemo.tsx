import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from '@tanstack/react-db'
import type { PersistedSyncedHandle } from '#/db/persisted-synced-todos'
import {
  createProjectActions,
  createPersistedSyncedTodoActions,
} from '#/db/persisted-synced-todos'

interface Props {
  handle: PersistedSyncedHandle
}

export function ProjectDemo({ handle }: Props) {
  const { projectsCollection, todosCollection, executor } = handle
  const [newProjectName, setNewProjectName] = useState(``)
  const [shouldFail, setShouldFail] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(
    null,
  )
  const [newTodoText, setNewTodoText] = useState(``)
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== `undefined` ? navigator.onLine : true,
  )
  const [pendingCount, setPendingCount] = useState(0)

  const projectActions = useMemo(
    () => createProjectActions(executor, projectsCollection),
    [executor, projectsCollection],
  )

  const todoActions = useMemo(
    () => createPersistedSyncedTodoActions(executor, todosCollection),
    [executor, todosCollection],
  )

  const { data: projects = [], isLoading: projectsLoading } = useLiveQuery(
    (q) =>
      q
        .from({ project: projectsCollection })
        .orderBy(({ project }) => project.createdAt, `desc`),
  )

  const { data: allTodos = [] } = useLiveQuery((q) =>
    q
      .from({ todo: todosCollection })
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

  const handleAddProject = () => {
    if (!newProjectName.trim()) return
    try {
      setError(null)
      projectActions.addProject({ name: newProjectName, shouldFail })
      setNewProjectName(``)
      setShouldFail(false)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : `Failed to add project`,
      )
    }
  }

  const handleDeleteProject = (id: string) => {
    try {
      setError(null)
      projectActions.deleteProject(id)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : `Failed to delete project`,
      )
    }
  }

  const handleAddTodo = (projectId: string) => {
    if (!newTodoText.trim()) return
    try {
      setError(null)
      todoActions.addTodo({ text: newTodoText, projectId })
      setNewTodoText(``)
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to add todo`)
    }
  }

  const handleToggleTodo = (id: string) => {
    try {
      setError(null)
      todoActions.toggleTodo(id)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : `Failed to toggle todo`,
      )
    }
  }

  const handleDeleteTodo = (id: string) => {
    try {
      setError(null)
      todoActions.deleteTodo(id)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : `Failed to delete todo`,
      )
    }
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="island-shell rounded-2xl p-6">
        {/* Status badges */}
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

        {/* Add project form */}
        <div className="flex gap-2 mb-2">
          <input
            type="text"
            value={newProjectName}
            onChange={(e) => setNewProjectName(e.target.value)}
            onKeyDown={(e) => e.key === `Enter` && handleAddProject()}
            placeholder="New project name..."
            className="flex-1 px-3 py-2 border border-[var(--line)] rounded-md bg-[var(--surface-strong)] text-[var(--sea-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--lagoon)]"
            disabled={projectsLoading}
          />
          <button
            onClick={handleAddProject}
            disabled={projectsLoading || !newProjectName.trim()}
            className="px-4 py-2 bg-[var(--lagoon)] text-white rounded-md hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Add
          </button>
        </div>
        <label className="flex items-center gap-2 mb-6 text-sm text-[var(--sea-ink-soft)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={shouldFail}
            onChange={(e) => setShouldFail(e.target.checked)}
            className="rounded border-[var(--line)]"
          />
          shouldFail (server will reject this project)
        </label>

        {/* Projects list */}
        <div className="space-y-3">
          {projectsLoading && projects.length === 0 ? (
            <div className="text-center py-8 text-[var(--sea-ink-soft)]">
              <div className="animate-spin w-6 h-6 border-2 border-[var(--lagoon)] border-t-transparent rounded-full mx-auto mb-2" />
              Loading projects...
            </div>
          ) : projects.length === 0 ? (
            <div className="text-center py-8 text-[var(--sea-ink-soft)]">
              No projects yet. Add one above to get started!
            </div>
          ) : (
            projects.map((project) => {
              const isExpanded = expandedProjectId === project.id
              const projectTodos = allTodos.filter(
                (t) => t.projectId === project.id,
              )

              return (
                <div
                  key={project.id}
                  className="border border-[var(--line)] rounded-lg overflow-hidden"
                >
                  {/* Project header */}
                  <div
                    className="flex items-center gap-3 p-3 hover:bg-[var(--surface)] cursor-pointer"
                    onClick={() =>
                      setExpandedProjectId(isExpanded ? null : project.id)
                    }
                  >
                    <span className="text-xs text-[var(--sea-ink-soft)]">
                      {isExpanded ? `▼` : `▶`}
                    </span>
                    <span className="flex-1 font-medium text-[var(--sea-ink)]">
                      {project.name}
                    </span>
                    {project.shouldFail && (
                      <span className="px-2 py-0.5 text-xs rounded-full bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300">
                        shouldFail
                      </span>
                    )}
                    <span className="text-xs text-[var(--sea-ink-soft)]">
                      {projectTodos.length} todo
                      {projectTodos.length !== 1 ? `s` : ``}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDeleteProject(project.id)
                      }}
                      className="px-2 py-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded text-sm"
                    >
                      Delete
                    </button>
                  </div>

                  {/* Expanded: todos within project */}
                  {isExpanded && (
                    <div className="border-t border-[var(--line)] p-3 bg-[var(--surface)]">
                      {/* Add todo form */}
                      <div className="flex gap-2 mb-3">
                        <input
                          type="text"
                          value={newTodoText}
                          onChange={(e) => setNewTodoText(e.target.value)}
                          onKeyDown={(e) =>
                            e.key === `Enter` && handleAddTodo(project.id)
                          }
                          placeholder="Add a todo..."
                          className="flex-1 px-3 py-1.5 text-sm border border-[var(--line)] rounded-md bg-[var(--surface-strong)] text-[var(--sea-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--lagoon)]"
                        />
                        <button
                          onClick={() => handleAddTodo(project.id)}
                          disabled={!newTodoText.trim()}
                          className="px-3 py-1.5 text-sm bg-[var(--lagoon)] text-white rounded-md hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Add
                        </button>
                      </div>

                      {/* Todos list */}
                      <div className="space-y-1">
                        {projectTodos.length === 0 ? (
                          <p className="text-sm text-[var(--sea-ink-soft)] py-2">
                            No todos in this project.
                          </p>
                        ) : (
                          projectTodos.map((todo) => (
                            <div
                              key={todo.id}
                              className="flex items-center gap-2 p-2 rounded hover:bg-[var(--surface-strong)]"
                            >
                              <button
                                onClick={() => handleToggleTodo(todo.id)}
                                className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                                  todo.completed
                                    ? `bg-green-500 border-green-500 text-white`
                                    : `border-gray-300 hover:border-green-400`
                                }`}
                              >
                                {todo.completed && (
                                  <span className="text-[10px]">&#10003;</span>
                                )}
                              </button>
                              <span
                                className={`flex-1 text-sm ${
                                  todo.completed
                                    ? `line-through text-[var(--sea-ink-soft)]`
                                    : `text-[var(--sea-ink)]`
                                }`}
                              >
                                {todo.text}
                              </span>
                              <button
                                onClick={() => handleDeleteTodo(todo.id)}
                                className="px-1.5 py-0.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded text-xs"
                              >
                                Delete
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
