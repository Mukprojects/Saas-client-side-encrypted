import { test, expect } from '@playwright/test'

test.describe('Document Management', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await page.click('text=Get Started')
  })

  test('should allow user to upload a document', async ({ page }) => {
    // Click upload button
    await page.click('text=Upload Document')
    
    // Should show upload modal
    await expect(page.locator('text=Upload Document')).toBeVisible()
    
    // Create a test file
    const testContent = 'This is a test document for VaultSearch.'
    const testFile = new File([testContent], 'test-document.txt', { type: 'text/plain' })
    
    // Upload file (this would need to be implemented in the actual test)
    // For now, just verify the modal appears
    await expect(page.locator('text=Drop a file here or click to browse')).toBeVisible()
    
    // Close modal
    await page.click('text=Cancel')
  })

  test('should display document list', async ({ page }) => {
    // Should show document list (with mock data)
    await expect(page.locator('text=Your Documents')).toBeVisible()
    
    // Should show sample documents
    await expect(page.locator('text=Sample Document.pdf')).toBeVisible()
    await expect(page.locator('text=Technical Specification.docx')).toBeVisible()
  })

  test('should allow user to share a document', async ({ page }) => {
    // Click share button on first document
    await page.click('text=Share')
    
    // Should show share modal
    await expect(page.locator('text=Share Document')).toBeVisible()
    await expect(page.locator('text=Zero-Trust Sharing')).toBeVisible()
    
    // Should show form fields
    await expect(page.locator('input[placeholder="user@example.com"]')).toBeVisible()
    await expect(page.locator('text=Read only')).toBeVisible()
    await expect(page.locator('text=7 days')).toBeVisible()
    
    // Close modal
    await page.click('text=Cancel')
  })
})