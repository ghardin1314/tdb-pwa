import { createFileRoute } from '@tanstack/react-router'
import type { TodoUpdate } from '#/utils/todos'
import { todoService } from '#/utils/todos'

function json(data: unknown, init?: ResponseInit) {
  return new Response(JSON.stringify(data), {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  })
}

async function handleGet({ request }: { request: Request }) {
  const url = new URL(request.url)
  const todoId = url.pathname.split('/').pop()!

  try {
    const todo = await todoService.withDelay(() => {
      todoService.simulateFailure(0.1)
      return todoService.getById(todoId)
    })

    if (!todo) {
      return json({ error: `Todo not found` }, { status: 404 })
    }

    return json(todo)
  } catch (error) {
    console.error(`Error fetching todo:`, error)
    return json({ error: `Failed to fetch todo` }, { status: 500 })
  }
}

async function handlePut({ request }: { request: Request }) {
  const url = new URL(request.url)
  const todoId = url.pathname.split('/').pop()!

  try {
    const body = (await request.json()) as TodoUpdate

    const todo = await todoService.withDelay(() => {
      todoService.simulateFailure(0.15)
      return todoService.update(todoId, body)
    })

    if (!todo) {
      return json({ error: `Todo not found` }, { status: 404 })
    }

    return json(todo)
  } catch (error) {
    console.error(`Error updating todo:`, error)
    if (error instanceof Error && error.message.includes(`Simulated`)) {
      return json(
        { error: `Network error - please try again` },
        { status: 503 },
      )
    }
    return json({ error: `Failed to update todo` }, { status: 500 })
  }
}

async function handleDelete({ request }: { request: Request }) {
  const url = new URL(request.url)
  const todoId = url.pathname.split('/').pop()!

  try {
    const success = await todoService.withDelay(() => {
      todoService.simulateFailure(0.15)
      return todoService.delete(todoId)
    })

    if (!success) {
      return json({ error: `Todo not found` }, { status: 404 })
    }

    return json({ success: true })
  } catch (error) {
    console.error(`Error deleting todo:`, error)
    if (error instanceof Error && error.message.includes(`Simulated`)) {
      return json(
        { error: `Network error - please try again` },
        { status: 503 },
      )
    }
    return json({ error: `Failed to delete todo` }, { status: 500 })
  }
}

export const Route = createFileRoute('/api/todos/$todoId')({
  server: {
    handlers: {
      GET: handleGet,
      PUT: handlePut,
      DELETE: handleDelete,
    },
  },
})
