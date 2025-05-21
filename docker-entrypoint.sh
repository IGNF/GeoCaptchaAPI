#!/usr/bin/env sh
set -eu

if [ -w /home/node/app/static ]; then
    #TODO : vérifier format ENV VAR
    NODE_PORT=${NODE_PORT:-3000}
    API_ENDPOINT=${API_ENDPOINT:-http://127.0.0.1}
    API_BASE_URL=${API_BASE_URL:-/api/v1}
    API_STATIC_ENDPOINT=${API_STATIC_ENDPOINT:-$API_ENDPOINT:NODE_PORT$API_BASE_URL}

    for file in lib.js captcha.js; do
        envsubst < /home/node/app/static-tpl/$file.tpl > /home/node/app/static/$file
    done
    cp -r /home/node/app/static-tpl/* /home/node/app/static/
    rm -f /home/node/app/static/*.tpl
else
    echo "Impossible d'écrire dans /home/node/app/static, lancement probablement corrompu"
fi

exec "$@"