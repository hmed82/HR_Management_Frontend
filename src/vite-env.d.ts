/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the HR backend API (see .env). */
  readonly VITE_API_BASE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
