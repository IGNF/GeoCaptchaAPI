#! /bin/sh

# GARAGE admin Endpoint
ENDPOINT=http://garage:3903

# nb tentatives avant d'abandonner
count=0

# taille d'un noeud
size=2000000000


####################################################################
# GARAGE API availability
echo "Watching GARAGE availability..."
while true; do
  http_code=$(curl -s -o /dev/null -w "%{http_code}" -X GET -H "Authorization: Bearer $GARAGE_ADMIN_TOKEN" \
    $ENDPOINT/v2/GetClusterHealth)
  count=$((count+1))
  #echo "GARAGE API state (count: $count): $http_code"

  if [ "$http_code" == "200" ]; then
    echo "GARAGE available after $count tries"
    break
  fi

  if [ "$count" -ge 10 ]; then
    echo "GARAGE API not available after $count tries"
    exit 1
  fi

  sleep 10
done

########################################################################
# GARAGE Node info
echo "GARAGE / Node info..."
response_json=$(curl -s -X GET -w "HTTP_CODE=%{http_code};" -H "Authorization: Bearer $GARAGE_ADMIN_TOKEN" \
  $ENDPOINT/v2/GetNodeInfo?node=self) 
sleep 2

http_code=$(echo "$response_json" | sed -n 's/.*HTTP_CODE=\([^;]*\).*/\1/p')
nodeId=$(echo "$response_json" | sed -n 's/.*"nodeId"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p')

if [ "$http_code" != "200" ]; then
  echo "GARAGE / Node error : $http_code"
  exit 1
fi

echo "GARAGE / self Node : $nodeId"

##########################################################################
# Layout (self) : capacity (2Gio) / zone (dc1) / tags ([garage])
echo "GARAGE / Layout creation process..."

response_json=$(curl -s -X GET -w "HTTP_CODE=%{http_code};" -H "Authorization: Bearer $GARAGE_ADMIN_TOKEN" \
  $ENDPOINT/v2/GetClusterLayout) 
sleep 2

http_code=$(echo "$response_json" | sed -n 's/.*HTTP_CODE=\([^;]*\).*/\1/p')
version=$(echo "$response_json" | sed -n 's/.*"version"[[:space:]]*:[[:space:]]*\(\d*\).*/\1/p')

echo "GARAGE / Layout version: $version"

if [ "$version" == "0" ]; then
  echo "No layout found, creating one..."

  http_code=$(curl -s -o /dev/null -w "%{http_code}" -X POST -H "Authorization: Bearer $GARAGE_ADMIN_TOKEN" \
    -d "{ \"roles\": [ { \"id\": \"$nodeId\", \"zone\": \"dc1\", \"capacity\": $size, \"tags\": [ \"garage\" ] } ] }" \
    $ENDPOINT/v2/UpdateClusterLayout)
  sleep 2

  if [ "$http_code" != "200" ]; then
    echo "Layout staging error: $http_code"
    exit 1
  fi

  http_code=$(curl -s -o /dev/null -w "%{http_code}" -X POST -H "Authorization: Bearer $GARAGE_ADMIN_TOKEN" \
    -d "{ \"version\": 1 }" \
    $ENDPOINT/v2/ApplyClusterLayout) 
  sleep 2

  if [ "$http_code" != "200" ]; then
    echo "Layout applying error: $http_code"
    exit 1
  fi
fi

echo "GARAGE / Layout created"

#############################################################################
# Bucket
echo "GARAGE / BUCKET creation process..."
http_code=$(curl -s -o /dev/null -w "%{http_code}" -X GET -H "Authorization: Bearer $GARAGE_ADMIN_TOKEN" \
  $ENDPOINT/v2/GetBucketInfo?globalAlias=$GARAGE_TILES_BUCKET)
sleep 2

if [ "$http_code" != "200" ]; then
  echo "Bucket $GARAGE_TILES_BUCKET not existing: $http_code"

  http_code=$(curl -s -o /dev/null -w "%{http_code}" -X POST -H "Authorization: Bearer $GARAGE_ADMIN_TOKEN" \
    -d "{ \"globalAlias\": \"$GARAGE_TILES_BUCKET\" }" \
    $ENDPOINT/v2/CreateBucket) 
  sleep 2

  if [ "$http_code" != "200" ]; then
    echo "Bucket $GARAGE_TILES_BUCKET creation failed: $http_code"
    exit 1
  fi
fi

response_json=$(curl -s -X GET -w "HTTP_CODE=%{http_code};" -H "Authorization: Bearer $GARAGE_ADMIN_TOKEN" \
  $ENDPOINT/v2/GetBucketInfo?globalAlias=$GARAGE_TILES_BUCKET) 
sleep 2

http_code=$(echo "$response_json" | sed -n 's/.*HTTP_CODE=\([^;]*\).*/\1/p')
bucketId=$(echo "$response_json" | sed -n 's/.*"id"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p')

if [ "$http_code" != "200" ]; then
  echo "Bucket $GARAGE_TILES_BUCKET creation failed: $http_code"
  exit 1
fi

# Website Access (AWS / PutBucketWebsite)
echo "Bucket $GARAGE_TILES_BUCKET / Website Access creation process..."
http_code=$(curl -s -o /dev/null -w "%{http_code}" -X POST -H "Authorization: Bearer $GARAGE_ADMIN_TOKEN" \
  -d "{ \"websiteAccess\": { \"enabled\": true, \"indexDocument\": \"index.html\" } }" \
  $ENDPOINT/v2/UpdateBucket?id=$bucketId) 
sleep 2

if [ "$http_code" != "200" ]; then
  echo "Bucket $GARAGE_TILES_BUCKET creation failed: $http_code"
  exit 1
fi

echo "GARAGE / BUCKET $GARAGE_TILES_BUCKET created with id $bucketId"

# API Key S3
echo "GARAGE / KEY creation process..."
response_json=$(curl -s -X POST -H "Authorization: Bearer $GARAGE_ADMIN_TOKEN" \
  -d "{ \"allow\": { }, \"deny\": { }, \"name\": \"$GARAGE_TILES_USER\", \"neverExpires\": true }" \
  $ENDPOINT/v2/CreateKey)
sleep 2

#echo "$GARAGE_TILES_USER key creation response: $response_json"
accessKeyId=$(echo "$response_json" | sed -n 's/.*"accessKeyId"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p')
secretAccessKey=$(echo "$response_json" | sed -n 's/.*"secretAccessKey"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p')
#echo "Access Key ID: $accessKeyId / Secret Access Key: $secretAccessKey"

echo "S3_TILES_KEY_ID=$accessKeyId" > /out/.env.garage
echo "S3_TILES_KEY_SECRET=$secretAccessKey" >> /out/.env.garage


# verify accessKeyId :
http_code=$(curl -s -o /dev/null -w "%{http_code}" -X GET -H "Authorization: Bearer $GARAGE_ADMIN_TOKEN" \
  $ENDPOINT/v2/GetKeyInfo?id=$accessKeyId)
sleep 2

if [ "$http_code" != "200" ]; then
  echo "Key $GARAGE_TILES_USER creation failed: $http_code"
  exit 1
fi

echo "GARAGE / KEY $GARAGE_TILES_USER created with id $accessKeyId"

# Policies
echo "GARAGE policies creation process..."
http_code=$(curl -s -o /dev/null -w "%{http_code}" -X POST -H "Authorization: Bearer $GARAGE_ADMIN_TOKEN" \
  -d "{ \"accessKeyId\": \"$accessKeyId\", \"bucketId\": \"$bucketId\", \"permissions\": { \"owner\": true, \"read\": true, \"write\": true }}" \
  $ENDPOINT/v2/AllowBucketKey)
sleep 2

if [ "$http_code" != "200" ]; then
  echo "Policy $GARAGE_TILES_BUCKET / $GARAGE_TILES_USER failed: $http_code"
  exit 1
fi
echo "GARAGE / POLICY BUCKET $GARAGE_TILES_BUCKET ($bucketId) / ID $accessKeyId created with RW access"
