import { defineConfig, devices } from '@playwright/test';

const live = process.env.LIVE_API === '1';
const baseURL = live ? 'http://localhost:4173' : 'http://127.0.0.1:4173';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;

export default defineConfig({
    testDir: live ? 'tests/live' : 'tests/e2e',
    use: { baseURL },
    projects: [
        {
            name: 'chromium',
            use: {
                ...devices['Desktop Chrome'],
                launchOptions: { executablePath },
            },
        },
        {
            name: 'mobile-chromium',
            use: {
                ...devices['iPhone 13'],
                defaultBrowserType: 'chromium',
                launchOptions: { executablePath },
            },
        },
    ],
    webServer: live
        ? undefined
        : {
              command:
                  'npm run build && node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4173 --strictPort',
              url: baseURL,
              gracefulShutdown: { signal: 'SIGINT', timeout: 5000 },
          },
});
