# whoami-deploy

Déploiement de l'image de debug [containous/whoami](https://hub.docker.com/r/containous/whoami) avec helm dans l'usine logicielle :

![screenshot-whoami.png](docs/screenshot-whoami.png)

> Illustration du résultat où le nom du pod est affiché.

## Liens utiles

| Description   | URL                                                                       |
| ------------- | ------------------------------------------------------------------------- |
| URL de DEV    | https://whoami-commun.dev.gpf-tech.ign.fr/                                |
| CI/CD         | https://gitlab.gpf-tech.ign.fr/commun/whoami-deploy/-/pipelines           |
| Dashboard K8S | https://commun-dashboard.dev.gpf-tech.ign.fr/#/workloads?namespace=commun |

## Points clés

* Le fichier [Chart.yaml](Chart.yaml) fait l'assemblage des charts helm
* On utilise ici un seul **chart helm commenté dans le dossier [charts/whoami](charts/whoami/README.md)**
* Le fichier [values.yaml](values.yaml) correspond à la configuration du chart helm pour le déploiement en DEV avec l'UL GPF.
* [.gitlab-ci.yml](.gitlab-ci.yml) est la **configuration GitLab-CI** permettant d'appeler `helm` pour déployer l'application en DEV (Adapté à partir de [commun/deploiement - .gitlab-ci.yml](https://gitlab.gpf-tech.ign.fr/commun/deploiement/-/blob/main/.gitlab-ci.yml))

* L'application est déployée sur l'URL suivante : https://whoami-commun.dev.gpf-tech.ign.fr

## Ressources

* Voir [docs/helm-template.yaml](docs/helm-template.yaml) pour avoir un aperçu des YAML générés par helm (obtenu avec `helm template . > docs/helm-template.yaml`)
* Voir [commun / cluster-agent / Kubernetes](https://gitlab.gpf-tech.ign.fr/commun/cluster-agent/-/clusters) pour comprendre l'origine de `commun/cluster-agent:deploy` utilisé dans [.gitlab-ci.yml](.gitlab-ci.yml)
* Voir [Déploiement avec Kustomize](manifest/README.md) pour comprendre les fichiers générés par helm.


