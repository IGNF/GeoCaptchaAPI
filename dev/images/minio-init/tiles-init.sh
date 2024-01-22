#!/bin/bash

CURRENT_DIR=$(pwd) 
SCRIPT_DIR=$(dirname "$0")

cd $SCRIPT_DIR

MINIO_TILES_ENDPOINT=$(cat ../.env | perl -ne 'print $1 if /^MINIO_TILES_ENDPOINT=([\w\d\._]+)/')
MINIO_TILES_PORT=$(cat ../.env | perl -ne 'print $1 if /^MINIO_TILES_PORT=([\w\d\._]+)/')
MINIO_ROOT_USER=$(cat ../.env | perl -ne 'print $1 if /^MINIO_ROOT_USER=([\w\d\._]+)/')
MINIO_ROOT_PASSWORD=$(cat ../.env | perl -ne 'print $1 if /^MINIO_ROOT_PASSWORD=([\w\d\._]+)/')
MINIO_TILES_BUCKET=$(cat ../.env | perl -ne 'print $1 if /^MINIO_TILES_BUCKET=([\w\d\._]+)/')
MINIO_TILES_USER=$(cat ../.env | perl -ne 'print $1 if /^MINIO_TILES_USER=([\w\d\._]+)/')
MINIO_TILES_PASSWORD=$(cat ../.env | perl -ne 'print $1 if /^MINIO_TILES_PASSWORD=([\w\d\._]+)/')

#docker run --rm --env MINIO_TILES_ENDPOINT=$MINIO_TILES_ENDPOINT --env MINIO_TILES_PORT=$MINIO_TILES_PORT \
#  --env MINIO_ROOT_USER=$MINIO_ROOT_USER --env MINIO_ROOT_PASSWORD=$MINIO_ROOT_PASSWORD \
#  --env MINIO_TILES_BUCKET=$MINIO_TILES_BUCKET  --env MINIO_TILES_USER=$MINIO_TILES_USER --env MINIO_TILES_PASSWORD=$MINIO_TILES_PASSWORD \
#  --network images_app-tiers -v ./minio-init/:/minio-init:ro  --entrypoint /bin/sh minio/mc  /minio-init/entrypoint.sh

. entrypoint.sh

cd $CURRENT_DIR