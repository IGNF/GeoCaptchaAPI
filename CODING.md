# Mémo de code

Ce document résume les conventions à respecter dans GeoCaptchaAPI.

## Périmètre

- API Node.js/Express du projet GéoCaptcha
- Point d'entrée principal : [src/app.js](src/app.js)
- Spécification OpenAPI : [src/spec/geocaptcha-openapi.yaml](src/spec/geocaptcha-openapi.yaml)
- Génération de l'interface cliente : [src/ui/build.js](src/ui/build.js)

## Règles de code

- Node.js `>=20`
- JavaScript en modules ES
- Indentation à 2 espaces pour JavaScript, JSON et CSS
- Indentation à 4 espaces pour Markdown et YAML
- Guillemets simples en JavaScript
- Point-virgule obligatoire
- Préférer `const` puis `let`; éviter `var` dans le nouveau code
- Accolades explicites et style Stroustrup pour les blocs
- Conserver le style local des fichiers historiques
- Maintenir la JSDoc des API publiques et la cohérence de la documentation OpenAPI

## Vérifications

- `npm run lint`
- `npm run stylelint`
- `npm run test`
- `npm run coverage`
- `npm run openapi`
- `npm run api-doc`

## Références

- Guide de contribution : [CONTRIBUTING.md](CONTRIBUTING.md)
- Règles de style : [doc/conventions/styles.md](doc/conventions/styles.md)
- Tests automatiques : [doc/conventions/automatic-tests.md](doc/conventions/automatic-tests.md)
- Tests manuels : [doc/conventions/manuals-tests.md](doc/conventions/manuals-tests.md)