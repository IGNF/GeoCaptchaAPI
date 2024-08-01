import process from 'process';
import dotenv from 'dotenv';
import validator from 'validator';
import console from 'console';

dotenv.config();

const _config = {};

function parse_env_var(param, type) {
  if (param in process.env) {
    let b = false;
    switch(type) {
      case 'endpoint':
        if (validator.isIP(process.env[param]) || validator.isFQDN(process.env[param])) {
          b = true;
        }
        break;

      case 'port':
        if (validator.isIP(process.env[param])) {
          b = true;
        }
        break;

      case 'boolean':
        if (validator.isBoolean(process.env[param])) {
          b = true;
        }
        break;

      case 'alphanumeric':
        if (validator.isAlphanumeric(process.env[param], 'en-US', { ignores: '-_' })) {
          b = true;
        }
        break;

      case 'log_level':
        if (validator.isIn(process.env[param], ['none', 'error', 'warn', 'info', 'verbose', 'debug'])) {
          b = true;
        }
        break;

      case 'node_env':
        if (validator.isIn(process.env[param], ['production', 'development'])) {
          b = true;
        }
        break;

      case 'url':
        if (validator.isURL(process.env[param], { require_protocol: true, require_valid_protocol: true, protocols: ['http', 'https'] })) {
          b = true;
        }
        break;

      case 'path':
        if (validator.matches(process.env[param], /^\/[\w\/]+/)) {
            b = true;
          }
          break;
  
      case 'duration':
        if (validator.matches(process.env[param], /^[\d]+[hms]$/)) {
          b = true;
        }
        break;

      case 'encrypt':
        if (validator.isAlphanumeric(process.env[param], 'en-US') && validator.isLength(process.env[param], { min: 64, max: 256 })) {
          b = true;
        }
        break;
    
      default:
        console.log(`error parsing environment variable ${param} of type ${type}`);
    }

    if (b) {
      _config[param] = process.env[param]
    }
    else {
      console.log(`environment variable ${param} is inconsistant`);
      process.exit(1);
    }
  }
  else {
    console.log(`environment variable ${param} not set`); 
    process.exit(1);
  }
}


function setConfigEnv() {
  // S3 :
  //// S3_ENDPOINT: mandatory, example:  127.0.0.1, s3.sbg.io.cloud.ovh.net
  parse_env_var('S3_ENDPOINT', 'endpoint', 'mandatory');
  //// S3_PORT=9000
  parse_env_var('S3_PORT', 'port', 'mandatory');
  //// S3_USESSL
  parse_env_var('S3_USESSL', 'boolean', 'mandatory');
  //// S3_TILES_KEY_ID=luser_minio
  parse_env_var('S3_TILES_KEY_ID', 'alphanumeric', 'mandatory');
  ////S3_TILES_KEY_SECRET=sdhsdkfjhdofjhsdlfkjhsdflkjhsdflkjhdsflkqjh
  parse_env_var('S3_TILES_KEY_SECRET', 'alphanumeric', 'mandatory');
  ////S3_TILES_BUCKET=tiles
  parse_env_var('S3_TILES_BUCKET', 'alphanumeric', 'mandatory');
  
  // MONGODB :
  //// MDB_DATABASE_SERVER=127.0.0.1
  parse_env_var('MDB_DATABASE_SERVER', 'endpoint', 'mandatory');
  //// MDB_DATABASE_PORT=27017
  parse_env_var('MDB_DATABASE_PORT', 'port', 'mandatory');
  //// MDB_DATABASE_NAME=challenges
  parse_env_var('MDB_DATABASE_NAME', 'alphanumeric', 'mandatory');
  //// MDB_DATABASE_USER=luser_mdb
  parse_env_var('MDB_DATABASE_USER', 'alphanumeric', 'mandatory');
  //// MDB_DATABASE_PASSWORD=qjldkfhqsdkfjhdfkljhdfkjhqdfkjqh
  parse_env_var('MDB_DATABASE_PASSWORD', 'alphanumeric', 'mandatory');
  //// MDB_CLUSTER_CONNECTION=false
  parse_env_var('MDB_CLUSTER_CONNECTION', 'boolean', 'mandatory');

  // Application :
  //// LOG_LEVEL=debug
  parse_env_var('LOG_LEVEL', 'log_level', 'mandatory');
  //// API_ENDPOINT=http://127.0.0.1:3000
  parse_env_var('API_ENDPOINT', 'url', 'mandatory');
  //// API_PORT=3000
  parse_env_var('API_PORT', 'port', 'mandatory');
  //// API_BASE_URL=/api/v1
  parse_env_var('API_BASE_URL', 'path', 'mandatory');
  //// API_USE_SSL=false
  parse_env_var('API_USE_SSL', 'boolean', 'mandatory');
  //// TOKEN_LIFETIME=1h
  parse_env_var('TOKEN_LIFETIME', 'duration', 'mandatory');
  //// JWT_SECRET_KEY=qsdijnfqosdifjnqdsoifjqdsofiqsjdfpoqisjdfpsqdiofjqsdnfoijqsdfnpoqisdjfpqnodiqpsdiojnqsdpfijnqsdpofjqsdfiopnj
  parse_env_var('JWT_SECRET_KEY', 'encrypt', 'mandatory');
  //// NODE_ENV=production
  parse_env_var('NODE_ENV', 'node_env', 'mandatory');
  //// REVERSE_PROXY=false
  parse_env_var('REVERSE_PROXY', 'boolean', 'mandatory');
  //// REVERSE_PROXY_ADDR=123.123.123.123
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

function config(key) {
  return _config[key];
}

setConfigEnv();
Object.freeze(_config);

export default config;
