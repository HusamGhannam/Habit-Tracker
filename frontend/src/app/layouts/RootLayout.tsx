import { Outlet } from 'react-router';

export function RootLayout() {
    return (
        <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
            <Outlet />
        </main>
    );
}
