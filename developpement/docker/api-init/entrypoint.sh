#!/bin/sh


node /home/node/app/src/jobs/initiate.js

#test dispo API
while [[ "$(wget -Y off http://api:3000/api/v1/health -q -O - | grep -ow  OK | wc -l)" != "3" ]]; do 
  echo .;
  sleep 2s;
done;
echo "Api is ready";

if [[ "$INITIAL_DATA" == "true" ]]; then
  # Et lance la commande fournie
  exec "$@"
else
 echo "no initial data"
 exit 1
fi