#!/usr/bin/env sh
set -eu

echo "API_STATIC_ENDPOINT : $API_STATIC_ENDPOINT"
echo "API_ENDPOINT : $API_ENDPOINT"
echo "API_BASE_URL : $API_BASE_URL"

#
API_ENDPOINT=${API_ENDPOINT:-http://127.0.0.1}
API_PORT=${API_PORT}
API_BASE_URL=${API_BASE_URL:-/api/v1}
API_STATIC_ENDPOINT=${API_STATIC_ENDPOINT:-$API_ENDPOINT:$API_PORT$API_BASE_URL}


cat /home/node/app/static/lib.js.tpl

for file in lib.js captcha.js; do
    envsubst < /home/node/app/static/$file.tpl > /home/node/app/static/$file
done
rm -f /home/node/app/static/*.tpl

cat /home/node/app/static/lib.js


exec "$@"