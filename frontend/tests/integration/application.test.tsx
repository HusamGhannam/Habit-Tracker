import { useQueryClient } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppProviders } from '@/app/providers/AppProviders';
import { routes } from '@/app/router/routes';
import { resetMockHabitsStore } from '@/mocks/habitsMock';

beforeEach(() => {
    resetMockHabitsStore();
});

function renderRoute(path: string) {
    return render(
        <AppProviders>
            <RouterProvider
                router={createMemoryRouter(routes, { initialEntries: [path] })}
            />
        </AppProviders>,
    );
}

describe('Phase 03 main dashboard, signature HabitCard, and shell integration', () => {
    it('initializes TanStack Query with automatic mutation retries disabled', () => {
        function QueryProbe() {
            const client = useQueryClient();
            return (
                <output aria-label="Mutation retries">
                    {String(client.getDefaultOptions().mutations?.retry)}
                </output>
            );
        }

        render(
            <AppProviders>
                <QueryProbe />
            </AppProviders>,
        );

        expect(
            screen.getByRole('status', { name: 'Mutation retries' }),
        ).toHaveTextContent('false');
    });

    it('renders populated dashboard with overall summary, 6 signature habit cards, uncapped 150%, and partial period notice', async () => {
        renderRoute('/');

        expect(
            await screen.findByText('2 of 6 targets achieved'),
        ).toBeVisible();
        expect(
            screen.getByRole('progressbar', {
                name: 'Overall habit progress',
            }),
        ).toHaveAttribute('aria-valuetext', '65%');

        expect(
            screen.getByRole('article', { name: 'Read books' }),
        ).toBeVisible();
        expect(screen.getByRole('article', { name: 'Exercise' })).toBeVisible();
        expect(
            screen.getByRole('article', { name: 'Study backend' }),
        ).toBeVisible();
        expect(
            screen.getByRole('article', { name: 'Meditation' }),
        ).toBeVisible();
        expect(
            screen.getByRole('article', { name: 'Finish books' }),
        ).toBeVisible();
        expect(
            screen.getByRole('article', { name: 'Hydration' }),
        ).toBeVisible();

        // Uncapped display percentage (150%) while progressbar fill caps at 100%
        expect(screen.getByText('150%')).toBeVisible();
        const finishProgress = screen.getByRole('progressbar', {
            name: 'Finish books progress',
        });
        expect(finishProgress).toHaveAttribute('aria-valuenow', '100');
        expect(finishProgress).toHaveAttribute(
            'aria-valuetext',
            '150% complete',
        );

        // Partial ineligible period note
        expect(
            screen.getByText('Partial period · not counted in streaks'),
        ).toBeVisible();
    });

    it('filters habits by frequency and completion while keeping overall summary unchanged', async () => {
        renderRoute('/habits');
        await screen.findByText('2 of 6 targets achieved');

        fireEvent.click(screen.getByRole('button', { name: 'Weekly' }));

        expect(
            await screen.findByRole('article', { name: 'Exercise' }),
        ).toBeVisible();
        expect(
            screen.getByRole('article', { name: 'Study backend' }),
        ).toBeVisible();
        expect(
            screen.queryByRole('article', { name: 'Read books' }),
        ).not.toBeInTheDocument();
        expect(screen.getByText('2 of 6 targets achieved')).toBeVisible();
        expect(
            screen.getByText('Summary reflects all 6 active habits'),
        ).toBeVisible();

        // Combine with Completed to isolate Study backend
        fireEvent.click(screen.getByRole('button', { name: 'Completed' }));
        expect(
            await screen.findByRole('article', { name: 'Study backend' }),
        ).toBeVisible();
        expect(
            screen.queryByRole('article', { name: 'Exercise' }),
        ).not.toBeInTheDocument();

        // Monthly + Incomplete yields filtered empty state with Clear filters
        fireEvent.click(screen.getByRole('button', { name: 'Monthly' }));
        fireEvent.click(screen.getByRole('button', { name: 'Incomplete' }));
        expect(
            await screen.findByRole('heading', {
                name: 'No habits match your current filters',
            }),
        ).toBeVisible();

        fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
        expect(
            await screen.findByRole('article', { name: 'Read books' }),
        ).toBeVisible();
    });

    it('opens quick-log sheet without navigating to details and updates live dashboard progress', async () => {
        renderRoute('/habits');
        await screen.findByText('2 of 6 targets achieved');

        fireEvent.click(
            screen.getByRole('button', {
                name: 'Log activity for Read books',
            }),
        );

        expect(
            await screen.findByRole('dialog', {
                name: 'Quick log · Read books',
            }),
        ).toBeVisible();
        expect(
            screen.queryByRole('heading', { level: 1, name: 'Read books' }),
        ).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Remaining (3)' }));
        fireEvent.click(screen.getByRole('button', { name: 'Log activity' }));

        expect(await screen.findByText('Logged +3 pages')).toBeVisible();
        expect(
            await screen.findByText('3 of 6 targets achieved'),
        ).toBeVisible();
        expect(
            screen.getByRole('progressbar', {
                name: 'Overall habit progress',
            }),
        ).toHaveAttribute('aria-valuetext', '70%');
    });

    it('navigates cleanly from a HabitCard to its detail page and across primary shell sections', async () => {
        renderRoute('/habits');
        await screen.findByText('2 of 6 targets achieved');

        fireEvent.click(screen.getByRole('link', { name: 'Read books' }));
        expect(
            await screen.findByRole('heading', { name: 'Read books' }),
        ).toBeVisible();
        expect(
            screen.getAllByRole('link', { name: 'Habits' })[0],
        ).toHaveAttribute('aria-current', 'page');

        fireEvent.click(screen.getAllByRole('link', { name: 'History' })[0]!);
        expect(
            await screen.findByRole('heading', { name: 'Activity history' }),
        ).toBeVisible();

        fireEvent.click(screen.getAllByRole('link', { name: 'Analytics' })[0]!);
        expect(
            await screen.findByRole('heading', { name: 'Your progress' }),
        ).toBeVisible();
    });

    it('supports dev preview scenarios for loading, new user empty, archived, and error states', async () => {
        renderRoute('/habits');
        await screen.findByText('2 of 6 targets achieved');

        fireEvent.click(screen.getByRole('button', { name: 'Loading' }));
        expect(screen.getByLabelText('Loading dashboard')).toHaveAttribute(
            'aria-busy',
            'true',
        );

        fireEvent.click(screen.getByRole('button', { name: 'New user' }));
        expect(
            await screen.findByRole('heading', {
                name: 'Every great habit begins with one small step.',
            }),
        ).toBeVisible();

        fireEvent.click(screen.getByRole('button', { name: 'All archived' }));
        expect(
            await screen.findByRole('heading', {
                name: 'All your habits are archived',
            }),
        ).toBeVisible();

        fireEvent.click(screen.getByRole('button', { name: 'Network error' }));
        expect(
            await screen.findByRole('heading', { name: 'Connection issue' }),
        ).toBeVisible();

        fireEvent.click(
            screen.getByRole('button', { name: 'Session expired' }),
        );
        expect(
            await screen.findByRole('heading', {
                name: 'Your session has expired',
            }),
        ).toBeVisible();
    });

    it('hides navigation on AuthLayout and FocusedWorkflowLayout and renders NotFoundPage', async () => {
        renderRoute('/login');
        expect(
            await screen.findByRole('heading', { name: 'Welcome back.' }),
        ).toBeVisible();
        expect(
            screen.queryByRole('navigation', { name: 'Primary' }),
        ).not.toBeInTheDocument();

        renderRoute('/habits/new');
        expect(
            await screen.findByRole('heading', {
                name: 'Start something good.',
            }),
        ).toBeVisible();
        expect(
            screen.queryByRole('navigation', { name: 'Primary' }),
        ).not.toBeInTheDocument();

        renderRoute('/unknown-route');
        expect(
            await screen.findByRole('heading', { name: 'Page not found' }),
        ).toBeVisible();
    });
});
