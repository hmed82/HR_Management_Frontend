import { z } from 'zod'

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/
const TIME = /^([01]?\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/

function validDate(value: string): boolean {
  if (!DATE_ONLY.test(value)) return false
  return !Number.isNaN(new Date(`${value}T00:00:00`).getTime())
}

/**
 * An `INVALID` clock-out is accepted by the API and surfaced as a status, so
 * the form does not block it — it only validates the shape of each value.
 */
export const timeEntrySchema = z.object({
  employeeId: z
    .number({ message: 'Sélectionnez un employé.' })
    .int()
    .positive('Sélectionnez un employé.'),
  date: z.string().min(1, 'La date est requise.').refine(validDate, 'Date invalide.'),
  clockIn: z
    .string()
    .min(1, 'L’heure d’arrivée est requise.')
    .refine((value) => TIME.test(value), 'Heure invalide (format HH:MM).'),
  clockOut: z
    .string()
    .refine((value) => value === '' || TIME.test(value), 'Heure invalide (format HH:MM).'),
})

export type TimeEntryValues = z.infer<typeof timeEntrySchema>
