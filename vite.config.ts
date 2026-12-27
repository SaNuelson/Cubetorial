import { reactRouter } from '@react-router/dev/vite';
import { defineConfig } from 'vite';
import { env } from 'node:process';

export default defineConfig({
    base: env.CUBETORIAL_BASE_PATH || '/',
    plugins: [reactRouter()],
});
