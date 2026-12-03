import { z } from 'zod'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
/** Backend rule: 6–72 chars with at least one lowercase letter and one digit. */
const PASSWORD = /^(?=.*[a-z])(?=.*\d).+$/

const emailSchema = z
  .string()
  .trim()
  .min(1, 'L’adresse e-mail est requise.')
  .max(255, 'L’adresse e-mail est trop longue.')
  .refine((value) => EMAIL.test(value), 'Adresse e-mail invalide.')

const nameSchema = z
  .string()
  .trim()
  .max(100, 'Le nom ne peut pas dépasser 100 caractères.')
  .refine(
    (value) => value === '' || value.length >= 2,
    'Le nom doit contenir au moins 2 caractères.',
  )

const passwordSchema = z
  .string()
  .min(6, 'Le mot de passe doit contenir au moins 6 caractères.')
  .max(72, 'Le mot de passe ne peut pas dépasser 72 caractères.')
  .refine(
    (value) => PASSWORD.test(value),
    'Le mot de passe doit contenir au moins une lettre minuscule et un chiffre.',
  )

/**
 * One form shape for both modes. The e-mail is immutable after creation and
 * an empty password on edit keeps the current one, so neither is validated
 * when editing.
 */
export function userFormSchema(editing: boolean) {
  return z.object({
    email: editing ? z.string() : emailSchema,
    password: editing ? z.string().refine((value) => value === '' || passwordSchema.safeParse(value).success, 'Le mot de passe doit contenir 6 à 72 caractères, dont une minuscule et un chiffre.') : passwordSchema,
    name: nameSchema,
    role: z.enum(['admin', 'user']),
    isActive: z.boolean(),
  })
}

export type UserFormValues = z.infer<ReturnType<typeof userFormSchema>>
