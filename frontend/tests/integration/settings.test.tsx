import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { routes } from '@/app/router/routes';
import { ToastProvider } from '@/components/ui/Toast';
import { AuthSessionProvider } from '@/lib/auth/session';
import { createQueryClient } from '@/lib/query/client';
import {
    getMockAccountProfile,
    getMockUserVersion,
    resetMockAuthStore,
} from '@/mocks/authMock';
import { resetMockHabitsStore } from '@/mocks/habitsMock';

beforeEach(() => {
    resetMockAuthStore();
    resetMockHabitsStore();
    localStorage.clear();
    document.documentElement.classList.remove('dark', 'light');
});

function renderSettingsRoute(initialEntry: string) {
    const queryClient = createQueryClient();
    const router = createMemoryRouter(routes, {
        initialEntries: [initialEntry],
    });

    const view = render(
        <QueryClientProvider client={queryClient}>
            <AuthSessionProvider>
                <ToastProvider>
                    <RouterProvider router={router} />
                </ToastProvider>
            </AuthSessionProvider>
        </QueryClientProvider>,
    );

    return { ...view, router };
}

describe('Phase 11 account settings, timezone scheduling, appearance, and sign out', () => {
    it('renders Settings hub with ProfileSummary, grouped rows, and confirmed vs uncertain Sign Out handling', async () => {
        const { router } = renderSettingsRoute('/settings');

        expect(
            await screen.findByRole('heading', { name: 'Settings' }),
        ).toBeVisible();
        expect(
            (await screen.findAllByText('Alex Morgan')).length,
        ).toBeGreaterThanOrEqual(1);
        expect(screen.getByText('alex@smallsteps.app')).toBeVisible();

        // Uncertain logout failure keeps user informed and offers reconciliation
        fireEvent.click(
            screen.getByRole('button', { name: 'Logout network error' }),
        );
        fireEvent.click(screen.getByRole('button', { name: /Sign out/i }));
        const confirmSignOut = await screen.findByRole('button', {
            name: 'Sign out',
        });
        fireEvent.click(confirmSignOut);

        expect(
            await screen.findByText('Could not verify sign-out'),
        ).toBeVisible();
        expect(
            screen.getByRole('button', { name: 'Check session status' }),
        ).toBeVisible();

        // Successful sign out clears session and navigates to /login
        fireEvent.click(screen.getByRole('button', { name: 'Default' }));
        fireEvent.click(screen.getByRole('button', { name: /Sign out/i }));
        fireEvent.click(
            await screen.findByRole('button', { name: 'Sign out' }),
        );

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/login');
        });
    });

    it('updates profile name and email, enforces duplicate email and 409 conflict reload', async () => {
        renderSettingsRoute('/settings/profile');

        const nameInput = await screen.findByLabelText('Name');
        const emailInput = screen.getByLabelText('Email');
        await waitFor(() => {
            expect(nameInput).toHaveValue('Alex Morgan');
        });

        // Duplicate email error
        fireEvent.click(
            screen.getByRole('button', { name: 'Duplicate email (422)' }),
        );
        fireEvent.change(emailInput, {
            target: { value: 'taken@example.com' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Save profile' }));
        expect(
            await screen.findByText('The email is already in use.'),
        ).toBeVisible();

        // 409 Version conflict & reload
        fireEvent.click(
            screen.getByRole('button', { name: 'Version conflict (409)' }),
        );
        fireEvent.click(screen.getByRole('button', { name: 'Save profile' }));
        expect(
            await screen.findByText('Account changed elsewhere'),
        ).toBeVisible();

        fireEvent.click(screen.getByRole('button', { name: 'Reload latest' }));
        fireEvent.click(screen.getByRole('button', { name: 'Default' }));

        // Save valid change
        fireEvent.change(nameInput, { target: { value: 'Alex Updated' } });
        fireEvent.click(screen.getByRole('button', { name: 'Save profile' }));

        expect(
            await screen.findByText('Your profile details have been updated.'),
        ).toBeVisible();
        expect(getMockAccountProfile().name).toBe('Alex Updated');
    });

    it('validates and updates password, clears sensitive fields, and re-syncs user version', async () => {
        const startingVersion = getMockUserVersion();
        renderSettingsRoute('/settings/password');

        expect(
            await screen.findByRole('heading', { name: 'Password' }),
        ).toBeVisible();

        const currentInput = screen.getByLabelText('Current password');
        const newInput = screen.getByLabelText('New password');
        const confirmInput = screen.getByLabelText('Confirm new password');
        const submitButton = screen.getByRole('button', {
            name: 'Update password',
        });
        await waitFor(() => {
            expect(submitButton).toBeEnabled();
        });

        // Wrong current password (422)
        fireEvent.click(
            screen.getByRole('button', {
                name: 'Wrong current password (422)',
            }),
        );
        fireEvent.change(currentInput, { target: { value: 'oldpass12345' } });
        fireEvent.change(newInput, { target: { value: 'newstrongpass123' } });
        fireEvent.change(confirmInput, {
            target: { value: 'newstrongpass123' },
        });
        fireEvent.click(
            screen.getByRole('button', { name: 'Update password' }),
        );
        expect(
            await screen.findByText('The current password is incorrect.'),
        ).toBeVisible();

        // Valid change updates version and clears inputs
        fireEvent.click(screen.getByRole('button', { name: 'Valid change' }));
        fireEvent.click(
            screen.getByRole('button', { name: 'Update password' }),
        );

        expect(
            await screen.findByText(
                'Your password has been updated and other sessions were signed out.',
            ),
        ).toBeVisible();
        expect(currentInput).toHaveValue('');
        expect(newInput).toHaveValue('');
        expect(confirmInput).toHaveValue('');
        expect(getMockUserVersion()).toBe(startingVersion + 1);
    });

    it('schedules delayed timezone change with confirmation dialog and renders chronological history', async () => {
        renderSettingsRoute('/settings/timezone');

        expect(
            (await screen.findAllByText(/New York \(America\/New_York\)/i))
                .length,
        ).toBeGreaterThanOrEqual(1);

        // Select Europe/Paris via searchable picker
        fireEvent.click(
            screen.getByRole('button', { name: /Target timezone/i }),
        );
        const searchBox = await screen.findByRole('searchbox', {
            name: 'Search timezones',
        });
        fireEvent.change(searchBox, { target: { value: 'Paris' } });
        fireEvent.click(
            await screen.findByRole('option', { name: /Europe\/Paris/i }),
        );

        fireEvent.click(
            screen.getByRole('button', { name: 'Review timezone change' }),
        );
        expect(
            await screen.findByRole('dialog', {
                name: 'Schedule timezone change?',
            }),
        ).toBeVisible();

        fireEvent.click(
            screen.getByRole('button', { name: 'Schedule timezone' }),
        );

        expect(
            await screen.findByText(
                /Scheduled change: Paris \(Europe\/Paris\)/i,
            ),
        ).toBeVisible();
        expect(screen.getByText('Scheduled')).toBeVisible();
        expect(screen.getByText('Active')).toBeVisible();
    });

    it('persists Light/Dark/System appearance changes locally and updates root class', async () => {
        renderSettingsRoute('/settings/appearance');

        expect(
            await screen.findByRole('heading', { name: 'Appearance' }),
        ).toBeVisible();

        fireEvent.click(screen.getByRole('button', { name: 'Dark' }));
        expect(document.documentElement.classList.contains('dark')).toBe(true);
        expect(localStorage.getItem('small-steps:theme')).toBe('dark');

        fireEvent.click(screen.getByRole('button', { name: 'Light' }));
        expect(document.documentElement.classList.contains('light')).toBe(true);
        expect(localStorage.getItem('small-steps:theme')).toBe('light');
    });
});
