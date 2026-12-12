import { expect, test } from '@playwright/test';

test('the production build boots on /login and navigates across auth recovery screens without errors', async ({
    page,
}) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));

    await page.goto('/');
    await expect(page).toHaveURL(/\/login$/);
    await expect(
        page.getByRole('heading', { name: 'Welcome back.' }),
    ).toBeVisible();

    await page.getByRole('link', { name: 'Forgot password?' }).click();
    await expect(page).toHaveURL(/\/forgot-password$/);
    await expect(
        page.getByRole('heading', { name: 'Reset your password.' }),
    ).toBeVisible();

    await page.getByRole('link', { name: 'Back to sign in' }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.getByRole('link', { name: 'Create account' }).click();
    await expect(page).toHaveURL(/\/register$/);
    await expect(
        page.getByRole('heading', { name: 'Start growing.' }),
    ).toBeVisible();

    expect(errors).toEqual([]);
});

test('protected routes fail closed without a verified session and manifest includes icons', async ({
    page,
}) => {
    const habitApiRequests: string[] = [];
    page.on('request', (request) => {
        const pathname = new URL(request.url()).pathname;
        if (pathname.startsWith('/api/v1/habits')) {
            habitApiRequests.push(request.url());
        }
    });

    await page.goto('/habits/42');
    // Without a live Laravel session, /me fails verification or redirects to /login — protected habit content never renders
    await expect(
        page.getByRole('heading', {
            name: /Welcome back\.|Unable to verify your session/,
        }),
    ).toBeVisible();
    expect(habitApiRequests).toEqual([]);

    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
        'href',
        /manifest\.webmanifest$/,
    );
    const manifest = await page.request.get('/manifest.webmanifest');
    expect(manifest.ok()).toBe(true);
    expect(await manifest.json()).toMatchObject({
        name: 'Small Steps',
        start_url: '/habits',
        display: 'standalone',
        icons: expect.arrayContaining([
            expect.objectContaining({ sizes: '192x192', type: 'image/png' }),
            expect.objectContaining({ sizes: '512x512', type: 'image/png' }),
        ]),
    });
});
