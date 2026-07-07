#!/bin/bash

cd "$(cd "$(dirname "$0")" && pwd)" || exit 1

# Vérification présence volume de data
docker volume ls | grep geocaptcha-mongo
VOL=$?

if [[ "$VOL" == "1" ]]; then 
  DATA="INITIAL_DATA=true"
  DELETE_DATA=" -v"
else
  echo " >> Utilisation du jeu de donnée existant"
  DATA=""
  DELETE_DATA=""
fi

RUNNING_STACK=$(docker compose ls | grep developpement | grep running)
RUNNING=$?
if [[ "$RUNNING" == "0" ]]; then 
  COMPOSE_FILE=$(echo $RUNNING_STACK | cut -d' ' -f 3)
  # stop une stack en cours
  docker compose down 
else
  COMPOSE_FILE=$(pwd)/compose.yaml
fi

# start la nouvelle stack en mode locale
$DATA docker compose -f compose-local.yaml up -d 
docker compose -f compose-local.yaml stop api 

# build du front sans SHADOW_DOM pour les tests
cd ../
npm ci --no-script 
export CYPRESS_SHADOW_DOM=true
npm run ui-build

# execution des tests standards
npm run lint
npm run stylelint
npm run test

# start de l'api
setsid npm run api-dev >/dev/null 2&>1 &
API_PGID=$!
#API_PGID=$(ps -o pgid= -p "$API_PID" | tr -d ' ')

# start du server cypress
setsid npm run cy:start-server & 
CYPRESS_PGID=$!
#CYPRESS_PGID=$(ps -o pgid= -p "$CYPRESS_PID" | tr -d ' ')

# start des tests
npm run cy:run

# ménage
cleanup() {
  local pgid="$1"
  if [[ -n "$pgid" ]]; then
    if kill -0 "$pgid" 2>/dev/null; then
      echo "cleanup de $pgid"
      kill -- -${pgid} # 2>/dev/null
    fi
  fi
}

# nettoyage en cas de crash
trap 'cleanup "$API_PGID" > 2&> /dev/null; cleanup "$CYPRESS_PGID"' EXIT INT TERM

## restauration
cd developpement/
if [[ "$RUNNING" == "0" ]]; then 
  echo "Stop test stack"
  cleanup "$API_PGID"
  cleanup "$CYPRESS_PGID"
  docker compose -f compose-local.yaml down $DELETE_DATA
  echo "Restart  existing stack"
  docker compose -f $COMPOSE_FILE up -d
else
  echo "Stop test stack"
  docker compose -f compose-local.yaml down $DELETE_DATA
fi

echo "###############################################################"
echo "#                                                             #"
echo "#           Visualisation des résultats des tests             #"
echo "#                                                             #"
echo "###############################################################"

cd .. 
DIR=$(pwd)

echo "file://$DIR/qa/mocha/report_mocha.html"
echo "file://$DIR/qa/report-eslint.html"
echo "file://$DIR/cypress/mochawesome/report_integration.html"
echo "file://$DIR/cypress/mochawesome/report_kingpin.html"
echo "file://$DIR/cypress/mochawesome/report_usage.html"



