# consultation des résultats des outils qa

dev/qa 

- default.conf => configuration pour Nginx


qa/ 

- répertoire de sortie des outils ESlint et coverage


# commandes :

à la racine du projet :

$ docker run --rm --name qa -p 8081:80 -v ~/sources/bac-a-sable-mars/geocaptcha/qa:/usr/share/nginx/html -v ~/sources/bac-a-sable-mars/geocaptcha/dev/qa/default.conf:/etc/nginx/conf.d/default.conf nginx:mainline-alpine
