import { defineConfig } from '@playwright/test';

export default defineConfig({
    testDir: './tests', testIgnore: '**/pages/**', timeout: 45000, workers: 1,
    use: {
        baseURL: 'http://127.0.0.1:5174',
        channel: 'msedge',
        launchOptions: {args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']},
    },
    projects: [
        {name: 'desktop', use: {viewport: {width: 1440, height: 960}}},
        {name: 'phone', use: {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true}},
    ],
    webServer: {command: 'npm run dev:lan', url: 'http://127.0.0.1:5174', reuseExistingServer: true, timeout: 60000},
});
