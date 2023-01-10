#!/bin/sh


NO_PROXY="${NO_PROXY},${MINIO_SERVER}"
no_proxy=$NO_PROXY

## creation de l'alias
/usr/bin/mc alias set geos3 http://${MINIO_SERVER}:${MINIO_PORT}/ ${MINIO_ROOT_USER} ${MINIO_ROOT_PASSWORD}

## creation du bucket tiles
/usr/bin/mc mb geos3/${MINIO_TILES_BUCKET}
/usr/bin/mc cp --recursive /docker-entrypoint/pngr/ geos3/${MINIO_TILES_BUCKET}

#creation user letiler
/usr/bin/mc admin user add geos3 ${MINIO_TILES_USER} ${MINIO_TILES_PASSWORD} 
#/usr/bin/mc admin policy set geos3 readonly user=${MINIO_TILES_USER} 

# creation policy letiler
/usr/bin/mc admin policy add geos3 letiler /docker-entrypoint/letiler_policy.json

# donne la policy letiler au user letiler
/usr/bin/mc admin policy set geos3 letiler user=${MINIO_TILES_USER}
