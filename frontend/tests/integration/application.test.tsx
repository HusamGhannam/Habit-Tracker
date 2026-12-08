import { useQueryClient } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { AppProviders } from '@/app/providers/AppProviders';
import { routes } from '@/app/router/routes';

function renderRoute(path: string) {
    return render(
        <AppProviders>
            <RouterProvider
                router={createMemoryRouter(routes, { initialEntries: [path] })}
            />
        </AppProviders>,
    );
}

it('initializes Query with automatic mutation retries disabled', () => {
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

it('lands at sign in and navigates to registration', async () => {
    renderRoute('/');
    expect(
        await screen.findByRole('heading', { name: 'Sign in' }),
    ).toBeVisible();
    fireEvent.click(screen.getByRole('link', { name: 'Create account' }));
    expect(
        await screen.findByRole('heading', { name: 'Create account' }),
    ).toBeVisible();
});

describe('initial routes', () => {
    it.each([
        ['/forgot-password', 'Password recovery'],
        ['/reset-password', 'Reset password'],
        ['/habits', 'Habits dashboard'],
        ['/habits/42', 'Habit details'],
        ['/history', 'Activity history'],
        ['/analytics', 'Analytics'],
        ['/settings', 'Settings'],
        ['/missing', 'Page not found'],
    ])('renders %s with a path back to sign in', (path, title) => {
        renderRoute(path);
        expect(screen.getByRole('heading', { name: title })).toBeVisible();
        expect(
            screen.getByRole('link', { name: 'Go to sign in' }),
        ).toHaveAttribute('href', '/login');
    });
});
