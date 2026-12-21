import { test, expect } from '@playwright/test';

const base = 'http://127.0.0.1:18765';

test('La page du planificateur se charge dans Chromium', async ({ page }) => {
  const response = await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
  expect(response?.status()).toBe(200);
  await expect(page.locator('body')).not.toBeEmpty();
});

test('Les scripts ne provoquent pas d erreur JavaScript au chargement', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base + '/', { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('L API des parametres repond depuis le navigateur', async ({ page }) => {
  await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
  const result = await page.evaluate(async () => {
    const response = await fetch('/api/settings');
    return { status: response.status, data: await response.json() };
  });
  expect(result.status).toBe(200);
  expect(result.data).toBeTruthy();
  expect(typeof result.data).toBe('object');
});
