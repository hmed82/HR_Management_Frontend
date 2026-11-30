import { z } from 'zod'

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "L'adresse e-mail est requise.")
    .email('Adresse e-mail invalide.'),
  password: z
    .string()
    .min(6, 'Le mot de passe doit contenir au moins 6 caractères.')
    .max(72, 'Le mot de passe ne peut pas dépasser 72 caractères.'),
})

export type LoginValues = z.infer<typeof loginSchema>

export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .max(100, 'Le nom ne peut pas dépasser 100 caractères.')
    .refine((value) => value === '' || value.length >= 2, {
      message: 'Le nom doit contenir au moins 2 caractères.',
    }),
})

export type ProfileValues = z.infer<typeof profileSchema>

export const passwordSchema = z
  .object({
    password: z
      .string()
      .min(6, 'Le mot de passe doit contenir au moins 6 caractères.')
      .max(72, 'Le mot de passe ne peut pas dépasser 72 caractères.')
      .regex(/[a-z]/, 'Le mot de passe doit contenir au moins une lettre minuscule.')
      .regex(/\d/, 'Le mot de passe doit contenir au moins un chiffre.'),
    confirm: z.string().min(1, 'Veuillez confirmer le mot de passe.'),
  })
  .refine((values) => values.password === values.confirm, {
    path: ['confirm'],
    message: 'Les mots de passe ne correspondent pas.',
  })

export type PasswordValues = z.infer<typeof passwordSchema>
