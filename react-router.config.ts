import type { Config } from '@react-router/dev/config';
import { env } from 'node:process';

export default {
    ssr: false,
    basename: env.CUBETORIAL_BASE_PATH || '/',
} satisfies Config;
