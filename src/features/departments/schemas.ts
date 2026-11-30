import { z } from 'zod'

export const departmentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Le nom doit contenir au moins 2 caractères.')
    .max(100, 'Le nom ne peut pas dépasser 100 caractères.'),
  description: z
    .string()
    .trim()
    .max(500, 'La description ne peut pas dépasser 500 caractères.'),
})

export type DepartmentValues = z.infer<typeof departmentSchema>
