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

test('scramble, hint and solve flow', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));

  await page.addInitScript(() => localStorage.clear());
  await page.goto('/?test');
  await expect(page).toHaveTitle(/Cube Coach/);
  await expect(page.locator('canvas.cube-canvas')).toBeVisible();

  await page.getByRole('button', { name: 'Scramble' }).click();
  await expect(page.getByText(/your first turn starts the timer/i)).toBeVisible();

  await page.getByRole('button', { name: 'Hint' }).click();
  await expect(page.locator('.hint-reason')).toBeVisible();

  await page.evaluate(() => window.__cubeTest!.solveNow());
  await expect(page.getByText(/Solved in/)).toBeVisible();
  await expect(page.locator('.history td.ms').first()).toBeVisible();

  expect(errors).toEqual([]);
});
