import { expect, test } from '@playwright/test'
import { deleteUserByEmail, hasAdminCredentials, login } from './helpers'

test.describe('administration', () => {
  const createdEmails: string[] = []

  test.beforeEach(() => {
    test.skip(
      !hasAdminCredentials,
      'Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD (see e2e/.env.example).',
    )
  })

  test.afterAll(async () => {
    if (!hasAdminCredentials) return
    for (const email of createdEmails) await deleteUserByEmail(email)
  })

  test('composes the dashboard from the API data', async ({ page }) => {
    await login(page)

    await expect(page.getByText('Employés par service')).toBeVisible()
    await expect(page.getByText('Actions rapides')).toBeVisible()
    await expect(page.getByText('Derniers employés')).toBeVisible()
    await expect(page.getByText('Derniers pointages')).toBeVisible()
    await expect(page.getByRole('link', { name: /Nouvel employé/ }).first()).toBeVisible()
    await expect(page.getByText('Répartition des pointages')).toBeVisible()
  })

  test('exposes a skip link and moves focus on navigation', async ({ page }) => {
    await login(page)
    await expect(page.getByRole('navigation', { name: 'Navigation principale' })).toBeVisible()

    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Aller au contenu' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('#contenu')).toBeFocused()

    await page.getByRole('link', { name: 'Pointages', exact: true }).click()
    await expect(page).toHaveURL(/\/pointages$/)
    await expect(page.locator('#contenu')).toBeFocused()
    await expect(page).toHaveTitle('Pointages — GRH')
  })

  test('creates, edits and deletes a user from the list', async ({ page }) => {
    const email = `e2e.ui.${Date.now()}@hr.local`
    createdEmails.push(email)

    await login(page)
    await page.getByRole('link', { name: 'Utilisateurs', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Utilisateurs' })).toBeVisible()

    await page.getByRole('button', { name: 'Nouvel utilisateur' }).click()
    await page.locator('#name').fill('E2E Compte')
    await page.locator('#user-email').fill(email)
    await page.locator('#password').fill('e2e-pass-1')
    await page.getByRole('button', { name: 'Créer l’utilisateur' }).click()
    await expect(page.getByText('Utilisateur créé.')).toBeVisible()

    await page.getByLabel('Rechercher un utilisateur').fill(email)
    await expect(page).toHaveURL(/recherche=/)
    const row = page.locator('tbody tr', { hasText: email })
    await expect(row).toBeVisible()

    await row.getByRole('button', { name: /Actions pour/ }).click()
    await page.getByRole('menuitem', { name: 'Modifier' }).click()
    await expect(page.locator('#user-email')).toBeDisabled()
    await page.locator('#name').fill('E2E Compte Modifié')
    await page.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page.getByRole('table').getByText('E2E Compte Modifié')).toBeVisible()

    await row.getByRole('button', { name: /Actions pour/ }).click()
    await page.getByRole('menuitem', { name: 'Supprimer' }).click()
    await page.getByRole('button', { name: 'Supprimer', exact: true }).click()
    await expect(page.getByText('Utilisateur supprimé.')).toBeVisible()
    await expect(page.getByText('Aucun utilisateur trouvé')).toBeVisible()
  })
})
