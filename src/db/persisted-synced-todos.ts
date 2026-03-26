import { getContext } from "#/integrations/tanstack-query/root-provider";
import { client } from "#/orpc/client";
import {
  BrowserCollectionCoordinator,
  createBrowserWASQLitePersistence,
  openBrowserWASQLiteOPFSDatabase,
  persistedCollectionOptions,
} from "@tanstack/browser-db-sqlite-persistence";
import type { PendingMutation } from "@tanstack/db";
import {
  IndexedDBAdapter,
  startOfflineExecutor,
} from "@tanstack/offline-transactions";
import { queryCollectionOptions } from "@tanstack/query-db-collection";
import { createCollection } from "@tanstack/react-db";
import { z } from "zod";

const { queryClient } = getContext();

export type Todo = {
  id: string;
  text: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
};

// Schema — ISO strings for dates (SQLite-friendly)
const todoSchema = z.object({
  id: z.string(),
  text: z.string(),
  completed: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type PersistedSyncedHandle = Awaited<
  ReturnType<typeof createPersistedSyncedTodos>
>;

export async function createPersistedSyncedTodos() {
  // 1. Open browser SQLite database backed by OPFS
  const database = await openBrowserWASQLiteOPFSDatabase({
    databaseName: `persisted-synced-todos.sqlite`,
  });

  // 2. Multi-tab coordinator via BroadcastChannel + Web Locks
  const coordinator = new BrowserCollectionCoordinator({
    dbName: `persisted-synced-todos`,
  });

  // 3. Create persistence layer (browser wa-sqlite ↔ OPFS)
  const persistence = createBrowserWASQLitePersistence<Todo, string>({
    database,
    coordinator,
  });

  // 4. Query sync options — fetches from server via TanStack Query
  const queryOpts = queryCollectionOptions({
    id: `persisted-synced-todos-collection`,
    queryClient,
    queryKey: [`persisted-synced-todos`],
    queryFn: () => client.listTodos({}),
    getKey: (item) => item.id,
    schema: todoSchema,
    refetchInterval: 5000,
  });

  // 5. Compose: query sync wrapped in persisted collection
  const collection = createCollection({
    ...persistedCollectionOptions({
      ...queryOpts,
      persistence,
      schemaVersion: 1,
    }),
    schema: todoSchema,
  });

  // 6. Sync function to push mutations to the backend
  async function syncTodos({
    transaction,
  }: {
    transaction: { mutations: Array<PendingMutation> };
    idempotencyKey: string;
  }) {
    for (const mutation of transaction.mutations) {
      switch (mutation.type) {
        case `insert`: {
          const todo = mutation.modified as Todo;
          await client.createTodo({
            id: todo.id,
            text: todo.text,
            completed: todo.completed,
          });
          break;
        }

        case `update`: {
          const todo = mutation.modified as Todo;
          await client.updateTodo({
            id: todo.id,
            text: todo.text,
            completed: todo.completed,
          });
          break;
        }

        case `delete`: {
          const id = (mutation.original as Todo).id;
          await client.deleteTodo({ id });
          break;
        }
      }
    }

    await collection.utils.refetch();
  }

  // 7. Offline executor — queues mutations in IndexedDB outbox
  const executor = startOfflineExecutor({
    collections: { todos: collection },
    storage: new IndexedDBAdapter(`persisted-synced-offline`, `transactions`),
    mutationFns: {
      syncTodos,
    },
    onLeadershipChange: (isLeader) => {
      console.log(`[Persisted+Sync] Leadership:`, isLeader);
    },
    onStorageFailure: (diagnostic) => {
      console.warn(`[Persisted+Sync] Storage failure:`, diagnostic);
    },
  });

  executor.waitForInit().then(() => {
    console.log(
      `[Persisted+Sync] Init complete. Offline:`,
      executor.isOfflineEnabled,
      `Pending:`,
      executor.getPendingCount(),
    );
  });

  return {
    collection,
    executor,
    close: () => {
      executor.dispose();
      coordinator.dispose();
      database.close?.();
    },
  };
}

export function createPersistedSyncedTodoActions(
  executor: PersistedSyncedHandle[`executor`],
  collection: PersistedSyncedHandle[`collection`],
) {
  const addTodo = executor.createOfflineAction({
    mutationFnName: `syncTodos`,
    onMutate: (text: string) => {
      const now = new Date().toISOString();
      const newTodo: Todo = {
        id: crypto.randomUUID(),
        text: text.trim(),
        completed: false,
        createdAt: now,
        updatedAt: now,
      };
      collection.insert(newTodo);
      return newTodo;
    },
  });

  const toggleTodo = executor.createOfflineAction({
    mutationFnName: `syncTodos`,
    onMutate: (id: string) => {
      const todo = collection.get(id);
      if (!todo) return;
      collection.update(id, (draft) => {
        draft.completed = !draft.completed;
        draft.updatedAt = new Date().toISOString();
      });
      return todo;
    },
  });

  const deleteTodo = executor.createOfflineAction({
    mutationFnName: `syncTodos`,
    onMutate: (id: string) => {
      const todo = collection.get(id);
      if (todo) {
        collection.delete(id);
      }
      return todo;
    },
  });

  return { addTodo, toggleTodo, deleteTodo };
}
