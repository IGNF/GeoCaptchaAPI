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
if [ "$?" -eq "0" ]; then
  #creation user letiler
  mc admin user add geos3 ${MINIO_TILES_USER} ${MINIO_TILES_PASSWORD} 
  
  # creation policy letiler
  cat <<EOF > /tmp/letiler_policy.json
{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Action": ["s3:ListAllMyBuckets"],"Resource":"arn:aws:s3:::*"},{"Effect":"Allow","Action": ["s3:ListBucket","s3:GetBucketLocation"],"Resource":"arn:aws:s3:::${MINIO_TILES_BUCKET}"},{"Effect":"Allow","Action":["s3:PutObject","s3:GetObject","s3:DeleteObject"],"Resource":"arn:aws:s3:::${MINIO_TILES_BUCKET}/*"}]}
EOF
  
  mc admin policy create geos3 letiler /tmp/letiler_policy.json
  # donne la policy letiler au user letiler
  mc admin policy attach geos3 letiler --user ${MINIO_TILES_USER}
fi

exit 0