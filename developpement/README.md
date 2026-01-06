# Test et développement de l'API Geocaptcha

Pour construire une stack Geocaptcha complète, en générant un jeu de donnée par défaut, utilisez cette commande à partir du dossier `developpement/`

console 1:
 ```bash
  USERID=1000 docker compose -f compose-backends.yaml  up
```

console 2:
̀```bash
  INITIAL_DATA=true docker compose -f compose-middlewares.yaml up
```

A noter : fichier .env.garage contiendra les credentials S3 pour l'accès au bucket geocaptcha.

La suite de la documentation est disponible ici : [configuration déploiement docker compose](../doc/deploy-docker.md).
