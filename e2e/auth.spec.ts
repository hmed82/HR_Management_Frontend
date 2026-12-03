import { expect, test } from '@playwright/test'
import { ADMIN_EMAIL, hasAdminCredentials, login } from './helpers'

test.describe('authentication', () => {
  test.beforeEach(() => {
    test.skip(
      !hasAdminCredentials,
      'Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD (see e2e/.env.example).',
    )
  })

  test('rejects a wrong password without leaving the login page', async ({ page }) => {
    await page.goto('/connexion')
    await page.locator('#email').fill(ADMIN_EMAIL)
    await page.locator('#password').fill('wrong-password-1')
    await page.getByRole('button', { name: 'Se connecter' }).click()

    await expect(page.getByText('Adresse e-mail ou mot de passe incorrect.')).toBeVisible()
    await expect(page).toHaveURL(/\/connexion$/)
  })

  test('returns to the requested page after signing in', async ({ page }) => {
    await page.goto('/employes?statut=actif')
    await expect(page).toHaveURL(/\/connexion\?from=/)

    await login(page)

    await expect(page).toHaveURL(/\/employes\?statut=actif$/)
    await expect(page.getByRole('heading', { name: 'Employés' })).toBeVisible()
  })

  test('shows the expired notice for a stale stored session', async ({ page }) => {
    await login(page)
    await page.evaluate(() => {
      const raw = window.localStorage.getItem('hr.session')
      if (!raw) throw new Error('session not stored')
      const session = JSON.parse(raw) as { expiresAt: number | null }
      session.expiresAt = Date.now() - 1_000
      window.localStorage.setItem('hr.session', JSON.stringify(session))
    })

    await page.goto('/pointages')

    await expect(page).toHaveURL(/\/connexion$/)
    await expect(
      page.getByText('Votre session a expiré. Veuillez vous reconnecter.'),
    ).toBeVisible()
  })

  test('signs out and protects the previous page', async ({ page }) => {
    await login(page)
    await page.getByRole('button', { name: 'Menu du compte' }).click()
    await page.getByRole('menuitem', { name: 'Se déconnecter' }).click()

    await expect(page).toHaveURL(/\/connexion$/)

    await page.goto('/employes')
    await expect(page).toHaveURL(/\/connexion\?from=%2Femployes$/)
    await expect(page.locator('#password')).toBeVisible()
  })
})
