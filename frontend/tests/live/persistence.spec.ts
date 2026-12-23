import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

test('a completed habit survives reload and a new Laravel session', async ({
    page,
}) => {
    test.setTimeout(60000);
    const email = `live-${randomUUID()}@example.test`;
    const password = randomUUID();
    const text = (name: string) => page.getByText(name, { exact: true });
    const input = (name: string) => page.locator(`input[name="${name}"]`);
    const submit = async (label: string, path: string, status: number) => {
        const response = page.waitForResponse(
            (r) =>
                r.request().method() === 'POST' &&
                r.url().endsWith('/api/v1/' + path),
        );
        await page.getByRole('button', { name: label, exact: true }).click();
        const result = await response;
        expect(result.status()).toBe(status);
        expect(
            Boolean(await result.request().headerValue('x-xsrf-token')),
        ).toBe(true);
    };

    await page.goto('/register');
    await input('name').fill('Live Tester');
    await input('email').fill(email);
    await input('password').fill(password);
    await input('password_confirmation').fill(password);
    await submit('Create account', 'auth/register', 201);
    await text('Create your first habit').click();
    await input('name').fill('Read daily');
    await page
        .locator('select')
        .first()
        .selectOption({ label: 'Pages — whole numbers' });
    await input('targetAmount').fill('3');
    expect(
        await page.evaluate(
            () =>
                document.documentElement.scrollWidth <=
                document.documentElement.clientWidth,
        ),
    ).toBe(true);
    await submit('Create habit', 'habits', 201);
    await page
        .getByRole('button', { name: 'Log activity for Read daily' })
        .click();
    await input('amount').fill('3');
    await page
        .getByRole('button', { name: 'Log activity', exact: true })
        .click();
    await expect(text('Logged +3 pages')).toBeVisible();
    await page.reload();
    await expect(text('1 of 1 target achieved')).toBeVisible();
    await page.getByRole('link', { name: 'Settings', exact: true }).click();
    await text('Sign out').click();
    await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Sign out' })
        .click();
    await expect(page.locator('#login-email')).toBeVisible();
    expect(
        (
            await page.request.get('/api/v1/me', {
                headers: { Accept: 'application/json' },
            })
        ).status(),
    ).toBe(401);
    await page.locator('#login-email').fill(email);
    await page.locator('#login-password').fill(password);
    await submit('Sign in', 'auth/login', 200);
    await page.getByRole('link', { name: 'Habits', exact: true }).click();
    await expect(text('3 / 3 pages')).toBeVisible();
    await page.getByRole('link', { name: 'History', exact: true }).click();
    await expect(text('+3 pages')).toBeVisible();
});
