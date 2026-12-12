import { lazy, Suspense } from 'react';
import { Navigate, type RouteObject } from 'react-router';
import { AppShell } from '@/app/layouts/AppShell';
import { AuthLayout } from '@/app/layouts/AuthLayout';
import { FocusedWorkflowLayout } from '@/app/layouts/FocusedWorkflowLayout';
import { RootLayout } from '@/app/layouts/RootLayout';
import { NotFoundPage } from '@/app/router/NotFoundPage';
import { ProtectedRouteBoundary } from '@/app/router/ProtectedRouteBoundary';
import { ApplicationError } from '@/components/feedback/ApplicationError';
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner';
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { RegisterPage } from '@/features/auth/pages/RegisterPage';
import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { ArchivedHabitsPage } from '@/features/habits/pages/ArchivedHabitsPage';
import { CreateHabitPage } from '@/features/habits/pages/CreateHabitPage';
import { EditHabitPage } from '@/features/habits/pages/EditHabitPage';
import { HabitDetailsPage } from '@/features/habits/pages/HabitDetailsPage';
import { HistoryPage } from '@/features/history/pages/HistoryPage';
import { AppearanceSettingsPage } from '@/features/settings/pages/AppearanceSettingsPage';
import { ChangePasswordPage } from '@/features/settings/pages/ChangePasswordPage';
import { ProfileSettingsPage } from '@/features/settings/pages/ProfileSettingsPage';
import { SettingsPage } from '@/features/settings/pages/SettingsPage';
import { TimezoneSettingsPage } from '@/features/settings/pages/TimezoneSettingsPage';

const AnalyticsPage = lazy(
    () => import('@/features/analytics/pages/AnalyticsPage'),
);
const HabitAnalyticsPage = lazy(
    () => import('@/features/analytics/pages/HabitAnalyticsPage'),
);

const DesignSystemPreviewPage = import.meta.env.DEV
    ? lazy(() => import('@/features/design-system/DesignSystemPreviewPage'))
    : null;

const devRoutes: RouteObject[] = DesignSystemPreviewPage
    ? [
          {
              Component: RootLayout,
              children: [
                  {
                      path: 'design-system',
                      element: (
                          <Suspense
                              fallback={
                                  <div className="flex min-h-[40vh] items-center justify-center">
                                      <LoadingSpinner label="Loading design system preview" />
                                  </div>
                              }
                          >
                              <DesignSystemPreviewPage />
                          </Suspense>
                      ),
                  },
              ],
          },
      ]
    : [];

export const routes: RouteObject[] = [
    {
        errorElement: <ApplicationError />,
        children: [
            {
                index: true,
                element: (
                    <Navigate
                        to={import.meta.env.DEV ? '/habits' : '/login'}
                        replace
                    />
                ),
            },
            {
                Component: AuthLayout,
                children: [
                    { path: 'login', element: <LoginPage /> },
                    { path: 'register', element: <RegisterPage /> },
                    {
                        path: 'forgot-password',
                        element: <ForgotPasswordPage />,
                    },
                    { path: 'reset-password', element: <ResetPasswordPage /> },
                ],
            },
            {
                Component: ProtectedRouteBoundary,
                children: [
                    {
                        Component: FocusedWorkflowLayout,
                        children: [
                            {
                                path: 'habits/new',
                                element: <CreateHabitPage />,
                            },
                            {
                                path: 'habits/:habitId/edit',
                                element: <EditHabitPage />,
                            },
                        ],
                    },
                    {
                        Component: AppShell,
                        children: [
                            { path: 'habits', element: <DashboardPage /> },
                            {
                                path: 'habits/archived',
                                element: <ArchivedHabitsPage />,
                            },
                            {
                                path: 'habits/:habitId',
                                element: <HabitDetailsPage />,
                            },
                            { path: 'history', element: <HistoryPage /> },
                            {
                                path: 'analytics',
                                element: (
                                    <Suspense
                                        fallback={
                                            <div className="flex min-h-[40vh] items-center justify-center">
                                                <LoadingSpinner label="Loading analytics" />
                                            </div>
                                        }
                                    >
                                        <AnalyticsPage />
                                    </Suspense>
                                ),
                            },
                            {
                                path: 'analytics/habits/:habitId',
                                element: (
                                    <Suspense
                                        fallback={
                                            <div className="flex min-h-[40vh] items-center justify-center">
                                                <LoadingSpinner label="Loading habit analytics" />
                                            </div>
                                        }
                                    >
                                        <HabitAnalyticsPage />
                                    </Suspense>
                                ),
                            },
                            { path: 'settings', element: <SettingsPage /> },
                            {
                                path: 'settings/profile',
                                element: <ProfileSettingsPage />,
                            },
                            {
                                path: 'settings/password',
                                element: <ChangePasswordPage />,
                            },
                            {
                                path: 'settings/timezone',
                                element: <TimezoneSettingsPage />,
                            },
                            {
                                path: 'settings/appearance',
                                element: <AppearanceSettingsPage />,
                            },
                        ],
                    },
                ],
            },
            ...devRoutes,
            { path: '*', element: <NotFoundPage /> },
        ],
    },
];
