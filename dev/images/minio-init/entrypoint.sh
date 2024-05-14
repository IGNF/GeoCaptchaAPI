#!/bin/sh

# waiting for MinIO instance
sleep 10

CURRENT_DIR=$(pwd) 
SCRIPT_DIR=$(dirname "$0")

cd $SCRIPT_DIR

echo "service MinIO : ${MINIO_TILES_ENDPOINT}:${MINIO_TILES_PORT}/" 
echo "admin MinIO : ${MINIO_ROOT_USER}" 
echo "Bucket ${MINIO_TILES_BUCKET}, user ${MINIO_TILES_USER} " 

## creation de l'alias 
mc alias set geos3 http://${MINIO_TILES_ENDPOINT}:${MINIO_TILES_PORT}/ ${MINIO_ROOT_USER} ${MINIO_ROOT_PASSWORD}

## creation du bucket tiles
mc mb geos3/${MINIO_TILES_BUCKET}
#mc cp --recursive pngr/ geos3/${MINIO_TILES_BUCKET}

#creation user letiler
mc admin user add geos3 ${MINIO_TILES_USER} ${MINIO_TILES_PASSWORD} 

# creation policy letiler
mc admin policy create geos3 letiler letiler_policy.json

# donne la policy letiler au user letiler
mc admin policy attach geos3 letiler --user ${MINIO_TILES_USER}
