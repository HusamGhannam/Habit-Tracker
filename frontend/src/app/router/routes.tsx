import { Link, Navigate, type RouteObject } from 'react-router';
import { RootLayout } from '@/app/layouts/RootLayout';
import { PlaceholderScreen } from '@/components/common/PlaceholderScreen';
import { ApplicationError } from '@/components/feedback/ApplicationError';

const signIn = <Link to="/login">Go to sign in</Link>;

export const routes: RouteObject[] = [
    {
        Component: RootLayout,
        errorElement: <ApplicationError />,
        children: [
            { index: true, element: <Navigate to="/login" replace /> },
            {
                path: 'login',
                element: (
                    <PlaceholderScreen
                        title="Sign in"
                        description="Account access will be available once the Laravel session is connected."
                    >
                        <nav
                            aria-label="Account"
                            className="flex flex-wrap gap-x-4"
                        >
                            <Link to="/register">Create account</Link>
                            <Link to="/forgot-password">Reset password</Link>
                        </nav>
                    </PlaceholderScreen>
                ),
            },
            ...[
                { path: 'register', title: 'Create account' },
                { path: 'forgot-password', title: 'Password recovery' },
                { path: 'reset-password', title: 'Reset password' },
            ].map(({ path, title }) => ({
                path,
                element: (
                    <PlaceholderScreen
                        title={title}
                        description="This account workflow is awaiting Laravel session integration."
                    >
                        {signIn}
                    </PlaceholderScreen>
                ),
            })),
            ...[
                { path: 'habits', title: 'Habits dashboard' },
                { path: 'habits/:habitId', title: 'Habit details' },
                { path: 'history', title: 'Activity history' },
                { path: 'analytics', title: 'Analytics' },
                { path: 'settings', title: 'Settings' },
            ].map(({ path, title }) => ({
                path,
                element: (
                    <PlaceholderScreen
                        title={title}
                        description="This screen will require a verified account session."
                    >
                        {signIn}
                    </PlaceholderScreen>
                ),
            })),
            {
                path: '*',
                element: (
                    <PlaceholderScreen
                        title="Page not found"
                        description="Check the address or return to sign in."
                    >
                        {signIn}
                    </PlaceholderScreen>
                ),
            },
        ],
    },
];
