import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { readEnvironment } from './src/config/environment.ts';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), ['DEV_', 'VITE_']);
    readEnvironment(env);
    const target = new URL(env.DEV_LARAVEL_ORIGIN ?? 'http://127.0.0.1:8000');
    if (
        !['http:', 'https:'].includes(target.protocol) ||
        target.href !== `${target.origin}/`
    ) {
        throw new Error('DEV_LARAVEL_ORIGIN must be an HTTP or HTTPS origin.');
    }
    const proxy = {
        '^/api(?:/|$)': { target: target.origin },
        '^/sanctum(?:/|$)': { target: target.origin },
    };

    return {
        resolve: {
            alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
        },
        plugins: [
            react(),
            tailwindcss(),
            VitePWA({
                injectRegister: null,
                devOptions: { enabled: false },
                manifest: {
                    name: 'Small Steps',
                    short_name: 'Steps',
                    start_url: '/habits',
                    scope: '/',
                    display: 'standalone',
                    theme_color: '#F6F7F9',
                    background_color: '#F6F7F9',
                },
                workbox: {
                    globPatterns: ['**/*.{js,css,html,webmanifest}'],
                    navigateFallbackDenylist: [
                        /^\/(?:api|sanctum)(?:\/|\?|$)/,
                        /^\/(?:login|register|forgot-password|reset-password)(?:\/|\?|$)/,
                    ],
                    runtimeCaching: [],
                },
            }),
        ],
        server: { host: '127.0.0.1', port: 3000, strictPort: true, proxy },
        preview: { proxy },
    };
});
