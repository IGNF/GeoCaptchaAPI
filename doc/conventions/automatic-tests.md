# Tests fonctionnels de l'application

## l'essentiel 

- Vérifiez que tous les tests passent localement avec la commande :

```bash
npm run test
```

## Tests côté Backend

Le framework de tests utilisé est Mocha.

Chai est utilisé en complément pour les gestion des assertions (expect...)

Sinon est utilisé pour gérer les bouchons


### Exécution des tests 

**Exécution partielle** (typiquement pour déboguer un point particulier):
```
$ LOG_LEVEL='debug' npx mocha test/utils/utils.test.js
```

**Exécution complète** (pour les workflows CI / CD) :
```
$ npm run test
```

### Couverture du code

Comme le problème CommonJS versus Module n'est pas traité par NYC (https://github.com/istanbuljs/nyc/issues/1353), on se reporte sur le fork C8

**Evaluation de la couverture du code** :
```
$ npm run coverage
```

construit (ou met à jour) le répertoire qa/coverage

le fichier root est qa/coverage/index.html


### Maintenance des tests

#### Organisation des fichiers :

- répertoire de base des tests : /test
  - il contient :
    - tests.js => ordonnancement des tests
    - api.js => fichier de base centralisant les utilitaires / à lancer dans chaque test
- répertoire des artefacts : /test/fixtures
  - il contient toutes les ressources nécessaires à l'exécution des tests qui sont réutilisées plusieurs fois
- **/*.test.js
  - tous les fichiers de test
  - ils doivent être développés pour être exécutés indépendamment les uns des autres

#### Organisation d'un fichier de test

##### Initialisation des tests

- la librairie api.js doit être exécutée au moins une fois pour les tests
- elle est responsable de :
  - mettre le niveau de LOG à "silent" pour ne faire apparaître que les messages Mocha (rappel, il est possible de lancer le test en mode debug, cf. plus haut)
  - il initie et/ou vérifie les variables d'env. nécessaires (cf. tableau)


variable | exemple | commentaire
----- | ----- | -----
TEST_MOCK | true | true (bouchons activés) ou false (pas de bouchon)
TEST_API | expressjs | expressjs (Mocha lance Express) ou remote (les tests sont lancés sur un Endpoint existant)
TEST_BASE_URL | /api/v1 | base path des routes de l'API
TEST_PROXY | true | true: Proxy, false: pas de proxy
TEST_PROXY_URL | '' | si TEST_PROXY est à true, doit contenir l'URL du Proxy mandataire à utiliser par Mocha mais pas par le code applicatif

#### Organisation des tests fonctionnels dans un fichier de test (*.test.js)

Squelette d'un fichier de test :
```
import api from '../api.js';

import sinon from 'sinon';

import oneglobals from '../../src/utils/oneglobals.js';
import onelogs from '../../src/utils/onelogs.js';
onelogs.setLogLevel('debug');

/**************************************/
/* declaration des variables globales */
/**************************************/

...

/* declaration de la cible des tests (unique par fichier) */
describe('ADMIN / KINGPIN TEST SUITE', function () {

  /* declaration d'un contexte de test (permet de regrouper les tests pour faciliter la lecture du rapport */
  context('POST one new kingpin ', function () {

    /* declaration du bouchon */
    let sandbox = null;
    /* tâches de préparation du test */
    before('stubbing', function () {

      /* vérifier que le bouchon doit être généré */
        /* définition de la sandbox des bouchons */
        sandbox = sinon.createSandbox();

        /* definition des bouchons pour MongoDB */
        const stubFindUser = sandbox.stub(mdb, 'findUserCredentials');
        stubFindUser
          .withArgs(_admin_user.appId, _admin_user.apiKey)
          .callsFake(async () => {
            return 'admin';
          });

        ...

        /* definition des bouchons pour stockage Objet */
        const stubPutTile = sandbox.stub(s3gw, 'putObject');
        stubPutTile.callsFake(async () => {
          return tileInfo;
        });

        ...

        /* définition d'un bouchon pour les services Géoplateforme */
        // WMTS GET
        const stubWMTSGet = sandbox.stub(wmts, 'tile');
        stubWMTSGet.callsFake(async () => {
          return readFileSync('./test/fixtures/test.png');
        });

        ...
      }
    });

    /* déclaration d'un test */
    it('with available parameters, it responds with success', async function () {
      await api.endpoint
        .post(`${api.base_path}/admin/kingpin`)
        .set('x-app-id', _admin_user.appId)
        .set('x-api-key', _admin_user.apiKey)
        .send(mdbFixtures.oneInKingpin)
        .expect(201)
        .expect(/"msg":"kingpin added or updated"/);
    });

    ...

    /* nettoyage du contexte de test*/
    after('restore stubbed', function () {
        sandbox.restore();
    });
  });
});
```

## Tests de la librairie cliente 

Le framework de test utilisé est Cypress.

### Prérequis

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

### Exécution des tests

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


### Divers

#### Exemples

- https://docs.cypress.io/examples/recipes
- https://learn.cypress.io/real-world-examples


#### Structure des tests :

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