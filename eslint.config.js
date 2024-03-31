import js from '@eslint/js';
import globals from 'globals';
import mochaPlugin from 'eslint-plugin-mocha';
import eslintConfigPrettier from 'eslint-config-prettier';
import eslintPluginPrettier from 'eslint-plugin-prettier';

export default [
  js.configs.recommended,
  mochaPlugin.configs.flat.recommended,
  // airbnbConfig.extends,
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
    linterOptions: {
      noInlineConfig: true,
      reportUnusedDisableDirectives: 'error',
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
    files: ['static/**/*.js'],
    languageOptions: {
      sourceType: 'script',
      globals: {
        ...globals.browser,
      },
    },
    linterOptions: {
      noInlineConfig: false,
    },
  },
  {
    ignores: ['node_modules/**', 'qa/**'],
  },
  {
    ...eslintConfigPrettier,
    plugins: {
      ...eslintConfigPrettier.plugins,
      prettier: eslintPluginPrettier,
    },
    rules: {
      ...eslintConfigPrettier.rules,
      'prettier/prettier': [
        'error',
        {
          singleQuote: true,
        },
      ],
      'arrow-body-style': 'off',
      'prefer-arrow-callback': 'off',
    },
  },
];
