import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import hooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
    {
        ignores: [
            'dist/**',
            'playwright-report/**',
            'test-results/**',
            'coverage/**',
            'src/lib/api/generated/**',
        ],
    },
    js.configs.recommended,
    tseslint.configs.recommended,
    { languageOptions: { globals: { ...globals.browser, ...globals.node } } },
    {
        files: ['src/**/*.tsx'],
        plugins: { 'react-hooks': hooks },
        rules: {
            'react-hooks/rules-of-hooks': 'error',
            'react-hooks/exhaustive-deps': 'error',
        },
    },
    {
        files: ['src/**/*.ts', 'src/**/*.tsx'],
        ignores: ['src/lib/api/**'],
        rules: {
            'no-restricted-imports': [
                'error',
                {
                    paths: [
                        {
                            name: 'axios',
                            message: 'Use the shared client in src/lib/api.',
                        },
                    ],
                },
            ],
        },
    },
    {
        files: ['src/{components,lib,config,hooks,types}/**/*.{ts,tsx}'],
        ignores: ['src/lib/api/**'],
        rules: {
            'no-restricted-imports': [
                'error',
                {
                    paths: [
                        {
                            name: 'axios',
                            message: 'Use the shared client in src/lib/api.',
                        },
                    ],
                    patterns: [
                        {
                            group: [
                                '**/features',
                                '**/features/**',
                                '**/app',
                                '**/app/**',
                            ],
                            message:
                                'Shared modules cannot depend on feature or app composition.',
                        },
                    ],
                },
            ],
        },
    },
    {
        files: ['src/lib/api/**/*.{ts,tsx}'],
        rules: {
            'no-restricted-imports': [
                'error',
                {
                    patterns: [
                        {
                            group: [
                                '**/features',
                                '**/features/**',
                                '**/app',
                                '**/app/**',
                            ],
                            message:
                                'Shared infrastructure cannot depend on feature or app composition.',
                        },
                    ],
                },
            ],
        },
    },
    prettier,
);
