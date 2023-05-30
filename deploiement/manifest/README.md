# Déploiement avec Kustomize

## Mise en garde

Ces fichiers correspondent à un premier test de déploiement réalisé **sans helm**. Ils sont conservés pour trace. Il est préférable de faire l'effort d'utiliser helm pour homogénéiser la gestion des paramètres (et avoir plus d'option).

## Principaux fichiers

* [whoami/deployment.yaml](whoami/deployment.yaml) : Le déploiement pour les Pods
* [whoami/service.yaml](whoami/service.yaml) : Le service devant les pods
* [whoami/ingress.yaml](whoami/ingress.yaml) : L'exposition du service au niveau du LB
* [whoami/kustomization.yaml](whoami/kustomization.yaml) : L'assemblage

## Utilisation

Avec [Kustomize](https://kustomize.io/) intégré au client [kubectl](https://kubernetes.io/fr/docs/tasks/tools/install-kubectl/), nous aurions l'intégration suivante au niveau `.gitlab-ci.yaml` :

```yaml
image:
  name: alpine/k8s:1.23.7

deploy:
  stage: deploy
  script:
  - kubectl config use-context commun/cluster-agent:deploy
  - kubectl -n commun apply -k manifest/whoami
  - kubectl -n commun get pods,svc
```

