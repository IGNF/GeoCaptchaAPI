#!/bin/sh

# les images

images=(`ls /docker-entrypoint/png`)

# on attend que le serveur soit prêt
sleep 10s

# creation du bucket tiles
/usr/bin/mc alias set geos3 http://${MINIO_SERVER}:${MINIO_PORT}/ ${MINIO_ROOT_USER} ${MINIO_ROOT_PASSWORD}
/usr/bin/mc mb geos3/tiles
/usr/bin/mc policy set download geos3/tiles
/usr/bin/mc policy set upload geos3/tiles

# copie des images dans le bucket tiles
for image in ${images[@]}
do
    /usr/bin/mc cp /docker-entrypoint/png/${image} geos3/tiles
    
done


/usr/bin/mc tree geos3/tiles

