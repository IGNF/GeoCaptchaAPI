/* eslint import/no-extraneous-dependencies: ["error", {"devDependencies": true}] */
import js from '@eslint/js';
import mochaConfig from 'eslint-plugin-mocha';
import globals from 'globals';

// eslintrc -> flat config conversion
import { FlatCompat } from '@eslint/eslintrc';
// import path from "path";
// import { fileURLToPath } from "url";

// mimic CommonJS variables -- not needed if using CommonJS
// const __filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(__filename);

const compat = new FlatCompat({
  // baseDirectory: __dirname,                  // optional; default: process.cwd()
  // resolvePluginsRelativeTo: __dirname,       // optional
  recommendedConfig: js.configs.recommended, // optional unless you're using "eslint:recommended"
  // allConfig: js.configs.all, // optional unless you're using "eslint:all"
});

/** @type {import('eslint').Linter.FlatConfig[]} */
export default [
  js.configs.recommended,
  ...compat.extends('airbnb-base'),
  // mochaConfig,
  {
    ignores: ['node_modules/**'],
  },
  {
    files: ['src/**/*.js'],
    languageOptions: {
      ecmaVersion: 2021,
      sourceType: 'module',
    },
    rules: {
      semi: 'error',
      'prefer-const': 'error',
      'arrow-body-style': ['error', 'always'],
      'brace-style': ['error', 'stroustrup'],
      'import/extensions': ['error', 'always'],
      'import/no-named-as-default': 'off',
      'import/no-named-as-default-member': 'off',
      // "no-mocha-arrows": ["error", "always"],
    },
    plugins: {
      mocha: mochaConfig,
    },
  },
  {
    files: ['static/**/*.js'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: {
        ...globals.browser,
      },
    },
    rules: {
      semi: 'error',
      'prefer-const': 'error',
      'arrow-body-style': ['error', 'always'],
      'brace-style': ['error', 'stroustrup'],
      'import/extensions': ['error', 'always'],
      // "no-mocha-arrows": ["error", "always"],
    },
  },
];
