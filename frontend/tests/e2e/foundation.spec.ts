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

    await page.route('**/api/v1/me', (route) =>
        route.fulfill({ status: 401, json: { message: 'Unauthenticated.' } }),
    );
    const session = page.waitForRequest('**/api/v1/me');
    await page.goto('/habits/42?tab=history');
    // Sanctum needs the first-party origin, but private paths and queries must stay local.
    expect(await (await session).headerValue('referer')).toBe(
        new URL('/', page.url()).href,
    );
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

test('login sends the Sanctum cookie and XSRF header through the same origin', async ({
    page,
}) => {
    await page.route('**/api/v1/me', (route) =>
        route.fulfill({ status: 401, json: { message: 'Unauthenticated.' } }),
    );
    await page.route('**/sanctum/csrf-cookie', (route) =>
        route.fulfill({
            status: 204,
            headers: {
                'Set-Cookie': 'XSRF-TOKEN=test%3D; Path=/; SameSite=Lax',
            },
        }),
    );
    await page.route('**/api/v1/auth/login', (route) =>
        route.fulfill({ status: 422, json: { message: 'Invalid login.' } }),
    );
    await page.goto('/login');
    await page.locator('#login-email').fill('tester@example.com');
    await page.locator('#login-password').fill('example-input');
    const login = page.waitForRequest('**/api/v1/auth/login');
    await page.getByRole('button', { name: 'Sign in' }).click();
    const request = await login;
    expect(await request.headerValue('x-xsrf-token')).toBe('test=');
    expect(await request.headerValue('cookie')).toContain('XSRF-TOKEN=test%3D');
});
