import process from 'process';
import dotenv from 'dotenv';
import validator from 'validator';
import util from 'util';
import { Console } from 'node:console';

const _config = {};

function setConfigEnv() {
  dotenv.config();

  // S3 :
  // S3_ENDPOINT: mandatory, example:  

  if (validator.isIP(process.env.S3_ENDPOINT, { version: 4})) {
    _config.S3_ENDPOINT = process.env.S3_ENDPOINT;
  }

  return 
  {
  };
}


setConfigEnv();


  validator.isURL(process.env.S3_ENDPOINT, require_protocol: true, require_valid_protocol: true, protocols: ['http, 'https], 



  S3_PORT=9000
  S3_USESSL=false
  S3_TILES_KEY_ID=luser_minio
  S3_TILES_KEY_SECRET=sdhsdkfjhdofjhsdlfkjhsdflkjhsdflkjhdsflkqjh
  S3_TILES_BUCKET=tiles
  # MONGODB :
  MDB_DATABASE_SERVER=127.0.0.1
  MDB_DATABASE_PORT=27017
  MDB_DATABASE_NAME=challenges
  MDB_DATABASE_USER=luser_mdb
  MDB_DATABASE_PASSWORD=qjldkfhqsdkfjhdfkljhdfkjhqdfkjqh
  MDB_CLUSTER_CONNECTION=false
  # Application :
  LOG_LEVEL=debug
  API_ENDPOINT=http://127.0.0.1:3000
  API_PORT=3000
  API_BASE_URL=/api/v1
  API_USE_SSL=false
  TOKEN_LIFETIME=1h
  JWT_SECRET_KEY=qsdijnfqosdifjnqdsoifjqdsofiqsjdfpoqisjdfpsqdiofjqsdnfoijqsdfnpoqisdjfpqnodiqpsdiojnqsdpfijnqsdpofjqsdfiopnj
  NODE_ENV=production
  REVERSE_PROXY=false
  REVERSE_PROXY_ADDR=123.123.123.123
  HTTPS_PROXY=false
  HTTPS_PROXY_URL=*******
  # Tests :
  TEST_API=expressjs # expressjs | remote
  TEST_ENDPOINT=http://127.0.0.1:3000
  TEST_BASE_URL=/api/v1
  TEST_PROXY=false
  TEST_PROXY_URL=http://proxy.ign.fr:3128/
  TEST_ADMIN_APPID=******
  TEST_ADMIN_APIKEY=******
  TEST_APP_APPID=******
  TEST_APP_APIKEY=******
  # Populates :
  POPULATES_KINGPINS_PATH='./.jobs/kingpins.j# MINIO (for local tests)
  MINIO_ROOT_USER=root_minio
  MINIO_ROOT_PASSWORD=uiyaoiruyzeroiuayeroiauyeroiayraoizeyruaioezyruoaeziy
  MINIO_API_ROOT_ACCESS=on
  # MONGODB (for local tests)
  MONGO_INITDB_ROOT_USERNAME=ladmin_mdb
  MONGO_INITDB_ROOT_PASSWORD=aeziyroaiuyraoizeruyaeoziruyaozeiyruaoizeruyaeoziyrson'
  POPULATES_CUSERS_PATH='./.jobs/cusers.json'


}

const config = {
  yVar: 'initial value',
};

Object.freeze(config);

export default config;
