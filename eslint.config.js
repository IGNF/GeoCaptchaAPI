import js from '@eslint/js';
import globals from 'globals';
import mochaPlugin from 'eslint-plugin-mocha';
import { defineConfig } from 'eslint/config';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';

export default defineConfig([
  js.configs.recommended,
  mochaPlugin.configs.recommended,
  eslintPluginPrettierRecommended,
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
    linterOptions: {
      noInlineConfig: true,
      reportUnusedDisableDirectives: 'error',
      reportUnusedInlineConfigs: 'error',
    },
  },
  {
    files: ['**/*.cjs'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: {
        console: 'true',
      },
    },
    linterOptions: {
      noInlineConfig: true,
      reportUnusedDisableDirectives: 'error',
      reportUnusedInlineConfigs: 'error',
    },
  },
  {
    files: ['dev/images/mongo-init/**/*.js', 'dev/utils/**/*.js'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: {
        console: 'true',
      },
    },
  },
  {
    files: ['src/ui/**/*.js'],
    languageOptions: {
      sourceType: 'module',
      globals: {
        ...globals.browser,
      },
    },
    linterOptions: {
      noInlineConfig: false,
      reportUnusedDisableDirectives: 'error',
      reportUnusedInlineConfigs: 'error',
    },
  },
  {
    files: ['cypress/**/*.js'],
    languageOptions: {
      sourceType: 'module',
      globals: {
        cy: true,
      },
    },
    linterOptions: {
      noInlineConfig: false,
      reportUnusedDisableDirectives: 'error',
      reportUnusedInlineConfigs: 'error',
    },
  },
  {
    ignores: ['node_modules/**', 'qa/**', 'static/**'],
  },
  {
    plugins: {
      js,
    },
    rules: {
      'prettier/prettier': [
        'error',
        {
          singleQuote: true,
          plugins: ['prettier-plugin-brace-style'], // ajoute le formatage stroustrup à Prettier
          braceStyle: 'stroustrup',
          printWidth: 120,
        },
      ],
    },
  },
]);
