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
  NonRetriableError,
  startOfflineExecutor,
} from "@tanstack/offline-transactions";
import { queryCollectionOptions } from "@tanstack/query-db-collection";
import { createCollection } from "@tanstack/react-db";
import { ORPCError } from "@orpc/client";
import { z } from "zod";

function isNonRetriable(err: unknown): boolean {
  return err instanceof ORPCError && err.status >= 400 && err.status < 500;
}

function toNonRetriable(err: unknown): never {
  throw new NonRetriableError(
    err instanceof Error ? err.message : `Sync failed permanently`,
  );
}

const { queryClient } = getContext();

// --- Types ---

export type Todo = {
  id: string;
  projectId: string;
  text: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Project = {
  id: string;
  name: string;
  shouldFail: boolean;
  createdAt: string;
  updatedAt: string;
};

// --- Schemas ---

const todoSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  text: z.string(),
  completed: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const projectSchema = z.object({
  id: z.string(),
  name: z.string(),
  shouldFail: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

// --- Handle type ---

export type PersistedSyncedHandle = Awaited<
  ReturnType<typeof createPersistedSyncedCollections>
>;

export async function createPersistedSyncedCollections() {
  // Separate OPFS databases per collection — the OPFS worker SQLite
  // doesn't support concurrent transactions on a single connection,
  // so sharing one db causes "transaction within a transaction" errors.
  const todosDb = await openBrowserWASQLiteOPFSDatabase({
    databaseName: `persisted-synced-todos.sqlite`,
  });
  const todosCoordinator = new BrowserCollectionCoordinator({
    dbName: `persisted-synced-todos`,
  });

  // --- Todos collection ---
  const todosPersistence = createBrowserWASQLitePersistence<Todo, string>({
    database: todosDb,
    coordinator: todosCoordinator,
  });
  const todosQueryOpts = queryCollectionOptions({
    id: `persisted-synced-todos-collection`,
    queryClient,
    queryKey: [`persisted-synced-todos`],
    queryFn: () => client.listTodos({}),
    getKey: (item) => item.id,
    schema: todoSchema,
    refetchInterval: 5000,
  });
  const todosCollection = createCollection({
    ...persistedCollectionOptions({
      ...todosQueryOpts,
      persistence: todosPersistence,
      schemaVersion: 2,
    }),
    schema: todoSchema,
  });

  // --- Projects collection ---
  const projectsDb = await openBrowserWASQLiteOPFSDatabase({
    databaseName: `persisted-synced-projects.sqlite`,
  });
  const projectsCoordinator = new BrowserCollectionCoordinator({
    dbName: `persisted-synced-projects`,
  });
  const projectsPersistence = createBrowserWASQLitePersistence<
    Project,
    string
  >({
    database: projectsDb,
    coordinator: projectsCoordinator,
  });
  const projectsQueryOpts = queryCollectionOptions({
    id: `persisted-synced-projects-collection`,
    queryClient,
    queryKey: [`persisted-synced-projects`],
    queryFn: () => client.listProjects({}),
    getKey: (item) => item.id,
    schema: projectSchema,
    refetchInterval: 5000,
  });
  const projectsCollection = createCollection({
    ...persistedCollectionOptions({
      ...projectsQueryOpts,
      persistence: projectsPersistence,
      schemaVersion: 1,
    }),
    schema: projectSchema,
  });

  // --- Sync functions ---

  async function syncTodos({
    transaction,
  }: {
    transaction: { mutations: Array<PendingMutation> };
    idempotencyKey: string;
  }) {
    for (const mutation of transaction.mutations) {
      try {
        switch (mutation.type) {
          case `insert`: {
            const todo = mutation.modified as Todo;
            await client.createTodo({
              id: todo.id,
              projectId: todo.projectId,
              text: todo.text,
              completed: todo.completed,
            });
            break;
          }
          case `update`: {
            const todo = mutation.modified as Todo;
            await client.updateTodo({
              id: todo.id,
              projectId: todo.projectId,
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
      } catch (err) {
        if (isNonRetriable(err)) toNonRetriable(err);
        throw err;
      }
    }
    await todosCollection.utils.refetch();
  }

  async function syncProjects({
    transaction,
  }: {
    transaction: { mutations: Array<PendingMutation> };
    idempotencyKey: string;
  }) {
    for (const mutation of transaction.mutations) {
      try {
        switch (mutation.type) {
          case `insert`: {
            const project = mutation.modified as Project;
            await client.createProject({
              id: project.id,
              name: project.name,
              shouldFail: project.shouldFail,
            });
            break;
          }
          case `update`: {
            const project = mutation.modified as Project;
            await client.updateProject({
              id: project.id,
              name: project.name,
              shouldFail: project.shouldFail,
            });
            break;
          }
          case `delete`: {
            const id = (mutation.original as Project).id;
            await client.deleteProject({ id });
            break;
          }
        }
      } catch (err) {
        if (isNonRetriable(err)) toNonRetriable(err);
        throw err;
      }
    }
    await projectsCollection.utils.refetch();
  }

  // --- Single shared executor ---
  const executor = startOfflineExecutor({
    collections: {
      todos: todosCollection,
      projects: projectsCollection,
    },
    storage: new IndexedDBAdapter(`persisted-synced-offline`, `transactions`),
    mutationFns: {
      syncTodos,
      syncProjects,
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
    todosCollection,
    projectsCollection,
    executor,
    close: () => {
      executor.dispose();
      todosCoordinator.dispose();
      projectsCoordinator.dispose();
      todosDb.close?.();
      projectsDb.close?.();
    },
  };
}

// --- Todo actions ---

export function createPersistedSyncedTodoActions(
  executor: PersistedSyncedHandle[`executor`],
  collection: PersistedSyncedHandle[`todosCollection`],
) {
  const addTodo = executor.createOfflineAction({
    mutationFnName: `syncTodos`,
    onMutate: ({ text, projectId }: { text: string; projectId: string }) => {
      const now = new Date().toISOString();
      const newTodo: Todo = {
        id: crypto.randomUUID(),
        projectId,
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

// --- Project actions ---

export function createProjectActions(
  executor: PersistedSyncedHandle[`executor`],
  collection: PersistedSyncedHandle[`projectsCollection`],
) {
  const addProject = executor.createOfflineAction({
    mutationFnName: `syncProjects`,
    onMutate: ({
      name,
      shouldFail,
    }: {
      name: string;
      shouldFail: boolean;
    }) => {
      const now = new Date().toISOString();
      const newProject: Project = {
        id: crypto.randomUUID(),
        name: name.trim(),
        shouldFail,
        createdAt: now,
        updatedAt: now,
      };
      collection.insert(newProject);
      return newProject;
    },
  });

  const deleteProject = executor.createOfflineAction({
    mutationFnName: `syncProjects`,
    onMutate: (id: string) => {
      const project = collection.get(id);
      if (project) {
        collection.delete(id);
      }
      return project;
    },
  });

  return { addProject, deleteProject };
}
