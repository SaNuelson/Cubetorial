import js from '@eslint/js';
import ts from 'typescript-eslint';
import hooks from 'eslint-plugin-react-hooks';

export default ts.config(
    {ignores: ['build/**', 'dist/**', '.react-router/**', 'test-results/**', 'playwright-report/**', '.idea/**']},
    js.configs.recommended,
    ...ts.configs.recommended,
    {files: ['tools/render-thumbnails.mjs'], languageOptions: {globals: {document: 'readonly'}}},
    {
        files: ['**/*.{ts,tsx}'], plugins: {'react-hooks': hooks}, rules: {
            'react-hooks/rules-of-hooks': 'error', 'react-hooks/exhaustive-deps': 'warn',
        }
    },
);
