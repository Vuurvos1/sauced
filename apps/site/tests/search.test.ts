import { expect, test } from '@playwright/test';
import { TEST_SAUCE } from './global-setup';

test.describe('header search', () => {
	test('results panel opens, and closes on Escape and on a press outside it', async ({ page }) => {
		await page.goto('/', { waitUntil: 'networkidle' });
		const box = page.getByPlaceholder('Search sauces');
		const panel = page.getByRole('listbox', { name: 'Search results' });

		await box.fill(TEST_SAUCE.name);
		await expect(panel.getByText(TEST_SAUCE.name).first()).toBeVisible();

		await page.keyboard.press('Escape');
		await expect(panel).toBeHidden();

		await box.fill(TEST_SAUCE.name.slice(0, -1));
		await expect(panel).toBeVisible();

		await page.mouse.click(5, 400);
		await expect(panel).toBeHidden();
	});
});
