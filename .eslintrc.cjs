module.exports = {
  "env": {
    "es2021": true,
    "node": true,
  },
  "extends": [
    "eslint:recommended",
    "airbnb-base",
    "plugin:mocha/recommended",
    "plugin:import/recommended",
  ],
  "parserOptions": {
    "ecmaVersion": "latest",
    "sourceType": "module"
  },
  "rules": {
    "brace-style": ["error", "stroustrup"],
    "import/extensions": ["error", "always"],
    //"max-len": ["error", { ignoreComments: true, codes: 100 }],
    "no-mocha-arrows": "off",
  },
  plugins: [
    "mocha",
  ],
}
