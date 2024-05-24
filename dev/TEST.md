# Tests avec Cypress

## Prérequis

Configurer le `baseUrl` dans [cypress.config.js](../../cypress.config.js) specifique à votre installation :

```js
baseUrl: "https://localhost:3000",
```

Exécuter si première utilisation de cypress :

```sh
npx cypress install [--force]
```

> Configuration supplémentaire pour Linux sous wsl2 : 
> 
> Installation de XLaunch, outil permettant d'exécuter un programme graphique depuis wsl2 : https://nickymeuleman.netlify.app/blog/gui-on-wsl2-cypress

## Exécution des tests

> Vous trouverez les commandes complètes de cypress ci-après et des commandes raccourcies dans le package.json

Ouvrir l'interface de pilotage de cypress :

```sh
npx cypress open
```

Exécuter les tests (mode `headless`, sans visuel) :

```sh
# le mode headless (--headless) est activé par défaut
npx cypress run --browser firefox
```

Exécuter les tests (mode `headed`, avec visuel) :

```sh
npx cypress run --browser firefox --headed
```

> Le navigateur sur lequel on souhaite exécuter les tests doit être installé sur votre machine.
>
> Liste de navigateurs supportés : https://docs.cypress.io/guides/guides/launching-browsers#Browsers


## Divers

### Exemples

- https://docs.cypress.io/examples/recipes
- https://learn.cypress.io/real-world-examples

### Structure des tests :

```js
// cypress/e2e/example.cy.js

describe("Description d'une suite de tests", () => {
    context("Un ensemble de tests qui sont regroupés par un contexte particulier (par ex. utilisateur connecté ou non) (optionnel)", () => {
        it("(it ou specify) un scenario représenté par une suite de tâches et vérification d'un comportement attendu (quelque chose qui se passe quand l'utilisateur effectue une action)", () => {
            ...
        })
    })
})
```



Voir les exemples dans [/cypress/e2e](../../cypress/e2e/)

> En savoir plus : https://docs.cypress.io/guides/core-concepts/writing-and-organizing-tests#Test-Structure