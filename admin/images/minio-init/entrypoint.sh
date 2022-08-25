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

# création de l'utilisateur
mc admin user   add geos3 ${MINIO_USER} ${MINIO_PASSWORD}
mc admin group  add geos3 geos3_rw ${MINIO_USER}
mc admin policy set geos3 readwrite group=geos3_rw

# creation de l'accès RW à tiles
mc admin user   add geos3 ${RW_ACCESS_KEY} ${RW_SECRET_KEY}
mc admin group  add geos3 tiles_rw ${RW_ACCESS_KEY}
mc admin policy add geos3 tiles_rw_policy /docker-entrypoint/policies/bucket_rw.json
mc admin policy set geos3 tiles_rw_policy group=tiles_rw

# création de l'accès RO à tiles
mc admin user   add geos3 ${RO_ACCESS_KEY} ${RO_SECRET_KEY}
mc admin group  add geos3 tiles_ro ${RO_ACCESS_KEY}
mc admin policy add geos3 tiles_ro_policy /docker-entrypoint/policies/bucket_ro.json
mc admin policy set geos3 tiles_ro_policy group=tiles_ro

mc admin user info geos3 tiler
mc admin group info geos3 geos3_rw
mc admin user info geos3 ${RW_ACCESS_KEY}
mc admin group info geos3 tiles_rw
mc admin policy info geos3 tiles_rw_policy
mc admin user info geos3 ${RO_ACCESS_KEY}
mc admin group info geos3 tiles_ro
mc admin policy info geos3 tiles_ro_policy
