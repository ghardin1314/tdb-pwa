import { createCollection } from '@tanstack/react-db'
import { queryCollectionOptions } from '@tanstack/query-db-collection'
import {
  IndexedDBAdapter,
  LocalStorageAdapter,
  startOfflineExecutor,
  type OfflineExecutor,
} from '@tanstack/offline-transactions'
import { z } from 'zod'
import type { PendingMutation } from '@tanstack/db'
import type { Todo } from '#/utils/todos'
import { getContext } from '#/integrations/tanstack-query/root-provider'

const { queryClient } = getContext()

export async function fetchWithRetry(
  url: string,
  options: RequestInit = {},
  retryConfig: { retries?: number; delay?: number; backoff?: number } = {},
): Promise<Response> {
  const { retries = 6, delay = 1000, backoff = 2 } = retryConfig

  for (let i = 0; i <= retries; i++) {
    try {
      const response = await fetch(url, options)

      if (response.ok) {
        return response
      }

      console.warn(
        `Fetch attempt ${i + 1} failed with status: ${response.status}. Retrying...`,
      )

      if (i < retries) {
        const currentDelay = delay * Math.pow(backoff, i)
        await new Promise((resolve) => setTimeout(resolve, currentDelay))
      }
    } catch (error) {
      console.error(
        `Fetch attempt ${i + 1} failed due to a network error:`,
        error,
      )

      if (i < retries) {
        const currentDelay = delay * Math.pow(backoff, i)
        await new Promise((resolve) => setTimeout(resolve, currentDelay))
      } else {
        throw error
      }
    }
  }

  throw new Error(`Failed to fetch ${url} after ${retries} retries.`)
}

const todoSchema = z.object({
  id: z.string(),
  text: z.string(),
  completed: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date(),
})

export const todoCollection = createCollection(
  queryCollectionOptions({
    queryClient,
    queryKey: [`todos`],
    queryFn: async (): Promise<Array<Todo>> => {
      const response = await fetchWithRetry(`/api/todos`)
      if (!response.ok) {
        throw new Error(`Failed to fetch todos`)
      }
      const data = await response.json()
      const res = data.map((todo: Record<string, unknown>) => ({
        ...todo,
        createdAt: new Date(todo.createdAt as string),
        updatedAt: new Date(todo.updatedAt as string),
      }))
      return res
    },
    getKey: (item) => item.id,
    schema: todoSchema,
  }),
)

export const todoAPI = {
  async syncTodos({
    transaction,
    idempotencyKey,
  }: {
    transaction: { mutations: Array<PendingMutation> }
    idempotencyKey: string
  }) {
    const mutations = transaction.mutations

    for (const mutation of mutations) {
      try {
        switch (mutation.type) {
          case `insert`: {
            const todoData = mutation.modified as unknown as Todo
            const response = await fetchWithRetry(`/api/todos`, {
              method: `POST`,
              headers: {
                'Content-Type': `application/json`,
                'Idempotency-Key': idempotencyKey,
              },
              body: JSON.stringify({
                text: todoData.text,
                completed: todoData.completed,
              }),
            })

            if (!response.ok) {
              throw new Error(`Failed to sync insert: ${response.statusText}`)
            }
            break
          }

          case `update`: {
            const todoData = mutation.modified as Partial<Todo>
            const response = await fetch(
              `/api/todos/${(mutation.modified as unknown as Todo).id}`,
              {
                method: `PUT`,
                headers: {
                  'Content-Type': `application/json`,
                  'Idempotency-Key': idempotencyKey,
                },
                body: JSON.stringify({
                  text: todoData.text,
                  completed: todoData.completed,
                }),
              },
            )

            if (!response.ok) {
              throw new Error(`Failed to sync update: ${response.statusText}`)
            }
            break
          }

          case `delete`: {
            const response = await fetchWithRetry(
              `/api/todos/${(mutation.original as unknown as Todo).id}`,
              {
                method: `DELETE`,
                headers: {
                  'Idempotency-Key': idempotencyKey,
                },
              },
            )

            if (!response.ok) {
              throw new Error(`Failed to sync delete: ${response.statusText}`)
            }
            break
          }
        }
      } catch (error) {
        console.error(`Sync error for mutation:`, mutation, error)
        throw error
      }
    }
    await todoCollection.utils.refetch()
  },
}

export function createTodoActions(offline: OfflineExecutor) {
  const addTodoAction = offline?.createOfflineAction({
    mutationFnName: `syncTodos`,
    onMutate: (text: string) => {
      const newTodo = {
        id: crypto.randomUUID(),
        text: text.trim(),
        completed: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      }
      todoCollection.insert(newTodo)
      return newTodo
    },
  })

  const toggleTodoAction = offline?.createOfflineAction({
    mutationFnName: `syncTodos`,
    onMutate: (id: string) => {
      const todo = todoCollection.get(id)
      if (!todo) return
      todoCollection.update(id, (draft) => {
        draft.completed = !draft.completed
        draft.updatedAt = new Date()
      })
      return todo
    },
  })

  const deleteTodoAction = offline?.createOfflineAction({
    mutationFnName: `syncTodos`,
    onMutate: (id: string) => {
      const todo = todoCollection.get(id)
      if (todo) {
        todoCollection.delete(id)
      }
      return todo
    },
  })

  return {
    addTodo: addTodoAction,
    toggleTodo: toggleTodoAction,
    deleteTodo: deleteTodoAction,
  }
}

export async function createIndexedDBOfflineExecutor() {
  const executor = startOfflineExecutor({
    collections: { todos: todoCollection },
    storage: new IndexedDBAdapter(`offline-todos-indexeddb`, `transactions`),
    mutationFns: {
      syncTodos: todoAPI.syncTodos,
    },
    onLeadershipChange: (isLeader) => {
      if (!isLeader) {
        console.warn(`Running in online-only mode (another tab is the leader)`)
      }
    },
    onStorageFailure: (diagnostic) => {
      console.warn(
        `Storage initialization failed - running in online-only mode:`,
        {
          code: diagnostic.code,
          message: diagnostic.message,
          error: diagnostic.error,
        },
      )
    },
  })

  return executor
}

export async function createLocalStorageOfflineExecutor() {
  const executor = startOfflineExecutor({
    collections: { todos: todoCollection },
    storage: new LocalStorageAdapter(`offline-todos-ls:`),
    mutationFns: {
      syncTodos: todoAPI.syncTodos,
    },
    onLeadershipChange: (isLeader) => {
      if (!isLeader) {
        console.warn(`Running in online-only mode (another tab is the leader)`)
      }
    },
    onStorageFailure: (diagnostic) => {
      console.warn(
        `Storage initialization failed - running in online-only mode:`,
        {
          code: diagnostic.code,
          message: diagnostic.message,
          error: diagnostic.error,
        },
      )
    },
  })

  return executor
}
