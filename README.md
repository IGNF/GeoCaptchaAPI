

# GeoCaptcha


dépôt GIT : ~~ssh://git@gitlab.forge-geoportail.ign.fr:10022/geomsq/GeoCaptcha.git~~
On préférera la version HTTPS, http://gitlab.forge-geoportail.ign.fr/geomsq/GeoCaptcha.git  celle ci étant plus largement utilisé à l'extérieur.
Pour pouvoir l'utiliser de façon plus sécurisée, il faut bien créer un **Access-token** dans gitlab, à utiliser en lieu et place de son mot de passe.

DEV.md => construire l'env. de dév. sur son PC

Node.JS : Latest LTS Version: 16.14.2 (includes npm 8.5.0)

J'ai commencé un embryon de CI/CD sur le Jenkins d'IDE.
 - Image docker : Dockerfile
 - pipeline CI : Jenkinsfile : http://jenkins.ide.ign.fr/job/Geocaptcha/ ce pipeline build à partir d'un Jenkinsfile présent à la racine (quelque soit la branche)
 - le déploiement sur https://geocaptcha.ide.ign.fr est intégré au projet IDE : http://gitlab.forge-geoportail.ign.fr/geoportail/exploitation.git



## URL utilisateur :

### interface utilisateur :

```
http://localhost:3000/
```


### API côté serveur


***Documentation OpenAPI***

```
http://localhost:3000/api-doc/
```


***Endpoint de l'API***

```
http://localhost:3000/api/v1
```


### gestion de la configuration :

Installation de node-config pour gérer la configuration dans les applicatifs

Le répertoire config contient :

- default.json qui contient la structure de la configuration sans les secrets
- local.json qui contient les secrets et les éléments de configuration locaux


Le fichier local.json n'est pas versionné, voici un template à utiliser pour un env. de test local à sa machine :
```
const config = {
  challenges:
  {
    host: 'mongo-srv.local',
    ro_password: '*~G.2*?S@765l!',
    rw_password: '?BiJk;@"SJ/pq4'
  },
  tiles:
  {
    host: 'minio-srv.local',
    ro_access_key: '1Gcc62Vf7krrZrarK5aU7C3WqDVAb13Xy',
    ro_secret_key: 'L3yiqjNnchupe8vxh3bgq2Ytzh9aENSCNrpCdJhMXPhMTJaJuA1C',
    rw_access_key: 'wfu5MmvJO8UR1U7kzIRdvI0tJvlOl0ex73pUDiB5dbrXZQEmBc',
    rw_secret_key: 'jma7GHWffCKVud3ZDxuswdJgNxYWkiRcQgHEObuTZnppXPXBAd'
  }
};

module.exports = config;
```
