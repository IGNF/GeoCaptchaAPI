# Définition du test de performance

Cette notice décrit le lancement d'un tir de performance pour évaluer la capacité de l'API en termes de charge

- Un scénario est défini et implémenté pour Gatling
- les commandes sont prévues pour être lancées depuis une VM avec Node.JS, une VM avec Docker ou dans cluster Kubernetes sous la forme d'un Job
- les scripts ont été joués depuis Goole cloud dans une instance GKE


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
    - T3 + alea (2 secondes) : /challenge/:id/validation
      - pré-requis : authentification avec appid / apiKey, utiliser le referer
      - assertion : parse du JSON
- Quiz => 10 %
  - à chaque occurrence, un nouveau cuser est utilisé dans la liste des cusers disponible
  - 4 requêtes successives depuis une même session d'un cuser:
    - T0 : /challenge
    - T1 : /challenge/:id
    - T2 + alea (5 et 20 secondes) : /challenge/:id/attempt
    - T3 + alea (2 secondes) : /challenge/:id/validation


## (optionnel) Exécution de tests des endpoints avant le test de charge

à partir du code source :

```bash
 vu=5 vu0=2 nbRamps=1 duration=2 scenario=scnHealthcheck testType=capacity targetEnv=PROD npx gatling run --sources-folder test/performance/src --resources-folder test/performance/resources

 vu=5 vu0=2 nbRamps=1 duration=2 scenario=scnQuiz testType=capacity targetEnv=PROD npx gatling run --sources-folder test/performance/src --resources-folder test/performance/resources

 vu=5 vu0=2 nbRamps=1 duration=2 scenario=scnKingpin testType=capacity targetEnv=PROD npx gatling run --sources-folder test/performance/src --resources-folder test/performance/resources
```

à partir de l'image Docker :

```bash
$ docker run --env vu=5 --env vu0=2 --env nbRamps=1 --env duration=2 --env scenario=scnHealthcheck --env testType=capacity --env targetEnv=PROD -v $PWD/test/performance/resources/cusers.json:/home/node/app/test/performance/resources/cusers.json -v $PWD/target:/home/node/app/target geocaptcha-gatling:latest geocaptcha-gatling

$ docker run --env vu=5 --env vu0=2 --env nbRamps=1 --env duration=2 --env scenario=scnQuiz --env testType=capacity --env targetEnv=PROD -v $PWD/test/performance/resources/cusers.json:/home/node/app/test/performance/resources/cusers.json -v $PWD/target:/home/node/app/target geocaptcha-gatling:latest geocaptcha-gatling

$ docker run --env vu=5 --env vu0=2 --env nbRamps=1 --env duration=2 --env scenario=scnKingpin --env testType=capacity --env targetEnv=PROD -v $PWD/test/performance/resources/cusers.json:/home/node/app/test/performance/resources/cusers.json -v $PWD/target:/home/node/app/target geocaptcha-gatling:latest geocaptcha-gatling
```

## (optionnel) Génération de cusers à la volée avant le test de charge

construire le fichier .env à la racine du projet avec les variables suivantes :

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


## lancer le test de charge depuis une VM

```bash
 docker run --env vu=5 --env vu0=2 --env nbRamps=1 --env duration=2 --env scenario=scnHealthcheck --env testType=capacity --env targetEnv=PROD -v $PWD/test/performance/resources/cusers.json:/home/node/app/test/performance/resources/cusers.json -v $PWD/target:/home/node/app/target geocaptcha-gatling:latest
```

variable | valeur par défaut (si non positionnée) | commentaire
----- | ----- | ----------
targetEnv | DEV | endpoint ciblé
testType | stress |  type de test Gatling
vu0 | 1 | nombre de virtual users au démarrage
vu |  1  | nombre de virtual users ajoutés à chaque palier
durationMinutes | 1 | durée d'un palier: 3 minutes
nbRamps | 1 | nombre de paliers
scenario | scnAPILoad | scénario exécuté


Les résultats sont stockés dans le répertoire target/gatling/jssimulation... date du test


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


## (optionnel) exécuter depuis un cluster GKE

sur la machine "cloud shell" mise à disposition :

### construire l'image de l'injecteur et la publier sur Artifact (paramètres GKE à adapter au projet)

```bash
 build -f Dockerfile.gatling -t geocaptcha-gatling:latest .
 docker tag geocaptcha-gatling:latest europe-west9-docker.pkg.dev/mars-poc-415815/geocaptcha-images/geocaptcha-gatling:v0.11
 docker push europe-west9-docker.pkg.dev/mars-poc-415815/geocaptcha-images/geocaptcha-gatling:v0.11
```

### construire un namespace gatling :

```ns-gatling.yaml
---
apiVersion: v1
kind: Namespace
metadata:
  name: gatling
```

$ kubectl apply -f ns-gatling.yaml


### peupler les variables du scénario capacity (injection d'utilisateurs par paliers successifs) :

```cm-capacity.yaml
---
apiVersion: v1
kind: ConfigMap
metadata:
  name: capacity
  namespace: gatling
data:
  testType: "capacity"
  targetEnv: "PROD"
  scenario: "scnAPILoad"
  vu0: "1"
  vu: "3"
  durationMinutes: "5"
  nbRamps: "4
```

$ kubectl apply -f cm-capacity.yaml


### récupérer un fichier cusers.json et l'injecter en ConfigMap :

$ kubectl create cm --from-file cusers.json -n gatling


### construire un PVC pour stocker les données et lancer l'injecteur

```job-geocaptcha-gatling.yaml
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: gatling-target-pvc-01
  namespace: gatling
spec:
  accessModes:
    - ReadWriteOnce # Ce volume ne peut être monté en lecture/écriture que par un seul Pod à la fois.
  resources:
    requests:
      storage: 1Gi # Demande 1 Go d'espace de stockage
  # storageClassName: standard # Optionnel: Utilisez la StorageClass par défaut si non spécifié, ou une spécifique si vous en avez une.

---
apiVersion: batch/v1
kind: Job
metadata:
  name: geocaptcha-gatling-job-01
  namespace: gatling
  labels:
    app: geocaptcha-gatling
spec:
  template:
    spec:
      securityContext:
        runAsUser: 1000
        runAsGroup: 1000
        fsGroup: 1000
      containers:
      - name: gatling-container
        image: europe-west9-docker.pkg.dev/mars-poc-415815/geocaptcha-images/geocaptcha-gatling:v0.10
        envFrom:
        - configMapRef:
            name: capacity
        volumeMounts:
        - name: target-volume
          mountPath: /home/node/app/target # Chemin où les résultats de Gatling seront stockés
        - name: cusers-file-volume
          mountPath: /home/node/app/test/performance/resources/cusers.json # Chemin complet incluant le nom du fichier
          subPath: cusers.json # Spécifie de monter seulement le fichier cusers.json de la ConfigMap
          readOnly: true # Monte le volume en lecture seule
      volumes:
      - name: target-volume
        persistentVolumeClaim:
          claimName: gatling-target-pvc-01 # Référence au PVC créé précédemment
      - name: cusers-file-volume
        configMap:
          name: cusers
      restartPolicy: Never
  backoffLimit: 0
```

### construire l'image de reporting :

```default.conf
server {
    listen       80;
    server_name  localhost;

    root /usr/share/nginx/html;
    index index.html;

    location / {
        autoindex on;                # Active le listing
        autoindex_exact_size off;    # Tailles lisibles
        autoindex_localtime on;      # Dates locales

        # Empêcher l’exécution de tout JavaScript
        #add_header Content-Security-Policy "script-src 'none';" always;

        # (Optionnel) autres headers de sécurité
        #add_header X-Content-Type-Options "nosniff" always;
        #add_header X-Frame-Options "DENY" always;
        #add_header X-XSS-Protection "1; mode=block" always;
    }
}
```

```Dockerfile
FROM nginx:alpine

# Supprimer la config par défaut
RUN rm /etc/nginx/conf.d/default.conf

# Ajouter notre config personnalisée
COPY default.conf /etc/nginx/conf.d/
```

```bash
  docker build -t europe-west9-docker.pkg.dev/mars-poc-415815/geocaptcha-images/geocaptcha-report:v0.2 .
  docker push europe-west9-docker.pkg.dev/mars-poc-415815/geocaptcha-images/geocaptcha-report:v0.2
```

### construire le service reporting

```geocaptcha-report.yaml 
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: geocaptcha-report
  namespace: gatling
spec:
  selector:
    matchLabels:
      app: geocaptcha-report
  replicas: 1
  template:
    metadata:
      labels:
        app: geocaptcha-report
    spec:
      containers:
      - name: geocaptcha-report
        image: europe-west9-docker.pkg.dev/mars-poc-415815/geocaptcha-images/geocaptcha-report:v0.2
        ports:
        - containerPort: 80
        # jssimulation-20250822155745069  jssimulation-20250825070116731 ...
        volumeMounts:
        - name: target-volume-01
          mountPath: /usr/share/nginx/html
          subPath: gatling
          readOnly: true
      volumes:
      - name: target-volume-01
        persistentVolumeClaim:
          claimName: gatling-target-pvc-01 # Référence au PVC créé précédemment

---
apiVersion: v1
kind: Service
metadata:
  name: geocaptcha-report
  namespace: gatling
spec:
  selector:
    app: geocaptcha-report 
  ports:
    - protocol: TCP
      port: 80       # port exposé par le service
      targetPort: 80 # port du conteneur nginx
  type: LoadBalancer 

---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: geocaptcha-report
  namespace: gatling
  annotations:
    # Annotation spécifique à GKE pour l'équilibrage de charge GCE
    kubernetes.io/ingress.class: "gce"
spec:
  rules:
  - http:
      paths:
      - path: /* # Chemin par défaut, achemine tout le trafic
        pathType: ImplementationSpecific # Ou Prefix, Exact
        backend:
          service:
            name: geocaptcha-report
            port:
              number: 80 # Le port du service que l'Ingress doit cibler
```

```bash
 kubectl apply -f geocaptcha-report.yaml
```

Pour trouver l'IP publique où le reporting est disponible : consulter le dashboard / Exposing services / Load balancer ...

![Dashboard GKE / service reportinf](./gke-dashboard-geocaptcha-report.png)