import { test, expect } from '@playwright/test'

test.describe('Search Functionality', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await page.click('text=Get Started')
  })

  test('should allow user to search documents', async ({ page }) => {
    // Enter search query
    await page.fill('input[placeholder="Search your encrypted documents..."]', 'test query')
    
    // Press Enter to search
    await page.press('input[placeholder="Search your encrypted documents..."]', 'Enter')
    
    // Should show search results
    await expect(page.locator('text=Search Results')).toBeVisible()
    
    // Should show mock results
    await expect(page.locator('text=Sample Document.pdf')).toBeVisible()
    await expect(page.locator('text=Technical Specification.docx')).toBeVisible()
  })

  test('should show search status', async ({ page }) => {
    // Enter search query
    await page.fill('input[placeholder="Search your encrypted documents..."]', 'test')
    
    // Should show search status
    await expect(page.locator('text=Press Enter to search')).toBeVisible()
    await expect(page.locator('text=Client-side encrypted search powered by WASM')).toBeVisible()
  })

  test('should clear search results when query is empty', async ({ page }) => {
    // Enter search query
    await page.fill('input[placeholder="Search your encrypted documents..."]', 'test')
    await page.press('input[placeholder="Search your encrypted documents..."]', 'Enter')
    
    // Should show search results
    await expect(page.locator('text=Search Results')).toBeVisible()
    
    // Clear search
    await page.fill('input[placeholder="Search your encrypted documents..."]', '')
    await page.press('input[placeholder="Search your encrypted documents..."]', 'Enter')
    
    // Should return to document list
    await expect(page.locator('text=Your Documents')).toBeVisible()
  })
})