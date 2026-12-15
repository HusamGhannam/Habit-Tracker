import { fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '@/app/providers/AppProviders';
import { routes } from '@/app/router/routes';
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

describe('Phase 05 habit details, target management, lifecycle, archive, and ordering workflows', () => {
    beforeEach(() => {
        resetMockHabitsStore();
    });

    afterEach(() => {
        vi.restoreAllMocks();
        resetMockHabitsStore();
    });

    it('renders habit details workspace with current progress, dual streaks, lifetime stats, and recent activity links', async () => {
        renderRoute('/habits/1');

        expect(
            await screen.findByRole('heading', { name: 'Read books' }),
        ).toBeVisible();
        expect(screen.getByText('70%')).toBeVisible();
        expect(screen.getByText('3 pages remaining')).toBeVisible();
        expect(screen.getByText('8 days')).toBeVisible();
        expect(screen.getByText('3 days')).toBeVisible();

        expect(
            screen.getByRole('link', { name: 'View analytics' }),
        ).toHaveAttribute('href', '/analytics/habits/1');
        expect(
            screen.getByRole('link', { name: 'View all activity' }),
        ).toHaveAttribute('href', '/history?habit_id=1');

        // Recent activity entries render formatted amounts & notes
        expect(await screen.findByText('+7 pages')).toBeVisible();
        expect(
            screen.getByText('Morning chapter on feedback loops.'),
        ).toBeVisible();
    });

    it('renders multi-frequency historical streaks, overachievement 150%, and partial-period ineligibility explanations', async () => {
        // #3 Study backend: multi-frequency historical records
        const studyRender = renderRoute('/habits/3');
        expect(
            await screen.findByRole('heading', { name: 'Study backend' }),
        ).toBeVisible();
        expect(screen.getByText('21 days')).toBeVisible();
        expect(screen.getByText('14 days')).toBeVisible();
        expect(screen.getAllByText('6 weeks').length).toBeGreaterThanOrEqual(2);
        expect(screen.getByText('Not tracked yet')).toBeVisible();
        studyRender.unmount();

        // #5 Finish books: 150% exceeded with progressbar capped at 100
        const booksRender = renderRoute('/habits/5');
        expect(
            await screen.findByRole('heading', { name: 'Finish books' }),
        ).toBeVisible();
        expect(screen.getByText('150%')).toBeVisible();
        const bar = screen.getByRole('progressbar', {
            name: 'Finish books current period progress',
        });
        expect(bar).toHaveAttribute('aria-valuenow', '100');
        expect(bar).toHaveAttribute('aria-valuetext', '150% complete');
        booksRender.unmount();

        // #6 Hydration: initial partial period
        renderRoute('/habits/6');
        expect(
            await screen.findByRole('heading', { name: 'Hydration' }),
        ).toBeVisible();
        expect(
            screen.getByText(
                'Partial period · excluded from streaks and rates',
            ),
        ).toBeVisible();
        expect(
            await screen.findByText('Insufficient finished data'),
        ).toBeVisible();
    });

    it('handles invalid IDs, 404 not found, and network retry states cleanly', async () => {
        const invalidRender = renderRoute('/habits/not-a-number');
        expect(
            await screen.findByRole('heading', { name: 'Habit not found' }),
        ).toBeVisible();
        invalidRender.unmount();

        const missingRender = renderRoute('/habits/99999');
        expect(
            await screen.findByRole('heading', { name: 'Habit not found' }),
        ).toBeVisible();
        missingRender.unmount();

        renderRoute('/habits/1');
        expect(
            await screen.findByRole('heading', { name: 'Read books' }),
        ).toBeVisible();

        fireEvent.click(
            screen.getAllByRole('button', { name: 'Network error' })[0]!,
        );
        expect(
            await screen.findByRole('heading', {
                name: 'Unable to load habit',
            }),
        ).toBeVisible();
        fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
        expect(
            await screen.findByRole('heading', { name: 'Read books' }),
        ).toBeVisible();
    });

    it('schedules pending targets with decimal validation, frequency restart warning, pending replacement notice, and version conflict recovery', async () => {
        renderRoute('/habits/1?tab=targets');

        expect(
            await screen.findByRole('heading', { name: 'Read books' }),
        ).toBeVisible();
        expect(
            await screen.findByRole('heading', { name: 'Target timeline' }),
        ).toBeVisible();

        // Historical target is shown read-only in timeline
        expect(screen.getByText('5 pages · Daily')).toBeVisible();

        // Open Change target dialog
        const changeButtons = screen.getAllByRole('button', {
            name: 'Change target',
        });
        fireEvent.click(changeButtons[0]!);

        const dialog = await screen.findByRole('dialog', {
            name: 'Change target',
        });

        // Integer-only unit rejects decimals
        const amountInput = within(dialog).getByLabelText(/New target amount/i);
        fireEvent.change(amountInput, { target: { value: '12.5' } });
        fireEvent.click(
            within(dialog).getByRole('button', {
                name: 'Schedule target change',
            }),
        );
        expect(
            await within(dialog).findByText(
                'This measurement unit requires a whole number.',
            ),
        ).toBeVisible();

        // Switching frequency displays streak restart warning
        fireEvent.change(amountInput, { target: { value: '80' } });
        fireEvent.click(within(dialog).getByRole('button', { name: 'Weekly' }));
        expect(
            within(dialog).getByText(
                /Changing frequency from daily to weekly/i,
            ),
        ).toBeVisible();

        // Simulate 409 conflict first and preserve user input on reload
        fireEvent.click(
            screen.getByRole('button', { name: '409 Version conflict' }),
        );
        fireEvent.click(
            within(dialog).getByRole('button', {
                name: 'Schedule target change',
            }),
        );
        expect(
            await within(dialog).findByText('Habit updated in another session'),
        ).toBeVisible();

        fireEvent.click(
            within(dialog).getByRole('button', {
                name: 'Reload latest version',
            }),
        );
        expect(amountInput).toHaveValue('80');

        // Switch outcome back to Success and schedule cleanly
        fireEvent.click(screen.getByRole('button', { name: 'Success' }));
        fireEvent.click(
            within(dialog).getByRole('button', {
                name: 'Schedule target change',
            }),
        );

        expect(
            await screen.findByRole('heading', {
                name: 'Scheduled target change',
            }),
        ).toBeVisible();
        expect(screen.getAllByText('80 pages · Weekly').length).toBeGreaterThan(
            0,
        );

        // Opening again warns that saving replaces the existing scheduled change
        fireEvent.click(
            screen.getByRole('button', { name: 'Replace scheduled' }),
        );
        const replaceDialog = await screen.findByRole('dialog', {
            name: 'Change target',
        });
        expect(
            within(replaceDialog).getByText('Replaces scheduled target change'),
        ).toBeVisible();
    });

    it('archives an active habit cleanly and restores an archived habit from /habits/archived while keeping records intact', async () => {
        const detailsRender = renderRoute('/habits/1');
        expect(
            await screen.findByRole('heading', { name: 'Read books' }),
        ).toBeVisible();

        // Open Manage menu and choose Archive habit
        fireEvent.click(screen.getByRole('button', { name: 'Manage' }));
        fireEvent.click(
            await screen.findByRole('menuitem', { name: 'Archive habit' }),
        );

        const archiveDialog = await screen.findByRole('dialog', {
            name: 'Archive Read books?',
        });
        fireEvent.click(
            within(archiveDialog).getByRole('button', {
                name: 'Archive habit',
            }),
        );

        expect(await screen.findByText('This habit is archived')).toBeVisible();
        expect(screen.getByText('Current period paused')).toBeVisible();
        expect(
            screen.queryByRole('link', { name: 'Edit' }),
        ).not.toBeInTheDocument();
        detailsRender.unmount();

        // Verify Read books appears on /habits/archived alongside Sunset walk (#8) and Morning mobility (#9)
        const archivedRender = renderRoute('/habits/archived');
        expect(
            await screen.findByRole('article', { name: 'Read books' }),
        ).toBeVisible();
        const sunsetCard = screen.getByRole('article', {
            name: 'Sunset walk',
        });
        expect(sunsetCard).toBeVisible();

        // Restore Sunset walk
        fireEvent.click(
            within(sunsetCard).getByRole('button', { name: 'Restore' }),
        );
        const restoreDialog = await screen.findByRole('dialog', {
            name: 'Restore Sunset walk?',
        });
        fireEvent.click(
            within(restoreDialog).getByRole('button', {
                name: 'Restore habit',
            }),
        );

        expect(
            await screen.findByRole('article', { name: 'Read books' }),
        ).toBeVisible();
        expect(
            screen.queryByRole('article', { name: 'Sunset walk' }),
        ).not.toBeInTheDocument();
        archivedRender.unmount();

        // Restored Sunset walk appears on Dashboard, and Read books does not
        renderRoute('/habits');
        expect(
            await screen.findByRole('article', { name: 'Sunset walk' }),
        ).toBeVisible();
        expect(
            screen.queryByRole('article', { name: 'Read books' }),
        ).not.toBeInTheDocument();
    });

    it('reorders active habits via keyboard/button controls and updates dashboard order', async () => {
        renderRoute('/habits');
        expect(
            await screen.findByRole('article', { name: 'Read books' }),
        ).toBeVisible();

        fireEvent.click(screen.getByRole('button', { name: 'Reorder habits' }));
        const dialog = await screen.findByRole('dialog', {
            name: 'Reorder active habits',
        });

        const moveExerciseUp = await within(dialog).findByRole('button', {
            name: 'Move Exercise up',
        });
        fireEvent.click(moveExerciseUp);

        fireEvent.click(
            within(dialog).getByRole('button', { name: 'Save order' }),
        );

        await screen.findByText('Saved dashboard habit order.');

        // Dashboard grid cards now have Exercise before Read books
        const cards = screen.getAllByRole('article');
        const names = cards.map((card) => card.getAttribute('aria-label'));
        expect(names.indexOf('Exercise')).toBeLessThan(
            names.indexOf('Read books'),
        );
    });
});
