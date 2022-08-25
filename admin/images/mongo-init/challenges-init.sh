#! /bin/sh

echo "Start #################################################################"

templateJS="/docker-entrypoint-initdb.d/scripts/challenges-init.js"
initJS="/tmp/challenges-init.js"

cp ${templateJS} ${initJS}

sed "s/MONGO_CHALLENGE_DB/${MONGO_CHALLENGE_DB}/g"              -i ${initJS}
sed "s/MONGO_CHALLENGER_USER_RW/${MONGO_CHALLENGER_USER_RW}/g"  -i ${initJS}
sed "s/MONGO_CHALLENGER_PWD_RW/${MONGO_CHALLENGER_PWD_RW}/g"    -i ${initJS}
sed "s/MONGO_CHALLENGER_USER_RO/${MONGO_CHALLENGER_USER_RO}/g"  -i ${initJS}
sed "s/MONGO_CHALLENGER_PWD_RO/${MONGO_CHALLENGER_PWD_RO}/g"    -i ${initJS}

mongosh $initJS

echo "END #################################################################"
