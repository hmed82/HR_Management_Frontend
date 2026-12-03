import { expect, test } from '@playwright/test'
import { createUser, deleteUser, hasAdminCredentials, login } from './helpers'

test.describe('access control', () => {
  test.beforeEach(() => {
    test.skip(
      !hasAdminCredentials,
      'Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD (see e2e/.env.example).',
    )
  })

  test('a standard user has no administration screen', async ({ page }) => {
    const email = `e2e.reader.${Date.now()}@hr.local`
    const id = await createUser({
      email,
      password: 'e2e-reader-1',
      name: 'E2E Lecteur',
      role: 'user',
    })

    try {
      await login(page, email, 'e2e-reader-1')
      const navigation = page.getByRole('navigation', { name: 'Navigation principale' })
      await expect(navigation).toBeVisible()
      await expect(navigation.getByRole('link', { name: 'Utilisateurs' })).toHaveCount(0)

      await page.goto('/utilisateurs')
      await expect(page).toHaveURL(/\/403$/)
      await expect(page.getByRole('heading', { name: 'Accès refusé' })).toBeVisible()
    } finally {
      await deleteUser(id)
    }
  })

  test('a signed-in visitor still gets the public 404 page', async ({ page }) => {
    await login(page)
    await page.goto('/cette-page-n-existe-pas')

    await expect(page.getByRole('heading', { name: 'Page introuvable' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Retour à l’accueil' })).toBeVisible()
  })
})
