#!/bin/sh

CURRENT_DIR=$(pwd) 
SCRIPT_DIR=$(dirname "$0")

cd $SCRIPT_DIR

echo "service MinIO : ${MINIO_TILES_ENDPOINT}:${MINIO_TILES_PORT}/" 
echo "admin MinIO : ${MINIO_ROOT_USER}" 
echo "Bucket ${MINIO_TILES_BUCKET}, user ${MINIO_TILES_USER} " 


# Wait (infinit loop!) for minio to be ready
while true ; do
	sleep 2s
  ## creation de l'alias 
  mc alias set geos3 http://${MINIO_TILES_ENDPOINT}:${MINIO_TILES_PORT}/ ${MINIO_ROOT_USER} ${MINIO_ROOT_PASSWORD}
  mc admin info geos3
	if [ "$?" -eq "0" ]; then
		echo "Server Up"
		break
	fi
  echo "Waiting for minio server..."
done

## creation du bucket tiles
mc mb geos3/${MINIO_TILES_BUCKET}
#mc cp --recursive pngr/ geos3/${MINIO_TILES_BUCKET}

#creation user letiler
mc admin user add geos3 ${MINIO_TILES_USER} ${MINIO_TILES_PASSWORD} 

# creation policy letiler
sed -e "s/MINIO_TILES_BUCKET/${MINIO_TILES_BUCKET}/g" letiler_policy.json.envsubst > /tmp/letiler_policy.json
mc admin policy create geos3 letiler /tmp/letiler_policy.json

# donne la policy letiler au user letiler
mc admin policy attach geos3 letiler --user ${MINIO_TILES_USER}
