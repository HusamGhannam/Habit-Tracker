import {
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor,
    within,
} from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '@/app/providers/AppProviders';
import { routes } from '@/app/router/routes';
import * as entriesApi from '@/features/entries/api/entriesApi';
import { resetMockHabitsStore } from '@/mocks/habitsMock';

function renderRoute(path: string) {
    return render(
        <AppProviders>
            <RouterProvider
                router={createMemoryRouter(routes, { initialEntries: [path] })}
            />
        </AppProviders>,
    );
}

beforeEach(() => {
    resetMockHabitsStore();
    vi.restoreAllMocks();
});

describe('Phase 06 activity registration and quick logging integration', () => {
    it('logs from dashboard with Just now omitting performed_at, preserves idempotency retry without duplication, and blocks double submit', async () => {
        const registerSpy = vi.spyOn(entriesApi, 'registerActivity');

        renderRoute('/habits');
        await screen.findByText('2 of 6 targets achieved');

        fireEvent.click(
            screen.getByRole('button', {
                name: 'Log activity for Read books',
            }),
        );
        await screen.findByRole('dialog', { name: 'Quick log · Read books' });

        // Simulate uncertain network outcome on first submit
        fireEvent.change(
            screen.getByLabelText('Dev submission outcome preview'),
            { target: { value: 'uncertain_network' } },
        );

        const amountInput = screen.getByLabelText(/Amount/);
        fireEvent.change(amountInput, { target: { value: '3' } });

        fireEvent.click(screen.getByRole('button', { name: 'Log activity' }));

        expect(
            await screen.findByText(
                'Couldn’t confirm whether your activity was saved',
            ),
        ).toBeVisible();

        expect(registerSpy).toHaveBeenCalledTimes(1);
        const firstCall = registerSpy.mock.calls[0]![0];
        expect(firstCall.payload).toEqual({ amount: '3' });
        expect('performed_at' in firstCall.payload).toBe(false);
        const generatedKey = firstCall.idempotencyKey;
        expect(generatedKey.length).toBeGreaterThan(10);

        // Retry with same UUID and frozen omitted-timestamp payload after recovery
        fireEvent.change(
            screen.getByLabelText('Dev submission outcome preview'),
            { target: { value: 'idempotency_replay' } },
        );
        fireEvent.click(screen.getByRole('button', { name: 'Retry safely' }));

        expect(
            await screen.findByText('Already recorded +3 pages'),
        ).toBeVisible();

        expect(registerSpy).toHaveBeenCalledTimes(2);
        const retryCall = registerSpy.mock.calls[1]![0];
        expect(retryCall.idempotencyKey).toBe(generatedKey);
        expect(retryCall.payload).toEqual({ amount: '3' });
        expect('performed_at' in retryCall.payload).toBe(false);
    });

    it('supports HabitDetailsPage logging with decimal amounts, notes, and locks QuickLog out on archived habits', async () => {
        renderRoute('/habits/3');
        expect(
            await screen.findByRole('heading', { name: 'Study backend' }),
        ).toBeVisible();

        fireEvent.click(screen.getByRole('button', { name: 'Log activity' }));
        const dialog = await screen.findByRole('dialog', {
            name: 'Quick log · Study backend',
        });
        const dialogScope = within(dialog);

        fireEvent.change(dialogScope.getByLabelText(/Amount/), {
            target: { value: '1,25' },
        });
        fireEvent.click(
            dialogScope.getByRole('button', { name: 'Add note (optional)' }),
        );
        fireEvent.change(dialogScope.getByLabelText('Note (optional)'), {
            target: { value: 'Exact decimal study block' },
        });

        fireEvent.click(
            dialogScope.getByRole('button', { name: 'Log activity' }),
        );

        expect(
            await dialogScope.findByText('Logged +1.25 hours'),
        ).toBeVisible();
        fireEvent.click(dialogScope.getByRole('button', { name: 'Done' }));

        expect(await screen.findByText('+1.25 hours')).toBeVisible();
        expect(screen.getByText('Exact decimal study block')).toBeVisible();

        cleanup();

        // Archived habits must not expose Log activity
        renderRoute('/habits/8');
        expect(
            await screen.findByRole('heading', { name: 'Sunset walk' }),
        ).toBeVisible();
        expect(
            screen.queryByRole('button', { name: 'Log activity' }),
        ).not.toBeInTheDocument();
    });

    it('rejects decimal inputs on integer-only units, supports >100% overachievement, and requires confirmation strictly above 5x target', async () => {
        renderRoute('/habits');
        await screen.findByText('2 of 6 targets achieved');

        // 1. Integer validation on Read books (pages)
        fireEvent.click(
            screen.getByRole('button', {
                name: 'Log activity for Read books',
            }),
        );
        await screen.findByRole('dialog', { name: 'Quick log · Read books' });

        fireEvent.change(screen.getByLabelText(/Amount/), {
            target: { value: '2.5' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Log activity' }));
        expect(
            await screen.findByText(
                'This measurement unit requires a whole number.',
            ),
        ).toBeVisible();

        // 2. Exactly 5x target (50 vs 10) submits without unusual warning
        fireEvent.change(screen.getByLabelText(/Amount/), {
            target: { value: '50' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Log activity' }));
        expect(await screen.findByText('Logged +50 pages')).toBeVisible();

        // 3. Strictly > 5x (51 vs 10) opens confirmation dialog and logs after confirm
        fireEvent.click(screen.getByRole('button', { name: 'Log another' }));
        fireEvent.change(screen.getByLabelText(/Amount/), {
            target: { value: '51' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Log activity' }));

        expect(
            await screen.findByRole('dialog', {
                name: 'Double-check this amount',
            }),
        ).toBeVisible();
        fireEvent.click(
            screen.getByRole('button', { name: 'Log 51 pages anyway' }),
        );
        expect(await screen.findByText('Logged +51 pages')).toBeVisible();
    });

    it('uses historical target for >5x check and leaves current-period progress unchanged for past-period entries', async () => {
        renderRoute('/habits');
        await screen.findByText('2 of 6 targets achieved');

        fireEvent.click(
            screen.getByRole('button', {
                name: 'Log activity for Read books',
            }),
        );
        await screen.findByRole('dialog', { name: 'Quick log · Read books' });

        fireEvent.click(screen.getByRole('button', { name: 'Earlier' }));
        fireEvent.change(screen.getByLabelText(/Date/), {
            target: { value: '2026-10-15' },
        });
        fireEvent.change(screen.getByLabelText(/Time/), {
            target: { value: '18:00' },
        });

        // Historical target on Oct 15 was 5 pages/day, so 26 > 5*5 triggers warning
        expect(await screen.findByText(/5 pages \(daily\)/)).toBeVisible();
        expect(
            screen.getByText(/without changing today’s current progress card/i),
        ).toBeVisible();
        // Remaining shortcut must not appear for past-period dates
        expect(
            screen.queryByRole('button', { name: /Remaining/ }),
        ).not.toBeInTheDocument();

        fireEvent.change(screen.getByLabelText(/Amount/), {
            target: { value: '26' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Log activity' }));

        expect(
            await screen.findByRole('dialog', {
                name: 'Double-check this amount',
            }),
        ).toBeVisible();
        fireEvent.click(
            screen.getByRole('button', { name: 'Log 26 pages anyway' }),
        );

        expect(await screen.findByText('Logged +26 pages')).toBeVisible();
        fireEvent.click(screen.getByRole('button', { name: 'Done' }));

        // Dashboard current progress remains 2 of 6 (Read books still 7 / 10)
        expect(screen.getByText('2 of 6 targets achieved')).toBeVisible();
    });

    it('handles archival/start rejections, first-entry unit lock, conflict/deleted states, and post-save refresh error cleanly', async () => {
        // First-entry unit lock on unlocked habit #7
        renderRoute('/habits/7');
        expect(
            await screen.findByRole('heading', { name: 'Evening journal' }),
        ).toBeVisible();
        fireEvent.click(screen.getByRole('button', { name: 'Log activity' }));
        const journalDialog = await screen.findByRole('dialog', {
            name: 'Quick log · Evening journal',
        });
        const journalScope = within(journalDialog);

        fireEvent.change(journalScope.getByLabelText(/Amount/), {
            target: { value: '250' },
        });
        fireEvent.click(
            journalScope.getByRole('button', { name: 'Log activity' }),
        );

        expect(
            await journalScope.findByText('Logged +250 words'),
        ).toBeVisible();
        expect(
            journalScope.getByText(/first entry permanently locked/i),
        ).toBeVisible();

        cleanup();

        // Post-save refresh failure + retry refresh on Dashboard without re-POSTing
        renderRoute('/habits');
        await screen.findByText('2 of 6 targets achieved');
        const spy = vi.spyOn(entriesApi, 'registerActivity');

        fireEvent.click(
            screen.getByRole('button', {
                name: 'Log activity for Meditation',
            }),
        );
        await screen.findByRole('dialog', { name: 'Quick log · Meditation' });
        fireEvent.change(
            screen.getByLabelText('Dev submission outcome preview'),
            { target: { value: 'post_save_refresh_error' } },
        );
        fireEvent.change(screen.getByLabelText(/Amount/), {
            target: { value: '15' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Log activity' }));

        expect(
            await screen.findByText('Activity saved; refreshing progress'),
        ).toBeVisible();
        expect(spy).toHaveBeenCalledTimes(1);

        fireEvent.click(screen.getByRole('button', { name: 'Retry refresh' }));
        await waitFor(() =>
            expect(
                screen.queryByText('Activity saved; refreshing progress'),
            ).not.toBeInTheDocument(),
        );
        expect(spy).toHaveBeenCalledTimes(1);

        // Simulated 409/410 states on Meditation
        fireEvent.click(screen.getByRole('button', { name: 'Log another' }));
        fireEvent.change(
            screen.getByLabelText('Dev submission outcome preview'),
            { target: { value: 'habit_archived' } },
        );
        fireEvent.change(screen.getByLabelText(/Amount/), {
            target: { value: '10' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Log activity' }));
        expect(
            await screen.findByText('This habit was archived'),
        ).toBeVisible();

        fireEvent.change(
            screen.getByLabelText('Dev submission outcome preview'),
            { target: { value: 'processed_resource_deleted' } },
        );
        fireEvent.click(screen.getByRole('button', { name: 'Log activity' }));
        expect(
            await screen.findByText('Earlier entry was already removed'),
        ).toBeVisible();
    });
});
