# Chart helm pour le déploiement de whoami

## Description

Ce chart helm a été généré à l'aide de la commande `helm create whoami` puis adapté (ça pique les yeux mais il y a peu de modification à faire).

## Principaux fichiers

| Fichier                                                | Description                                                                                                 | Remarques                                                                                                                                                                                                                                                                                                         |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [values.yaml](values.yaml)                             | Paramètres disponibles                                                                                      | Par rapport au modèle, modification de l'image (`nginx` -> `containous/whoami`) et du modèle de configuration `Ingress` (reverse proxy / load balancer au niveau http)                                                                                                                                            |
| [templates/deployment.yaml](templates/deployment.yaml) | Template pour le **[Deployment](https://kubernetes.io/fr/docs/concepts/workloads/controllers/deployment/)** | Assure la création des **Pods** pour une application stateless  (voir [Workload Resources](https://kubernetes.io/docs/concepts/workloads/controllers/), il y aussi des `StatefulSet` pour une application telle PostgreSQL, des `DaemonSet` pour des applications s'exécutant sur tous les noeuds Kubernetes,...) |
| [templates/service.yaml](templates/service.yaml)       | Template pour le **[Service](https://kubernetes.io/docs/concepts/services-networking/service/)**            | LoadBalancer L4 (au niveau TCP) sur les **Pods**                                                                                                                                                                                                                                                                  |
| [templates/ingress.yaml](templates/ingress.yaml)       | Template pour l'**[Ingress](https://kubernetes.io/docs/concepts/services-networking/ingress/)**             | Reverse proxy L7 pour l'exposition en HTTPS                                                                                                                                                                                                                                                                       |

## Autres fichiers

| Fichier                                                        | Description                                                                                                                       | Remarques                                                         |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| [templates/serviceaccount.yaml](templates/serviceaccount.yaml) | Template pour le [ServiceAccount](https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/)            | **Utile ici?**                                                    |
| [templates/hpa.yaml](templates/hpa.yaml)                       | Template pour l'[HorizontalPodAutoscaler](https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale-walkthrough/) | Assure l'auto-scale sur le **Deployment** en fonction de métrique |
| [templates/NOTES.txt](templates/NOTES.txt)                     | Template pour le message helm post installation                                                                                   |                                                                   |

