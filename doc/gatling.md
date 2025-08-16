# Définition du test de performance

## Scénario

Répartition des requêtes :

- healthcheck => 1%
  - 1 requête :
    - T0 : /health
      - assertion : parse du JSON
- Kingpin => 89 %
  - à chaque occurrence, un nouveau cuser est utilisé dans la liste des cusers disponible
  - 4 requêtes successives depuis une même session d'un cuser:
    - T0 : /challenge
      - pré-requis : utiliser le referer du appId
      - assertion: parse du challengeId
    - T1 : /challenge/:id
      - pré-requis : utiliser le referer du appId
      - assertion: récupération d'un buffer
    - T2 + alea (5 et 20 secondes) : /challenge/:id/attempt
      - pré-requis : utiliser le referer du appId
      - assertion: parse du JSON
    - T3 + alea (30 secondes) : /challenge/:id/validation
      - pré-requis : authentification avec appid / apiKey, utiliser le referer
      - assertion : parse du JSON
- Quiz => 10 %
  - à chaque occurrence, un nouveau cuser est utilisé dans la liste des cusers disponible
  - 4 requêtes successives depuis une même session d'un cuser:
    - T0 : /challenge
    - T1 : /challenge/:id
    - T2 + alea (5 et 20 secondes) : /challenge/:id/attempt
    - T3 + alea (30 secondes) : /challenge/:id/validation

## (optionnel) Exécution de tests des endpoints avant le test de charge

à partir du code source :

```bash
 npx gatling run --sources-folder test/performance/src --resources-folder test/performance/resources vu=5 scenario=scnHealthcheck testType=stress

 npx gatling run --sources-folder test/performance/src --resources-folder test/performance/resources vu=5 scenario=scnQuiz testType=stress

 npx gatling run --sources-folder test/performance/src --resources-folder test/performance/resources vu=5 scenario=scnKingpin testType=stress
```

à partir de l'image Docker :

```bash
 docker run geocaptcha-gatling:latest vu=5 scenario=scnHealthcheck testType=stress targetEnv=PROD

 docker run geocaptcha-gatling:latest vu=5 scenario=scnQuiz testType=stress targetEnv=PROD

 docker run geocaptcha-gatling:latest vu=5 scenario=scnKingpin testType=stress targetEnv=PROD
```

## (optionnel) Génération de cusers à la volée avant le test de charge

construire les variables d'environnement ad hoc en positionnant les variables suivantes dans le fichier .env à la racine du projet :

variable | exemple | commentaire
----- | ----- | -----
API_ENDPOINT | https://geocaptcha.ign.fr | endpoint du Geocaptcha, si pas de valeur http://127.0.0.1:3000 sera utilisé
NODE_PORT | 443 | port TCP du service Géocaptcha
API_BASE_URL | /api/v1 | path de l'API
ADMIN_API_ID | admin | compte administrateur pouvant créer des cusers
ADMIN_API_KEY | ***************** | clef du compte admin
NB_CUSERS | 10 | nombre de cusers à créer


```bash
 node test/performance/src/prepare-data.js
```

Un fichier JSON est créé dans le répertoire test/performance/resources/cusers.json

Il pourra être utilisé par Gatling pendant le test de charge


## lancer le test de charge

```bash
 docker run -v $PWD/test/performance/resources/cusers.json:/home/node/app/test/performance/resources/cusers.json -v $PWD/target:/home/node/app/target geocaptcha-gatling:latest vu=5 durationMinutes=1 scenario=scnAPILoad testType=capacity targetEnv=PROD
```

- targetEnv = PROD => on interroge le service en production
- tertType = capacity => montée en charge par paliers
- nombre de virtual users (vu) au démarrage : 10 (non paramétrable)
- vu = 5 (5 virtual users ajoutés à chaque palier)
- durationMinutes=10 (durée d'un palier: 10 minutes)


Les résultats sont stockés dans le répertoire target/gatling/jssimulation...


## Exemple de rapport

résultats bruts en console et un fichier html généré dans le répertoire target

```
---- Requests -----------------------------------------------------------------------|---Total---|-----OK----|----KO----
> Global                                                                             |        20 |        20 |         0
> kingpin / kingpin / new Kingpin challenge                                          |         3 |         3 |         0
> kingpin / kingpin / Kingpin Image                                                  |         3 |         3 |         0
> kingpin / kingpin / Kingpin Attempt                                                |         3 |         3 |         0
> quiz / quiz / new Quiz challenge                                                   |         2 |         2 |         0
> quiz / quiz / Quiz question                                                        |         2 |         2 |         0
> quiz / quiz / Quiz Attempt                                                         |         2 |         2 |         0
> kingpin / kingpin / Kingpin Validation                                             |         3 |         3 |         0
> quiz / quiz / Quiz Validation                                                      |         2 |         2 |         0

---- charge API --------------------------------------------------------------------------------------------------------
[###############################################################################################################]   100%
          waiting:         0 / active:         0  / done:         5
========================================================================================================================

Parsing log file(s)...
Parsing log file(s) done in 0s.
Generating reports...

========================================================================================================================
---- Global Information -------------------------------------------------------------|---Total---|-----OK----|----KO----
> request count                                                                      |        20 |        20 |         -
> min response time (ms)                                                             |         7 |         7 |         -
> max response time (ms)                                                             |       339 |       339 |         -
> mean response time (ms)                                                            |        68 |        68 |         -
> response time std deviation (ms)                                                   |        78 |        78 |         -
> response time 50th percentile (ms)                                                 |        45 |        45 |         -
> response time 75th percentile (ms)                                                 |        83 |        83 |         -
> response time 95th percentile (ms)                                                 |       339 |       339 |         -
> response time 99th percentile (ms)                                                 |       339 |       339 |         -
> mean throughput (rps)                                                              |      0.08 |      0.08 |         -
---- Response Time Distribution ----------------------------------------------------------------------------------------
> OK: t < 800 ms                                                                                             20   (100%)
> OK: 800 ms <= t < 1200 ms                                                                                   0     (0%)
> OK: t >= 1200 ms                                                                                            0     (0%)
> KO                                                                                                          0     (0%)
========================================================================================================================

Reports generated, please open the following file: file:///home/msq/sources/GeocaptchaAPI/target/gatling/jssimulation-20250717163127217/index.html
Global: 90th percentile of response time is less than 500.0 : true (actual : 177.0)
Global: percentage of failed events is less than 5.0 : true (actual : 0.0)
```

## (optionnel) construire une image gatling avec les scénarios

$ docker build --build-arg https_proxy=http://proxy.ign.fr:3128/ -f Dockerfile.gatling -t geocaptcha-gatling:latest .

adapter au contexte avec les arguments build-arg ...


