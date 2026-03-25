# Test et développement de l'API Geocaptcha

## construction

Pour construire une stack Geocaptcha complète, en générant un jeu de donnée par défaut, utilisez cette commande à partir du dossier `developpement/`

```bash
  INITIAL_DATA=true docker compose  up -d
```

La suite de la documentation est disponible ici : [configuration déploiement docker compose](../doc/deploy-docker.md).


## Utilisation de toxiproxy pour test le mode fallback

Un compose alternatif `compose-toxy.yaml` est disponible afin de tester le mode fallback. Il utilise des briques toxiproxy pour autoriser ou non les flux entre les conteneurs d'API et les backends.

Voici le schéma de cette stack :

```ascii
                                                                 +-------+
                                         +-----------+  +------->|       |              
                                         | toxiProxy |  |        | Mongo |              
                       +-------+         |           |  |    +-->|       |              
                  +--->| API_1 |------------>8666-------+    |   +-------+              
                  |    +-------+------+  |           |       |                          
     +-------+    |                   +----->9666--------+   |                          
---->| FRONT |----|                      |           |   |   |
     +-------+    |                   +----->8777--------|---+   +-------+
                  |    +-------+------+  |           |   +------>|       |
                  +--->| API_2 |------------>9777--+ |           |  S3   |              
                       +-------+         |         +------------>|       |              
                                         +-----------+           +-------+              
```

Pour activer les flux dans toxiProxy : 

```bash
curl -x '' -X POST localhost:8474/proxies -d '{
  "name": "mongo-app1",
  "listen": "0.0.0.0:8666",
  "upstream": "mongo:27017"
}'
curl -x '' -X POST localhost:8474/proxies -d '{
  "name": "s3-app1",
  "listen": "0.0.0.0:8777",
  "upstream": "mongo:27017"
}'
curl -x '' -X POST localhost:8474/proxies -d '{
  "name": "mongo-app2",
  "listen": "0.0.0.0:9666",
  "upstream": "garage:3900"
}'
curl -x '' -X POST localhost:8474/proxies -d '{
  "name": "s3-app2",
  "listen": "0.0.0.0:9777",
  "upstream": "garage:3900"
}'
```

Pour visualiser les flux proxy :; 

```bash
curl -x '' -X GET localhost:8474/proxies | jq
```

On peut ensuite couper les flux un par un, par exemple ici le flux app_1 => mongo:

```bash
curl -x '' -X POST localhost:8474/proxies/mongo-app1/toxics -d '{
  "name": "cut",
  "type": "timeout",
  "toxicity": 1.0,
  "attributes": { "timeout": 0 }
}'
```

Et pour enlever cette restriction : 

```bash
curl -x '' -X DELETE localhost:8474/proxies/mongo-app1/toxics/cut
```

