import type { Page } from '@playwright/test'

export const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? ''
export const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? ''
export const API_URL = process.env.E2E_API_URL ?? 'http://localhost:3002'

export const hasAdminCredentials = Boolean(ADMIN_EMAIL && ADMIN_PASSWORD)

/** Sign in through the real form and wait until the guard lets us through. */
export async function login(
  page: Page,
  email: string = ADMIN_EMAIL,
  password: string = ADMIN_PASSWORD,
): Promise<void> {
  // Keep the `from` parameter when the guard already redirected to login.
  if (new URL(page.url()).pathname !== '/connexion') await page.goto('/connexion')
  await page.locator('#email').fill(email)
  await page.locator('#password').fill(password)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await page.waitForURL((url) => url.pathname !== '/connexion')
}

async function adminToken(): Promise<string> {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  })
  if (!response.ok) throw new Error(`Admin login failed: ${response.status}`)
  const body = (await response.json()) as { access_token: string }
  return body.access_token
}

/** Create a throwaway account for role/access tests. */
export async function createUser(input: {
  email: string
  password: string
  name?: string
  role?: 'admin' | 'user'
}): Promise<number> {
  const token = await adminToken()
  const response = await fetch(`${API_URL}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(input),
  })
  if (!response.ok) {
    throw new Error(`Create user failed: ${response.status} ${await response.text()}`)
  }
  const user = (await response.json()) as { id: number }
  return user.id
}

export async function deleteUser(id: number): Promise<void> {
  const token = await adminToken()
  await fetch(`${API_URL}/users/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
}

/** Cleanup by e-mail, for a test that failed before it could delete the row. */
export async function deleteUserByEmail(email: string): Promise<void> {
  const token = await adminToken()
  const response = await fetch(
    `${API_URL}/users?limit=100&search=${encodeURIComponent(email)}`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!response.ok) return
  const list = (await response.json()) as { data: Array<{ id: number; email: string }> }
  for (const user of list.data) {
    if (user.email === email) await deleteUser(user.id)
  }
}
