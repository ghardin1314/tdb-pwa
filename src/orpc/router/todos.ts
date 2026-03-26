import { os, ORPCError } from '@orpc/server'
import * as z from 'zod'
import { TodoSchema } from '#/orpc/schema'
import { todoDb, projectDb } from '#/db/server-sqlite'

export const listTodos = os
  .route({ method: 'GET', path: '/todos' })
  .output(z.array(TodoSchema))
  .handler(() => {
    return todoDb.getAll()
  })

export const getTodo = os
  .route({ method: 'GET', path: '/todos/{id}' })
  .input(z.object({ id: z.string() }))
  .output(TodoSchema)
  .handler(({ input }) => {
    const todo = todoDb.getById(input.id)
    if (!todo) throw new Error('Todo not found')
    return todo
  })

export const createTodo = os
  .route({ method: 'POST', path: '/todos' })
  .input(
    z.object({
      id: z.string().optional(),
      projectId: z.string(),
      text: z.string().min(1),
      completed: z.boolean().optional(),
    }),
  )
  .output(TodoSchema)
  .handler(({ input }) => {
    if (!projectDb.getById(input.projectId)) {
      throw new ORPCError('BAD_REQUEST', {
        message: `Project ${input.projectId} does not exist`,
      })
    }
    return todoDb.create(input)
  })

export const updateTodo = os
  .route({ method: 'PUT', path: '/todos/{id}' })
  .input(
    z.object({
      id: z.string(),
      projectId: z.string().optional(),
      text: z.string().optional(),
      completed: z.boolean().optional(),
    }),
  )
  .output(TodoSchema.nullable())
  .handler(({ input }) => {
    if (input.projectId && !projectDb.getById(input.projectId)) {
      throw new ORPCError('BAD_REQUEST', {
        message: `Project ${input.projectId} does not exist`,
      })
    }
    const { id, ...updates } = input
    return todoDb.update(id, updates)
  })

export const deleteTodo = os
  .route({ method: 'DELETE', path: '/todos/{id}' })
  .input(z.object({ id: z.string() }))
  .output(z.object({ success: z.boolean() }))
  .handler(({ input }) => {
    todoDb.delete(input.id)
    return { success: true }
  })
