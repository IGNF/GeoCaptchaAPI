# Tests fonctionnels de l'API

## Exécution des tests 

**Exécution partielle** (typiquement pour déboguer un point particulier):
```
$ LOG_LEVEL='debug' npx mocha test/utils/utils.test.js
```

**Exécution complète** (pour les workflows CI / CD) :
```
$ npm run test
```

## Couverture du code

Comme le problème CommonJS versus Module n'est pas traité par NYC (https://github.com/istanbuljs/nyc/issues/1353), on se reporte sur le fork C8

**Evaluation de la couverture du code** :
```
$ npm run coverage
```

construit (ou met à jour) le répertoire qa/coverage

le fichier root est qa/coverage/index.html


## Utilisation des librairies :

- Mocha => Exécution des tests
- Chai => librairie pour les assertions (expect...)
- Sinon => bouchonnage

# Maintenance des tests

## Organisation des fichiers :

- répertoire de base des tests : /test
  - il contient :
    - tests.js => ordonnancement des tests
    - api.js => fichier de base centralisant les utilitaires / à lancer dans chaque test
- répertoire des artefacts : /test/fixtures
  - il contient toutes les ressources nécessaires à l'exécution des tests qui sont réutilisées plusieurs fois
- **/*.test.js
  - tous les fichiers de test
  - ils doivent être développés pour être exécutés indépendamment les uns des autres

## Organisation d'un fichier de test

### Initialisation des tests

- la librairie api.js doit être exécutée au moins une fois pour les tests
- elle est responsable de :
  - mettre le niveau de LOG à "none" pour ne faire apparaître que les messages Mocha (rappel, il est possible de lancer le test en mode debug, cf. plus haut)
  - il initie et/ou vérifie les variables d'env. nécessaires (cf. tableau)


variable | exemple | commentaire
----- | ----- | -----
TEST_MOCK | true | true (bouchons activés) ou false (pas de bouchon)
TEST_API | expressjs | expressjs (Mocha lance Express) ou remote (les tests sont lancés sur un Endpoint existant)
TEST_BASE_URL | /api/v1 | base path des routes de l'API
TEST_PROXY | true | true: Proxy, false: pas de proxy
TEST_PROXY_URL | '' | si TEST_PROXY est à true, doit contenir l'URL du Proxy mandataire à utiliser par Mocha mais pas par le code applicatif

### Organisation des tests fonctionnels dans un fichier de test (*.test.js)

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
      if (api.is_backends_mocked()) {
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
      if (api.is_backends_mocked()) {
        sandbox.restore();
      }
    });
  });
});
```
