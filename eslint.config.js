import js from '@eslint/js';
import globals from 'globals';
import mochaPlugin from 'eslint-plugin-mocha';
import eslintConfigPrettier from 'eslint-config-prettier';
import eslintPluginPrettier from 'eslint-plugin-prettier';

export default [
  js.configs.recommended,
  mochaPlugin.configs.flat.recommended,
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
    files: ['**/*.cjs'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: {
        console: 'true',
      },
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
    files: ['static/**/*.js', 'static/**/*.ejs'],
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
      ...eslintConfigPrettier.plugins, // nécessaire avant intégration plugin Prettier
      prettier: eslintPluginPrettier,
    },
    rules: {
      ...eslintConfigPrettier.rules, // suppression des règles de style proposées par ESLint
      'prettier/prettier': [
        'error',
        {
          singleQuote: true,
          plugins: ['prettier-plugin-brace-style'], // ajoute le formatage stroustrup à Prettier
          braceStyle: 'stroustrup',
        },
      ],
      'arrow-body-style': 'off',
      'prefer-arrow-callback': 'off',
    },
  },
];
