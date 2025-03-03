#!/bin/sh

#test dispo API
while [[ "$(wget -Y off http://api:3000/api/v1/health -q -O - | grep -ow  OK | wc -l)" != "3" ]]; do 
  echo .;
  sleep 2s;
done;
echo "Api is ready";

#TODO : test présence ancien défi
#   wget --header "Referer:127.0.0.1" -Y off "http://api:3000/api/v1/challenge?type=kingpin"

if [[ "$INITIAL_DATA" == "true" ]]; then
  # Et lance la commande fournie
  exec "$@"
else
 exit 1
fi