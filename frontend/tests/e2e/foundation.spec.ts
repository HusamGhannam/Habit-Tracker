import { expect, test } from '@playwright/test';

test('the production build loads and navigates without browser errors', async ({
    page,
}) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await page.getByRole('link', { name: 'Reset password' }).click();
    await expect(page).toHaveURL(/\/forgot-password$/);
    await expect(
        page.getByRole('heading', { name: 'Password recovery' }),
    ).toBeVisible();
    expect(errors).toEqual([]);
});

test('direct routes stay private placeholders and the manifest ships without worker registration', async ({
    page,
}) => {
    const apiRequests: string[] = [];
    page.on('request', (request) => {
        if (new URL(request.url()).pathname.startsWith('/api/'))
            apiRequests.push(request.url());
    });
    await page.goto('/habits/42');
    await expect(
        page.getByRole('heading', { name: 'Habit details' }),
    ).toBeVisible();
    await expect(
        page.getByText('This screen will require a verified account session.'),
    ).toBeVisible();
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
        'href',
        /manifest\.webmanifest$/,
    );
    const manifest = await page.request.get('/manifest.webmanifest');
    expect(manifest.ok()).toBe(true);
    expect(await manifest.json()).toMatchObject({
        start_url: '/habits',
        display: 'standalone',
    });
    expect(
        await page.evaluate(
            async () =>
                (await navigator.serviceWorker.getRegistrations()).length,
        ),
    ).toBe(0);
    expect(apiRequests).toEqual([]);
});
