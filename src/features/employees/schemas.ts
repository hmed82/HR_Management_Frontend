import { z } from 'zod'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
/** Backend rule: Algerian mobile, `0` + 5/6/7 + 8 digits. */
const PHONE = /^0[5-7]\d{8}$/
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/

function optionalEmail(value: string): boolean {
  return value === '' || EMAIL.test(value)
}

function optionalPhone(value: string): boolean {
  return value === '' || PHONE.test(value)
}

function optionalDate(value: string): boolean {
  if (value === '') return true
  if (!DATE_ONLY.test(value)) return false
  const parsed = new Date(`${value}T00:00:00`)
  return !Number.isNaN(parsed.getTime())
}

export const employeeSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(2, 'Le prénom doit contenir au moins 2 caractères.')
    .max(50, 'Le prénom ne peut pas dépasser 50 caractères.'),
  lastName: z
    .string()
    .trim()
    .min(2, 'Le nom doit contenir au moins 2 caractères.')
    .max(50, 'Le nom ne peut pas dépasser 50 caractères.'),
  email: z
    .string()
    .trim()
    .max(255, 'L’adresse e-mail est trop longue.')
    .refine(optionalEmail, 'Adresse e-mail invalide.'),
  phone: z
    .string()
    .trim()
    .refine(optionalPhone, 'Numéro invalide. Format attendu : 0550000000.'),
  hireDate: z.string().refine(optionalDate, 'Date d’embauche invalide.'),
  departmentId: z.string().min(1, 'Sélectionnez un service.'),
  isActive: z.boolean(),
})

export type EmployeeValues = z.infer<typeof employeeSchema>
