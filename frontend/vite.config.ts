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
                registerType: 'autoUpdate',
                injectRegister: 'auto',
                devOptions: { enabled: false },
                manifest: {
                    name: 'Small Steps',
                    short_name: 'Steps',
                    description:
                        'Calm, minimalist habit tracking and personal growth.',
                    start_url: '/habits',
                    scope: '/',
                    display: 'standalone',
                    theme_color: '#F7F8FA',
                    background_color: '#F7F8FA',
                    icons: [
                        {
                            src: '/icons/icon-192.png',
                            sizes: '192x192',
                            type: 'image/png',
                        },
                        {
                            src: '/icons/icon-512.png',
                            sizes: '512x512',
                            type: 'image/png',
                        },
                        {
                            src: '/icons/icon-maskable-512.png',
                            sizes: '512x512',
                            type: 'image/png',
                            purpose: 'maskable',
                        },
                    ],
                },
                workbox: {
                    globPatterns: ['**/*.{js,css,html,webmanifest,png,svg}'],
                    navigateFallbackDenylist: [
                        /^\/(?:api|sanctum)(?:\/|\?|$)/,
                        /^\/(?:login|register|forgot-password|reset-password)(?:\/|\?|$)/,
                    ],
                    runtimeCaching: [],
                },
            }),
        ],
        server: {
            host: '0.0.0.0',
            port: 3000,
            strictPort: true,
            allowedHosts: true,
            proxy,
        },
        preview: {
            host: '0.0.0.0',
            port: 3000,
            allowedHosts: true,
            proxy,
        },
    };
});
