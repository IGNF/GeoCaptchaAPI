#!/bin/sh

file="/usr/share/nginx/html/js/captcha.js";
echo "traitement : ${file}"
cat $file | envsubst '${API_ENDPOINT}' > $file

