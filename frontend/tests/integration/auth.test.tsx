import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { routes } from '@/app/router/routes';
import { ToastProvider } from '@/components/ui/Toast';
import {
    AuthSessionProvider,
    type AuthSessionProviderProps,
} from '@/lib/auth/session';
import { createQueryClient } from '@/lib/query/client';
import { resetMockAuthStore, setMockAuthSessionStatus } from '@/mocks/authMock';
import { resetMockHabitsStore } from '@/mocks/habitsMock';

beforeEach(() => {
    resetMockAuthStore();
    resetMockHabitsStore();
    window.history.replaceState(null, '', '/');
});

function renderWithSession(
    initialEntry: string,
    initialState?: AuthSessionProviderProps['initialState'],
) {
    const queryClient = createQueryClient();
    const router = createMemoryRouter(routes, {
        initialEntries: [initialEntry],
    });

    const view = render(
        <QueryClientProvider client={queryClient}>
            <AuthSessionProvider initialState={initialState}>
                <ToastProvider>
                    <RouterProvider router={router} />
                </ToastProvider>
            </AuthSessionProvider>
        </QueryClientProvider>,
    );

    return { ...view, router };
}

describe('Phase 10 authentication screens and fail-closed session boundaries', () => {
    it('fails closed in checking and error states without rendering protected habits', () => {
        renderWithSession('/habits', {
            status: 'checking',
            user: null,
            origin: 'backend',
        });

        expect(screen.getByText('Verifying your session...')).toBeVisible();
        expect(
            screen.queryByRole('article', { name: 'Read books' }),
        ).not.toBeInTheDocument();

        renderWithSession('/habits', {
            status: 'error',
            user: null,
            origin: 'backend',
        });

        expect(
            screen.getByRole('heading', {
                name: 'Unable to verify your session',
            }),
        ).toBeVisible();
        expect(
            screen.getByRole('button', { name: 'Retry verification' }),
        ).toBeVisible();
    });

    it('redirects unauthenticated and expired sessions to /login with safe redirectTo and expiry notice', async () => {
        const unauth = renderWithSession('/habits/1?tab=overview', {
            status: 'unauthenticated',
            user: null,
            origin: 'explicit',
        });

        expect(
            await screen.findByRole('heading', { name: 'Welcome back.' }),
        ).toBeVisible();
        expect(unauth.router.state.location.pathname).toBe('/login');
        expect(unauth.router.state.location.search).toBe(
            '?redirectTo=%2Fhabits%2F1%3Ftab%3Doverview',
        );

        const expired = renderWithSession('/settings/timezone', {
            status: 'expired',
            user: null,
            origin: 'explicit',
        });

        expect(
            await screen.findByText(
                'Your session has expired. Sign in again to continue.',
            ),
        ).toBeVisible();
        expect(expired.router.state.location.pathname).toBe('/login');
        expect(expired.router.state.location.search).toBe(
            '?redirectTo=%2Fsettings%2Ftimezone&reason=expired',
        );
    });

    it('validates login fields, toggles password visibility, shows 401/429 errors, and navigates to safe redirectTo on success', async () => {
        setMockAuthSessionStatus('unauthenticated');
        const { router } = renderWithSession(
            '/login?redirectTo=%2Fhabits%2F1',
            {
                status: 'unauthenticated',
                user: null,
                origin: 'explicit',
            },
        );

        // No remember-me checkbox should exist
        expect(
            screen.queryByRole('checkbox', { name: /remember/i }),
        ).not.toBeInTheDocument();

        // Client validation errors on empty submission
        fireEvent.change(screen.getByLabelText('Email'), {
            target: { value: '' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
        expect(
            await screen.findByText('Enter your email address.'),
        ).toBeVisible();
        expect(screen.getByText('Enter your password.')).toBeVisible();

        // Password visibility toggle
        const passwordInput = screen.getByLabelText('Password');
        expect(passwordInput).toHaveAttribute('type', 'password');
        fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
        expect(passwordInput).toHaveAttribute('type', 'text');

        // Invalid credentials scenario
        fireEvent.click(
            screen.getByRole('button', { name: 'Invalid credentials' }),
        );
        fireEvent.change(screen.getByLabelText('Email'), {
            target: { value: 'alex@smallsteps.app' },
        });
        fireEvent.change(passwordInput, {
            target: { value: 'wrong-password-123' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
        expect(
            await screen.findByText('Invalid email or password.'),
        ).toBeVisible();

        // Throttled 429 scenario
        fireEvent.click(
            screen.getByRole('button', { name: 'Rate limited (429)' }),
        );
        fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
        expect(
            await screen.findByText(
                'Too many sign-in attempts. Please wait a minute and try again.',
            ),
        ).toBeVisible();

        // Valid login redirects safely to /habits/1
        fireEvent.click(screen.getByRole('button', { name: 'Valid login' }));
        fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/habits/1');
        });
    });

    it('blocks unsafe external redirectTo targets and falls back to /habits after login', async () => {
        setMockAuthSessionStatus('unauthenticated');
        const { router } = renderWithSession(
            '/login?redirectTo=%2F%2Fevil.example%2Fphish',
            {
                status: 'unauthenticated',
                user: null,
                origin: 'explicit',
            },
        );

        fireEvent.change(screen.getByLabelText('Email'), {
            target: { value: 'alex@smallsteps.app' },
        });
        fireEvent.change(screen.getByLabelText('Password'), {
            target: { value: 'valid-password-123' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/habits');
        });
    });

    it('registers a new account with searchable timezone selection and handles duplicate email validation', async () => {
        setMockAuthSessionStatus('unauthenticated');
        const { router } = renderWithSession('/register', {
            status: 'unauthenticated',
            user: null,
            origin: 'explicit',
        });

        expect(
            await screen.findByRole('heading', { name: 'Start growing.' }),
        ).toBeVisible();

        // Search and select Tokyo timezone
        fireEvent.click(
            screen.getByRole('button', { name: /Initial tracking timezone/i }),
        );
        const searchBox = await screen.findByRole('searchbox', {
            name: 'Search timezones',
        });
        fireEvent.change(searchBox, { target: { value: 'Tokyo' } });
        fireEvent.click(
            await screen.findByRole('option', { name: /Asia\/Tokyo/i }),
        );

        fireEvent.change(screen.getByLabelText('Name'), {
            target: { value: 'Maya Lin' },
        });
        fireEvent.change(screen.getByLabelText('Email'), {
            target: { value: 'maya@smallsteps.app' },
        });
        fireEvent.change(screen.getByLabelText('Password'), {
            target: { value: 'calmhabits1234' },
        });
        fireEvent.change(screen.getByLabelText('Confirm password'), {
            target: { value: 'calmhabits1234' },
        });

        // Duplicate email error
        fireEvent.click(
            screen.getByRole('button', { name: 'Duplicate email' }),
        );
        fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
        expect(
            await screen.findByText('The email is already in use.'),
        ).toBeVisible();

        // Valid registration establishes session and redirects to /habits
        fireEvent.click(
            screen.getByRole('button', { name: 'Valid registration' }),
        );
        fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/habits');
        });
    });

    it('submits forgot-password without user enumeration and handles throttling/unavailable errors', async () => {
        renderWithSession('/forgot-password', {
            status: 'unauthenticated',
            user: null,
            origin: 'explicit',
        });

        expect(
            await screen.findByRole('heading', {
                name: 'Reset your password.',
            }),
        ).toBeVisible();

        fireEvent.change(screen.getByLabelText('Email'), {
            target: { value: 'someone@example.com' },
        });

        fireEvent.click(
            screen.getByRole('button', { name: 'Rate limited (429)' }),
        );
        fireEvent.click(
            screen.getByRole('button', { name: 'Send reset link' }),
        );
        expect(
            await screen.findByText(
                'Too many recovery requests. Please wait a minute before trying again.',
            ),
        ).toBeVisible();

        fireEvent.click(screen.getByRole('button', { name: 'Recovery sent' }));
        fireEvent.click(
            screen.getByRole('button', { name: 'Send reset link' }),
        );
        expect(
            await screen.findByText(
                'If the account exists, password reset instructions will be sent.',
            ),
        ).toBeVisible();
    });

    it('guards /reset-password when link params are missing, scrubs URL query params when present, and routes to /login after reset', async () => {
        // Missing token / email renders guidance
        const missingRender = renderWithSession('/reset-password', {
            status: 'unauthenticated',
            user: null,
            origin: 'explicit',
        });

        expect(
            await screen.findByText('Invalid or incomplete reset link'),
        ).toBeVisible();
        missingRender.unmount();

        // Simulate browser landing with ?token=...&email=...
        window.history.replaceState(
            null,
            '',
            '/reset-password?token=secret-token&email=alex%40smallsteps.app',
        );

        renderWithSession(
            '/reset-password?token=secret-token&email=alex%40smallsteps.app',
            {
                status: 'unauthenticated',
                user: null,
                origin: 'explicit',
            },
        );

        await waitFor(() => {
            expect(window.location.search).toBe('');
        });

        // Expired token scenario
        fireEvent.click(
            screen.getByRole('button', { name: 'Invalid/expired token' }),
        );
        fireEvent.change(screen.getByLabelText('New password'), {
            target: { value: 'brandnewpass123' },
        });
        fireEvent.change(screen.getByLabelText('Confirm new password'), {
            target: { value: 'brandnewpass123' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Reset password' }));
        expect(
            await screen.findByText(
                'The recovery token is invalid or expired.',
            ),
        ).toBeVisible();

        // Successful reset prompts sign-in rather than auto-logging in
        fireEvent.click(screen.getByRole('button', { name: 'Valid link' }));
        fireEvent.click(screen.getByRole('button', { name: 'Reset password' }));

        expect(await screen.findByText('Password updated')).toBeVisible();
        expect(
            screen.getByRole('link', { name: 'Continue to sign in' }),
        ).toHaveAttribute('href', '/login');
    });
});
