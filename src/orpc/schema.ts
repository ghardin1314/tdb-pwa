import { z } from 'zod'

export const TodoSchema = z.object({
  id: z.string(),
  text: z.string(),
  completed: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export type Todo = z.infer<typeof TodoSchema>
