#!/bin/sh

for file in "/usr/share/nginx/html/js/*.js";
do
  cat $file | envsubst ${API_ENDPOINT} > $file
done
