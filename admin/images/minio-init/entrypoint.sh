#!/bin/sh

## creation du bucket tiles
/usr/bin/mc alias set geos3 http://${MINIO_SERVER}:${MINIO_PORT}/ ${MINIO_ROOT_USER} ${MINIO_ROOT_PASSWORD}
/usr/bin/mc mb geos3/tiles
/usr/bin/mc policy set download geos3/tiles

