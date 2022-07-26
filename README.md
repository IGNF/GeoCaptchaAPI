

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

