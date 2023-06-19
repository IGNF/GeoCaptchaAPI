#!/bin/sh

file="/usr/share/nginx/html/js/captcha.js";
fileTemp="/usr/share/nginx/html/js/captcha_clean.js"
echo "traitement : ${file}"
cat $file | envsubst '${API_ENDPOINT}' > $fileTemp
#cat $fileTemp
cp $fileTemp $file

