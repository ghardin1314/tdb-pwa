import { os, ORPCError } from '@orpc/server'
import * as z from 'zod'
import { ProjectSchema } from '#/orpc/schema'
import { projectDb } from '#/db/server-sqlite'

export const listProjects = os
  .route({ method: 'GET', path: '/projects' })
  .output(z.array(ProjectSchema))
  .handler(() => {
    return projectDb.getAll()
  })

export const getProject = os
  .route({ method: 'GET', path: '/projects/{id}' })
  .input(z.object({ id: z.string() }))
  .output(ProjectSchema)
  .handler(({ input }) => {
    const project = projectDb.getById(input.id)
    if (!project) throw new Error('Project not found')
    return project
  })

export const createProject = os
  .route({ method: 'POST', path: '/projects' })
  .input(
    z.object({
      id: z.string().optional(),
      name: z.string().min(1),
      shouldFail: z.boolean().optional(),
    }),
  )
  .output(ProjectSchema)
  .handler(({ input }) => {
    if (input.shouldFail) {
      throw new ORPCError('CONFLICT', {
        message: 'Project is configured to fail (shouldFail=true)',
      })
    }
    return projectDb.create(input)
  })

export const updateProject = os
  .route({ method: 'PUT', path: '/projects/{id}' })
  .input(
    z.object({
      id: z.string(),
      name: z.string().optional(),
      shouldFail: z.boolean().optional(),
    }),
  )
  .output(ProjectSchema.nullable())
  .handler(({ input }) => {
    const existing = projectDb.getById(input.id)
    const willFail =
      input.shouldFail !== undefined ? input.shouldFail : existing?.shouldFail
    if (willFail) {
      throw new ORPCError('CONFLICT', {
        message: 'Project is configured to fail (shouldFail=true)',
      })
    }
    const { id, ...updates } = input
    return projectDb.update(id, updates)
  })

export const deleteProject = os
  .route({ method: 'DELETE', path: '/projects/{id}' })
  .input(z.object({ id: z.string() }))
  .output(z.object({ success: z.boolean() }))
  .handler(({ input }) => {
    projectDb.delete(input.id)
    return { success: true }
  })
