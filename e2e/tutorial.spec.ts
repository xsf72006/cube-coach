import { expect, test } from '@playwright/test';

declare global {
  interface Window {
    __cubeTest?: {
      scramble(): void; solveNow(): void; phase(): string;
      setMode(m: string): void; beginStage(): void;
      applyExpected(): boolean; tutorialPhase(): string;
    };
  }
}

test('tutorial stage 1 walkthrough and language toggle', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));

  await page.addInitScript(() => localStorage.clear());
  await page.goto('/?test');

  await page.getByRole('button', { name: 'Tutorial' }).click();
  await expect(page.getByRole('heading', { name: 'The white cross' })).toBeVisible();

  await page.getByRole('button', { name: 'Begin' }).click();
  await expect(page.locator('.situation')).toBeVisible();
  await expect(page.locator('.recipe .recipe-step.current')).toHaveCount(1);

  await expect.poll(async () => {
    return page.evaluate(() => {
      const hook = window.__cubeTest!;
      for (let i = 0; i < 5 && hook.tutorialPhase() === 'working'; i++) hook.applyExpected();
      return hook.tutorialPhase();
    });
  }, { timeout: 20_000 }).toBe('stageDone');

  await expect(page.getByText(/Stage complete/)).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { name: 'White corners' })).toBeVisible();

  // Language toggle: whole chrome flips to Traditional Chinese
  await page.getByRole('button', { name: '中文' }).click();
  await expect(page.getByRole('button', { name: '教學' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '白色角塊' })).toBeVisible();

  expect(errors).toEqual([]);
});
