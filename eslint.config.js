import js from '@eslint/js';
import globals from 'globals';

export default [
  {
    ignores: [
      '**/node_modules/**',
      'client/dist/**',
      '.local/**',
      'archive/**',
      'archive-candidates/**'
    ]
  },
  js.configs.recommended,
  {
    files: [
      'client/src/**/*.{js,jsx}',
      'server/src/**/*.js',
      'shared/**/*.js',
      'scripts/**/*.js',
      'api/**/*.js',
      'tests/**/*.js',
      'server/tests/**/*.js'
    ],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: { ...globals.browser, ...globals.node }
    },
    rules: {
      'no-unused-vars': 'off'
    }
  }
];
