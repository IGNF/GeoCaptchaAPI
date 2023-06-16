#!/bin/sh

for file in "/usr/share/nginx/html/js/*.js";
do
  echo "traitement : ${file}"
  cat $file | envsubst '${API_ENDPOINT}' > $file
done
