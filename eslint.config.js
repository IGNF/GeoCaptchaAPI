import js from "@eslint/js";
import mocha from "eslint-plugin-mocha";

export default [
  js.configs.recommended,
  {
    files: ["src/**/*.js"],
    ignores: ["src/**/*-client.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
    },
    rules: {
      "semi": "error",
      "no-unused-vars": "error",
      "brace-style": ["error", "stroustrup"],
      //"import/extensions": ["error", { ignorePackages: false }],
      "max-len": ["error", { code: 100, ignoreComments: true }],
    },
    plugins: {
      mocha, 
    },
    linterOptions: {
      reportUnusedDisableDirectives: true
    },
  },
  {
    files: ["src/**/*-client.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "script",
    },
    rules: {
      "semi": "error",
      "no-unused-vars": "error",
      "brace-style": ["error", "stroustrup"],
      //"import/extensions": ["error", { ignorePackages: false }],
      "max-len": ["error", { code: 100, ignoreComments: true }],
    },
    linterOptions: {
      reportUnusedDisableDirectives: true
    },
  },
];
