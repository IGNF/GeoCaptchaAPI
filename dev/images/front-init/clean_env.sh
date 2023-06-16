#!/usr/bin/env bash

for file in "/usr/share/nginx/html/js";
do
  cat $file | envsubst ${API_ENDPOINT} | tee $file
done
