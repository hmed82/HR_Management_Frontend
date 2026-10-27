/**
 * Central access point for environment configuration.
 *
 * Only `VITE_`-prefixed variables are exposed to the client bundle (vite/client
 * types are extended in src/vite-env.d.ts). Import this instead of touching
 * `import.meta.env` directly so all consumed variables stay in one place.
 */
export const env = {
  /** Base URL of the HR backend API used by the API layer. */
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api',
} as const
