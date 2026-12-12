import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '@/app/providers/AppProviders';
import { routes } from '@/app/router/routes';
import * as habitsApi from '@/features/habits/api/habitsApi';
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

describe('Phase 04 habit creation and editing workflows', () => {
    beforeEach(() => {
        resetMockHabitsStore();
    });

    afterEach(() => {
        vi.restoreAllMocks();
        resetMockHabitsStore();
    });

    it('validates required fields, integer-only vs decimal precision, custom units, and live preview updates', async () => {
        renderRoute('/habits/new');

        expect(
            await screen.findByRole('heading', {
                name: 'Start something good.',
            }),
        ).toBeVisible();

        // Empty submission shows required field errors and focuses Habit name
        fireEvent.click(screen.getByRole('button', { name: 'Create habit' }));
        expect(await screen.findByText('Enter a habit name.')).toBeVisible();
        expect(
            screen.getByText('Select or enter a measurement unit.'),
        ).toBeVisible();
        expect(screen.getByText('Enter a target amount.')).toBeVisible();
        expect(screen.getByLabelText(/Habit name/i)).toHaveFocus();

        // Fill name and check live preview updates with 0% initial progress
        fireEvent.change(screen.getByLabelText(/Habit name/i), {
            target: { value: 'Deep focus' },
        });
        expect(
            screen.getByRole('article', { name: 'Deep focus' }),
        ).toBeVisible();
        expect(
            screen.getByRole('progressbar', { name: 'Deep focus progress' }),
        ).toHaveAttribute('aria-valuenow', '0');

        // Select decimal-capable unit (hours) and enter fractional target
        fireEvent.change(
            screen.getByRole('combobox', { name: /Measurement unit/i }),
            {
                target: { value: 'hours' },
            },
        );
        fireEvent.change(screen.getByLabelText(/Target amount/i), {
            target: { value: '2.5' },
        });

        // Switching to integer-only unit (pages) retains "2.5" and shows validation error
        fireEvent.change(
            screen.getByRole('combobox', { name: /Measurement unit/i }),
            {
                target: { value: 'pages' },
            },
        );
        expect(screen.getByLabelText(/Target amount/i)).toHaveValue('2.5');
        expect(
            await screen.findByText(
                'This measurement unit requires a whole number.',
            ),
        ).toBeVisible();

        // Switch to Custom unit with fractional quantities allowed and pick weekly frequency
        fireEvent.click(screen.getByRole('button', { name: 'Custom' }));
        fireEvent.change(screen.getByLabelText(/Custom unit name/i), {
            target: { value: 'chapters' },
        });
        fireEvent.click(
            screen.getByRole('switch', { name: /Allow decimal quantities/i }),
        );
        fireEvent.click(screen.getByRole('button', { name: 'Weekly' }));
        expect(
            screen.getByText('Deep focus: 2.5 chapters every week.'),
        ).toBeVisible();

        // Change color and icon
        fireEvent.click(screen.getByRole('radio', { name: 'Forest green' }));
        fireEvent.click(screen.getByRole('radio', { name: 'Programming' }));

        // Submit and verify newly created habit appears on dashboard
        fireEvent.click(screen.getByRole('button', { name: 'Create habit' }));
        expect(
            await screen.findByText('2 of 7 targets achieved'),
        ).toBeVisible();
        expect(
            screen.getByRole('article', { name: 'Deep focus' }),
        ).toBeVisible();
    });

    it('reuses the same Idempotency-Key when retrying after a failed creation attempt and prevents double submission', async () => {
        const createSpy = vi.spyOn(habitsApi, 'createHabit');
        renderRoute('/habits/new');

        fireEvent.change(await screen.findByLabelText(/Habit name/i), {
            target: { value: 'Drink water' },
        });
        fireEvent.change(
            screen.getByRole('combobox', { name: /Measurement unit/i }),
            {
                target: { value: 'liters' },
            },
        );
        fireEvent.change(screen.getByLabelText(/Target amount/i), {
            target: { value: '2.5' },
        });

        // Simulate network error on first submit
        fireEvent.click(screen.getByRole('button', { name: 'Network error' }));
        fireEvent.click(screen.getByRole('button', { name: 'Create habit' }));

        expect(
            await screen.findByText('Submission status uncertain'),
        ).toBeVisible();
        expect(screen.getByLabelText(/Habit name/i)).toHaveValue('Drink water');

        // Retry identical intent after switching simulation back to Success
        fireEvent.click(screen.getByRole('button', { name: 'Success' }));
        fireEvent.click(screen.getByRole('button', { name: 'Create habit' }));

        await waitFor(() => {
            expect(createSpy).toHaveBeenCalledTimes(2);
        });
        const firstKey = createSpy.mock.calls[0]?.[0].idempotencyKey;
        const secondKey = createSpy.mock.calls[1]?.[0].idempotencyKey;
        expect(firstKey).toBeTruthy();
        expect(secondKey).toBe(firstKey);
    });

    it('shows locked measurement controls, pending targets, archived read-only restrictions, and version conflict recovery on edit', async () => {
        renderRoute('/habits/1/edit');

        expect(
            await screen.findByRole('heading', {
                name: 'Edit habit · Read books',
            }),
        ).toBeVisible();
        expect(
            screen.getByText(
                /This measurement unit is locked because the habit has recorded activity/i,
            ),
        ).toBeVisible();

        // Simulate version conflict while preserving user edits
        fireEvent.change(screen.getByLabelText(/Habit name/i), {
            target: { value: 'Read classics' },
        });
        fireEvent.click(
            screen.getByRole('button', { name: 'Version conflict' }),
        );
        fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

        expect(
            await screen.findByText('Habit changed in another session'),
        ).toBeVisible();
        expect(screen.getByLabelText(/Habit name/i)).toHaveValue(
            'Read classics',
        );

        // Reload latest version resets cleanly to server baseline
        fireEvent.click(
            screen.getByRole('button', { name: 'Reload latest version' }),
        );
        await waitFor(() => {
            expect(screen.getByLabelText(/Habit name/i)).toHaveValue(
                'Read books',
            );
        });

        // Switch preview to unlocked habit
        fireEvent.click(screen.getByRole('button', { name: 'Unlocked unit' }));
        expect(
            await screen.findByRole('heading', {
                name: 'Edit habit · Evening journal',
            }),
        ).toBeVisible();
        expect(
            screen.getByRole('combobox', { name: /Measurement unit/i }),
        ).toBeEnabled();

        // Switch preview to pending target habit
        fireEvent.click(screen.getByRole('button', { name: 'Pending target' }));
        expect(
            await screen.findByText(
                /Pending target change: 5 sessions \(Weekly\)/i,
            ),
        ).toBeVisible();

        // Switch preview to archived habit
        fireEvent.click(screen.getByRole('button', { name: 'Archived' }));
        expect(await screen.findByText('This habit is archived')).toBeVisible();
        expect(
            screen.getByRole('button', { name: 'Save changes' }),
        ).toBeDisabled();
    });

    it('protects unsaved form changes with confirmation dialog and discards when confirmed', async () => {
        renderRoute('/habits/new');

        fireEvent.change(await screen.findByLabelText(/Habit name/i), {
            target: { value: 'Unsaved habit' },
        });

        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
        expect(
            await screen.findByRole('dialog', {
                name: 'Discard your changes?',
            }),
        ).toBeVisible();

        // Keep editing closes confirmation and stays on form
        fireEvent.click(screen.getByRole('button', { name: 'Keep editing' }));
        expect(
            screen.queryByRole('dialog', { name: 'Discard your changes?' }),
        ).not.toBeInTheDocument();
        expect(screen.getByLabelText(/Habit name/i)).toHaveValue(
            'Unsaved habit',
        );

        // Discard changes proceeds to /habits dashboard
        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
        fireEvent.click(
            await screen.findByRole('button', { name: 'Discard changes' }),
        );
        expect(
            await screen.findByText('2 of 6 targets achieved'),
        ).toBeVisible();
    });
});
