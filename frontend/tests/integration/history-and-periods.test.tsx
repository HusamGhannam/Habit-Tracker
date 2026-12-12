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

describe('Phase 07 activity history, corrections, and period history integration', () => {
    it('renders chronological tracking-timezone date groups, handles cursor pagination without collapsing identical entries, and supports all filters', async () => {
        renderRoute('/history');

        expect(
            await screen.findByRole('heading', { name: 'Activity history' }),
        ).toBeVisible();

        // Today & Yesterday headings + UTC/NY Dec 8 boundary (#5002 -> Dec 8 22:30 EST)
        expect(
            await screen.findByRole('heading', { name: 'Today' }),
        ).toBeVisible();
        expect(
            screen.getByRole('heading', { name: 'Yesterday' }),
        ).toBeVisible();

        // Load all remaining pages sequentially so older Nov/Oct and Dec 6 identical entries appear
        fireEvent.click(
            screen.getByRole('button', { name: 'Load more activities' }),
        );

        // Two identical legitimate Meditation entries on Dec 6 MUST BOTH appear
        await waitFor(() => {
            const buttons = screen.getAllByRole('button', {
                name: /Inspect Meditation entry \+10 minutes at 7:15 AM/,
            });
            expect(buttons).toHaveLength(2);
        });

        fireEvent.click(
            screen.getByRole('button', { name: 'Load more activities' }),
        );

        // Archived habit #8 (Sunset walk) appears by default when include_archived=true
        await waitFor(() => {
            expect(
                screen.getAllByRole('button', {
                    name: /Inspect Sunset walk entry/,
                }).length,
            ).toBeGreaterThanOrEqual(1);
        });

        // Toggle off Include archived habits -> hides Sunset walk entries
        const includeArchivedSwitch = screen.getByLabelText(
            /Include archived habits/,
        );
        fireEvent.click(includeArchivedSwitch);
        await waitFor(() => {
            expect(
                screen.queryByRole('button', {
                    name: /Inspect Sunset walk entry/,
                }),
            ).not.toBeInTheDocument();
        });

        // Switch sort to Oldest first -> Oct 31 entry appears cleanly at the top
        fireEvent.click(screen.getByRole('button', { name: 'Oldest first' }));
        expect(
            await screen.findByText('Completed earlier 5-page target.'),
        ).toBeVisible();

        // Test Custom date range validation rejecting invalid end < start
        fireEvent.click(screen.getByRole('button', { name: 'Custom range' }));
        fireEvent.change(screen.getByLabelText('From'), {
            target: { value: '2026-12-09' },
        });
        fireEvent.change(screen.getByLabelText('To'), {
            target: { value: '2026-12-01' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Apply range' }));
        expect(
            await screen.findByText(
                'The end date must be on or after the start date.',
            ),
        ).toBeVisible();

        // Valid custom range with no matching activity shows filtered empty state & Clear filters
        fireEvent.change(screen.getByLabelText('From'), {
            target: { value: '2025-01-01' },
        });
        fireEvent.change(screen.getByLabelText('To'), {
            target: { value: '2025-01-05' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Apply range' }));

        expect(
            await screen.findByRole('heading', {
                name: 'No activities match your filters',
            }),
        ).toBeVisible();

        fireEvent.click(
            screen.getAllByRole('button', { name: 'Clear filters' })[0]!,
        );
        expect(
            await screen.findByRole('heading', { name: 'Today' }),
        ).toBeVisible();
    });

    it('inspects entry details separating performed vs audit timestamps, edits amount/date across groups with >5x check, and handles 409 conflicts and uncertain updates', async () => {
        const updateSpy = vi.spyOn(entriesApi, 'updateEntry');

        renderRoute('/history?habit_id=1');
        expect(
            await screen.findByRole('heading', { name: 'Today' }),
        ).toBeVisible();

        // Click Dec 9 Read books +7 pages entry
        fireEvent.click(
            screen.getByRole('button', {
                name: /Inspect Read books entry \+7 pages/,
            }),
        );

        const detailsSheet = await screen.findByRole('dialog', {
            name: 'Activity details',
        });
        const detailsScope = within(detailsSheet);
        expect(detailsScope.getByText('+7')).toBeVisible();
        expect(
            detailsScope.getByText('Performed at (tracking timezone)'),
        ).toBeVisible();
        expect(detailsScope.getByText('Recorded at')).toBeVisible();

        fireEvent.click(
            detailsScope.getByRole('button', { name: 'Edit activity' }),
        );

        const editSheet = await screen.findByRole('dialog', {
            name: 'Edit activity',
        });
        const editScope = within(editSheet);
        expect(
            editScope.getByText(
                /Habit and unit cannot be changed after an activity is recorded/,
            ),
        ).toBeVisible();

        // Trigger >5x confirmation when entering 60 (> 5 x 10 pages target)
        fireEvent.change(editScope.getByLabelText(/Amount/), {
            target: { value: '60' },
        });
        fireEvent.click(
            editScope.getByRole('button', { name: 'Save changes' }),
        );

        const confirmLargeDialog = await screen.findByRole('dialog', {
            name: 'Double-check this amount',
        });
        expect(
            within(confirmLargeDialog).getByRole('button', {
                name: 'Save 60 pages anyway',
            }),
        ).toBeVisible();
        fireEvent.click(
            within(confirmLargeDialog).getByRole('button', {
                name: 'Edit amount',
            }),
        );

        // Simulate 409 VERSION_CONFLICT and inspect comparison diff
        fireEvent.change(editScope.getByLabelText(/Amount/), {
            target: { value: '9' },
        });
        fireEvent.change(editScope.getByLabelText('Dev edit outcome preview'), {
            target: { value: 'version_conflict' },
        });
        fireEvent.click(
            editScope.getByRole('button', { name: 'Save changes' }),
        );

        const conflictDialog = await screen.findByRole('dialog', {
            name: 'Activity changed elsewhere',
        });
        const conflictScope = within(conflictDialog);
        expect(conflictScope.getByText('Your pending edits')).toBeVisible();
        expect(conflictScope.getByText(/\+9 pages/)).toBeVisible();
        fireEvent.click(
            conflictScope.getByRole('button', {
                name: 'Reload latest version',
            }),
        );

        await waitFor(() => {
            expect(
                screen.queryByRole('dialog', {
                    name: 'Activity changed elsewhere',
                }),
            ).not.toBeInTheDocument();
        });

        // Test uncertain network outcome reconciliation via safe GET instead of blind retry
        fireEvent.change(editScope.getByLabelText(/Amount/), {
            target: { value: '8' },
        });
        fireEvent.change(editScope.getByLabelText(/^Date/), {
            target: { value: '2026-12-08' },
        });
        fireEvent.change(editScope.getByLabelText('Dev edit outcome preview'), {
            target: { value: 'uncertain_network' },
        });
        fireEvent.click(
            editScope.getByRole('button', { name: 'Save changes' }),
        );

        expect(
            await editScope.findByText('Update status is uncertain'),
        ).toBeVisible();
        expect(updateSpy).toHaveBeenCalledTimes(2);

        fireEvent.click(
            editScope.getByRole('button', { name: 'Check saved entry' }),
        );
        expect(
            await editScope.findByText('Server check complete'),
        ).toBeVisible();
        expect(updateSpy).toHaveBeenCalledTimes(2); // did NOT replay PATCH automatically

        // Now save cleanly on success
        fireEvent.change(editScope.getByLabelText('Dev edit outcome preview'), {
            target: { value: 'success' },
        });
        fireEvent.click(
            editScope.getByRole('button', { name: 'Save changes' }),
        );

        await waitFor(() => {
            expect(
                screen.queryByRole('dialog', { name: 'Edit activity' }),
            ).not.toBeInTheDocument();
        });

        // Entry moved out of Dec 9 Today and now renders +8 pages under Yesterday
        expect(
            screen.queryByRole('heading', { name: 'Today' }),
        ).not.toBeInTheDocument();
        expect(
            await screen.findByRole('button', {
                name: /Inspect Read books entry \+8 pages/,
            }),
        ).toBeVisible();
    });

    it('deletes activity with verbatim If-Match ETag, handles 412 mismatch, reconciles uncertain delete, and keeps unit permanently locked', async () => {
        const deleteSpy = vi.spyOn(entriesApi, 'deleteEntry');

        renderRoute('/habits/1');
        expect(
            await screen.findByRole('heading', { name: 'Read books' }),
        ).toBeVisible();

        fireEvent.click(
            await screen.findByRole('button', {
                name: /Inspect \+7 pages entry from Dec 9, 2026/,
            }),
        );

        const detailsSheet = await screen.findByRole('dialog', {
            name: 'Activity details',
        });
        fireEvent.click(
            within(detailsSheet).getByRole('button', { name: 'Delete' }),
        );

        const deleteDialog = await screen.findByRole('dialog', {
            name: 'Delete this activity?',
        });
        const deleteScope = within(deleteDialog);
        expect(deleteScope.getByText(/unit remains locked/)).toBeVisible();

        // Trigger 412 Precondition Failed -> refreshes authoritative ETag
        fireEvent.change(
            deleteScope.getByLabelText('Dev delete outcome preview'),
            { target: { value: 'precondition_failed' } },
        );
        fireEvent.click(
            deleteScope.getByRole('button', { name: 'Delete activity' }),
        );

        expect(
            await deleteScope.findByText('Entry changed before deletion'),
        ).toBeVisible();
        expect(deleteSpy).toHaveBeenCalledTimes(1);
        expect(deleteSpy.mock.calls[0]![0].ifMatch).toMatch(
            /^"entry-\d+-v\d+"$/,
        );

        // Trigger uncertain network -> Check if still present via GET
        fireEvent.change(
            deleteScope.getByLabelText('Dev delete outcome preview'),
            { target: { value: 'uncertain_network' } },
        );
        fireEvent.click(
            deleteScope.getByRole('button', { name: 'Delete activity' }),
        );
        expect(
            await deleteScope.findByText('Deletion status is uncertain'),
        ).toBeVisible();

        fireEvent.click(
            deleteScope.getByRole('button', {
                name: 'Check if still present',
            }),
        );
        expect(
            await deleteScope.findByText('Latest entry verified'),
        ).toBeVisible();

        // Confirm permanent delete cleanly
        fireEvent.change(
            deleteScope.getByLabelText('Dev delete outcome preview'),
            { target: { value: 'success' } },
        );
        fireEvent.click(
            deleteScope.getByRole('button', { name: 'Delete activity' }),
        );

        await waitFor(() => {
            expect(
                screen.queryByRole('dialog', { name: 'Delete this activity?' }),
            ).not.toBeInTheDocument();
        });

        // Entry removed and current daily progress recalculated to 0% / Not started
        expect(await screen.findByText('0%')).toBeVisible();
        expect(
            screen.queryByRole('button', {
                name: /Inspect \+7 pages entry from Dec 9, 2026/,
            }),
        ).not.toBeInTheDocument();

        cleanup();
        renderRoute('/habits/1/edit');
        expect(
            await screen.findByText(
                /This measurement unit is locked because the habit has recorded activity/i,
            ),
        ).toBeVisible();

        // Also verify permanent unit_locked on Habit #7 even after deleting its ONLY entry (leaving 0 entries)
        await entriesApi.registerActivity({
            habitId: 7,
            payload: { amount: '120' },
            idempotencyKey: crypto.randomUUID(),
        });
        cleanup();
        renderRoute('/habits/7');
        fireEvent.click(
            await screen.findByRole('button', {
                name: /Inspect \+120 words entry/,
            }),
        );
        const eveningDetails = await screen.findByRole('dialog', {
            name: 'Activity details',
        });
        fireEvent.click(
            within(eveningDetails).getByRole('button', { name: 'Delete' }),
        );
        const eveningConfirm = await screen.findByRole('dialog', {
            name: 'Delete this activity?',
        });
        fireEvent.click(
            within(eveningConfirm).getByRole('button', {
                name: 'Delete activity',
            }),
        );
        expect(await screen.findByText('No activity logged yet')).toBeVisible();

        cleanup();
        renderRoute('/habits/7/edit');
        expect(
            await screen.findByText(
                /This measurement unit is locked because the habit has recorded activity/i,
            ),
        ).toBeVisible();
    });

    it('enforces read-only presentation for archived habit entries and suppresses edit/delete controls', async () => {
        renderRoute('/history?habit_id=8');
        const archivedButtons = await screen.findAllByRole('button', {
            name: /Inspect Sunset walk entry/,
        });
        expect(archivedButtons.length).toBeGreaterThanOrEqual(1);

        fireEvent.click(
            screen.getAllByRole('button', {
                name: /Inspect Sunset walk entry/,
            })[0]!,
        );

        const detailsSheet = await screen.findByRole('dialog', {
            name: 'Activity details',
        });
        const detailsScope = within(detailsSheet);
        expect(
            detailsScope.getByText('Archived habit activity is read-only'),
        ).toBeVisible();
        expect(
            detailsScope.queryByRole('button', { name: 'Edit activity' }),
        ).not.toBeInTheDocument();
        expect(
            detailsScope.queryByRole('button', { name: 'Delete' }),
        ).not.toBeInTheDocument();
    });

    it('displays Period History with ongoing/completed/exceeded/missed/ineligible states, transitions, and period-to-activity drill-down', async () => {
        renderRoute('/history?habit_id=1&view=periods');

        expect(
            await screen.findByText('Read books tracking periods'),
        ).toBeVisible();

        // Ongoing + In progress
        expect(screen.getByText('December 9, 2026')).toBeVisible();
        expect(screen.getByText('Ongoing · Counted in streaks')).toBeVisible();
        expect(screen.getByText('In progress')).toBeVisible();

        // Overachieved (120%) displays raw 120% + caps visual bar at 100
        expect(screen.getByText('120%')).toBeVisible();
        expect(screen.getByText('Target exceeded')).toBeVisible();
        const overBar = screen.getByRole('progressbar', {
            name: 'December 8, 2026 completion',
        });
        expect(overBar).toHaveAttribute('aria-valuenow', '100');

        // Missed period & Ineligible notice
        expect(screen.getAllByText('Missed').length).toBeGreaterThanOrEqual(1);
        expect(
            screen.getAllByText('Excluded from consistency streaks').length,
        ).toBeGreaterThanOrEqual(1);

        // Target transition highlighted between 5 -> 10 pages
        expect(
            screen.getByText('Target changed from 5 to 10 pages'),
        ).toBeVisible();

        // Frequency transition highlighted cleanly on Study backend (#3)
        cleanup();
        renderRoute('/history?habit_id=3&view=periods');
        expect(
            await screen.findByText(/Frequency changed from daily to weekly/),
        ).toBeVisible();

        // Drill-down from period card into matching filtered Activity History
        const viewActivityButtons = screen.getAllByRole('button', {
            name: 'View activities',
        });
        fireEvent.click(viewActivityButtons[0]!);

        const drilledEntries = await screen.findAllByRole('button', {
            name: /Inspect Study backend entry/,
        });
        expect(drilledEntries.length).toBeGreaterThanOrEqual(1);
    });
});
