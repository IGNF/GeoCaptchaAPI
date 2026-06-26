#!/usr/bin/env sh
set -eu

if [ -w /home/node/app/static ]; then
    NODE_PORT=${NODE_PORT:-3000}
    API_ENDPOINT=${API_ENDPOINT:-http://127.0.0.1:3000/api/v1}
    for file in lib.js captcha.js captcha-polyfill.js captcha-dsfr.js captcha-dsfr-polyfill.js; do
        envsubst < /home/node/app/static-tpl/$file.tpl > /home/node/app/static/$file
    done
    cp -r /home/node/app/static-tpl/* /home/node/app/static/
    rm -f /home/node/app/static/*.tpl
else
    echo "Impossible d'écrire dans /home/node/app/static, lancement probablement corrompu"
fi

exec "$@"