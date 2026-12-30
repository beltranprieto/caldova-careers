import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Derive the expected posting count from the job content collection so this
// assertion stays correct as roles are added or removed.
const jobsDir = fileURLToPath(new URL('../src/content/jobs', import.meta.url));
const expectedRoleCount = readdirSync(jobsDir).filter((f) => f.endsWith('.md')).length;

test.describe('Open roles listing', () => {
    test('shows the roles grid with all postings', async ({ page }) => {
        await page.goto('/');
        await expect(
            page.getByRole('heading', { name: 'Open roles', exact: true }),
        ).toBeVisible();

        const grid = page.getByTestId('roles-grid');
        await expect(grid).toBeVisible();
        await expect(page.getByTestId('role-card')).toHaveCount(expectedRoleCount);
    });

    test('links through to a role detail page', async ({ page }) => {
        await page.goto('/');
        const firstCard = page.getByTestId('role-card').first();
        const title = await firstCard.getByTestId('role-title').textContent();
        await firstCard.click();
        await expect(page.getByTestId('role-detail-title')).toHaveText(title!.trim());
        await expect(page.getByTestId('apply-form')).toBeVisible();
    });

    test('filters roles independently and resets the listing', async ({ page }) => {
        await page.goto('/');
        const visibleCards = page.locator('[data-testid="role-card"]:visible');

        await test.step('filter by department', async () => {
            await page.getByTestId('department-filter').selectOption('Technology');
            await expect(visibleCards).toHaveCount(2);
            await expect(
                visibleCards.filter({ hasText: 'Technology' }),
            ).toHaveCount(2);
        });

        await test.step('reset department filtering', async () => {
            await page.getByTestId('filter-reset').click();
            await expect(visibleCards).toHaveCount(expectedRoleCount);
        });

        await test.step('filter by location', async () => {
            await page.getByTestId('location-filter').selectOption('Vancouver, Canada');
            await expect(visibleCards).toHaveCount(2);
        });

        await test.step('reset location filtering', async () => {
            await page.getByTestId('filter-reset').click();
            await expect(visibleCards).toHaveCount(expectedRoleCount);
        });
    });

    test('combines filters with OR semantics and shows empty results', async ({ page }) => {
        await page.goto('/');
        const visibleCards = page.locator('[data-testid="role-card"]:visible');

        await test.step('combine department and location', async () => {
            await page.getByTestId('department-filter').selectOption('Technology');
            await page.getByTestId('location-filter').selectOption('Vancouver, Canada');
            await expect(visibleCards).toHaveCount(4);
        });

        await test.step('show an empty state for unknown filter values', async () => {
            await page.getByTestId('department-filter').evaluate((select: HTMLSelectElement) => {
                select.add(new Option('Unknown department', 'Unknown department'));
                select.value = 'Unknown department';
                select.dispatchEvent(new Event('change', { bubbles: true }));
            });
            await page.getByTestId('location-filter').evaluate((select: HTMLSelectElement) => {
                select.add(new Option('Unknown location', 'Unknown location'));
                select.value = 'Unknown location';
                select.dispatchEvent(new Event('change', { bubbles: true }));
            });

            await expect(page.getByTestId('empty-state')).toBeVisible();
            await expect(page.getByTestId('empty-state-text')).toContainText(
                'No roles match these filters',
            );
            await expect(page.getByTestId('roles-grid')).toBeHidden();
        });

        await test.step('reset restores all roles', async () => {
            await page.getByTestId('filter-reset').click();
            await expect(visibleCards).toHaveCount(expectedRoleCount);
            await expect(page.getByTestId('empty-state')).toBeHidden();
        });
    });

    for (const { title, location } of [
        { title: 'Senior Frontend Engineer', location: 'Remote (US & Canada)' },
        { title: 'Financial Analyst', location: 'Woodinville, WA, USA' },
    ]) {
        test(`shows ${title} location on the card and detail page`, async ({ page }) => {
            await page.goto('/');
            const card = page.getByTestId('role-card').filter({
                has: page.getByRole('heading', { name: title, exact: true }),
            });

            await expect(card).toBeVisible();
            await expect(card.getByTestId('role-location')).toHaveText(location);
            await card.click();
            await expect(page.getByText(location, { exact: true })).toBeVisible();
        });
    }

    test('has no automatically detectable accessibility violations', async ({ page }) => {
        await page.goto('/');
        const results = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa'])
            .analyze();
        expect(results.violations).toEqual([]);
    });
});
