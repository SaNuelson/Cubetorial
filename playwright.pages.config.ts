import { defineConfig } from '@playwright/test';

export default defineConfig({
    testDir: './tests/pages',
    timeout: 45000,
    use: {
        browserName: 'chromium',
        launchOptions: {args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']},
    },
});
