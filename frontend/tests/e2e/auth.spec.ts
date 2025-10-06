import { test, expect } from '@playwright/test'

test.describe('Authentication', () => {
  test('should allow user to sign in', async ({ page }) => {
    await page.goto('/')
    
    // Should show login screen initially
    await expect(page.locator('text=VaultSearch')).toBeVisible()
    await expect(page.locator('text=Zero-trust document workspace')).toBeVisible()
    
    // Click get started button
    await page.click('text=Get Started')
    
    // Should redirect to main app
    await expect(page.locator('text=Your Documents')).toBeVisible()
    await expect(page.locator('text=Upload Document')).toBeVisible()
  })

  test('should allow user to sign out', async ({ page }) => {
    await page.goto('/')
    
    // Sign in
    await page.click('text=Get Started')
    
    // Should be on main page
    await expect(page.locator('text=Your Documents')).toBeVisible()
    
    // Sign out
    await page.click('text=Sign out')
    
    // Should return to login screen
    await expect(page.locator('text=VaultSearch')).toBeVisible()
    await expect(page.locator('text=Get Started')).toBeVisible()
  })
})