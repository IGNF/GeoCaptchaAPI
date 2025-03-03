import process from 'process';
import dotenv from 'dotenv';
import validator from 'validator';
import onelogs from './onelogs.js';

dotenv.config();

const _config = {};

function parse_env_var(param, type, state, default_value) {
  onelogs.msg(
    'debug',
    `function parse_env_var ( ${param}, ${type}, ${state}, ${default_value} )`,
  );
  if (param in process.env) {
    let b = false;
    switch (type) {
      case 'endpoint':
        if (
          validator.isIP(process.env[param]) ||
          validator.isFQDN(process.env[param], { require_tld: false })
        ) {
          b = true;
        }
        break;

      case 'port':
        if (validator.isPort(process.env[param])) {
          b = true;
        }
        break;

      case 'boolean':
        if (validator.isBoolean(process.env[param])) {
          b = true;
        }
        break;

      case 'alphanumeric':
        if (
          validator.isAlphanumeric(process.env[param], 'en-US', {
            ignore: '-_',
          })
        ) {
          b = true;
        }
        break;

      case 'log_level':
        if (
          validator.isIn(process.env[param], [
            'none',
            'error',
            'warn',
            'info',
            'verbose',
            'debug',
          ])
        ) {
          b = true;
        }
        break;

      case 'node_env':
        if (validator.isIn(process.env[param], ['production', 'development'])) {
          b = true;
        }
        break;

      case 'test_api':
        if (validator.isIn(process.env[param], ['expressjs', 'remote'])) {
          b = true;
        }
        break;

      case 'on_off':
        if (validator.isIn(process.env[param], ['on', 'off'])) {
          b = true;
        }
        break;

      case 'url':
        if (
          validator.isURL(process.env[param], {
            require_tld: false,
            require_protocol: true,
            require_valid_protocol: true,
            protocols: ['http', 'https'],
          })
        ) {
          b = true;
        }
        break;

      case 'path':
        if (validator.matches(process.env[param], /^\/[\w/]+/)) {
          b = true;
        }
        break;

      case 'file_path_json':
        if (validator.matches(process.env[param], /^[.]?\/[\w/]+\.json$/)) {
          b = true;
        }
        break;

      case 'duration':
        if (validator.matches(process.env[param], /^[\d]+[hms]$/)) {
          b = true;
        }
        break;

      case 'encrypt':
        if (
          validator.isAlphanumeric(process.env[param], 'en-US') &&
          validator.isLength(process.env[param], {
            min: 64,
            max: 256,
          })
        ) {
          b = true;
        }
        break;

      default:
        onelogs.msg(
          'error',
          `error parsing environment variable ${param} of type ${type}`,
        );
    }

    if (b) {
      _config[param] = process.env[param];
      onelogs.msg('debug', `${param} => ${_config[param]}`);
    }
    else {
      onelogs.msg('error', `environment variable ${param} is inconsistant`);
      onelogs.msg('error', `process.env( ${param} ) => ${process.env[param]}`);
      process.exit(1);
    }
  }
  else if (state === 'optional') {
    _config[param] = default_value;
    onelogs.msg(
      'verbose',
      `environment variable ${param} set to default value`,
    );
  }
  else {
    onelogs.msg('error', `environment variable ${param} is mandatory `);
    process.exit(1);
  }
}

function setConfigEnv() {
  // S3 :
  // // S3_ENDPOINT: mandatory, example:  127.0.0.1, s3.sbg.io.cloud.ovh.net
  parse_env_var('S3_ENDPOINT', 'endpoint', 'mandatory');
  // // S3_PORT=9000
  parse_env_var('S3_PORT', 'port', 'optional', 443);
  // // S3_USESSL
  parse_env_var('S3_USESSL', 'boolean', 'optional', true);
  // // S3_TILES_KEY_ID=luser_minio
  parse_env_var('S3_TILES_KEY_ID', 'alphanumeric', 'mandatory');
  // //S3_TILES_KEY_SECRET=sdhsdkfjhdofjhsdlfkjhsdflkjhsdflkjhdsflkqjh
  parse_env_var('S3_TILES_KEY_SECRET', 'alphanumeric', 'mandatory');
  // //S3_TILES_BUCKET=tiles
  parse_env_var('S3_TILES_BUCKET', 'alphanumeric', 'optional', 'geocaptcha');
  // //S3_TILES_BUCKET=tiles
  parse_env_var('S3_REGION', 'alphanumeric', 'optional', 'us-east-1');

  // MONGODB :
  // // MDB_DATABASE_SERVER=127.0.0.1
  parse_env_var('MDB_DATABASE_SERVER', 'endpoint', 'optional', '127.0.0.1');
  // // MDB_DATABASE_PORT=27017
  parse_env_var('MDB_DATABASE_PORT', 'port', 'optional', 27017);
  // // MDB_DATABASE_NAME=challenges
  parse_env_var('MDB_DATABASE_NAME', 'alphanumeric', 'optional', 'challenges');
  // // MDB_DATABASE_USER=luser_mdb
  parse_env_var('MDB_DATABASE_USER', 'alphanumeric', 'optional', 'geocaptcha');
  // // MDB_DATABASE_PASSWORD=qjldkfhqsdkfjhdfkljhdfkjhqdfkjqh
  parse_env_var('MDB_DATABASE_PASSWORD', 'alphanumeric', 'mandatory');
  // // MDB_CLUSTER_CONNECTION=false
  parse_env_var('MDB_CLUSTER_CONNECTION', 'boolean', 'optional', 'false');

  // Application :
  // // LOG_LEVEL=debug
  parse_env_var('LOG_LEVEL', 'log_level', 'optional', 'info');
  // // API_ENDPOINT=http://127.0.0.1:3000
  parse_env_var('API_ENDPOINT', 'url', 'optional', 'http://127.0.0.1:3000');
  // // API_STATIC_ENDPOINT=http://127.0.0.1:3000/api/v1
  parse_env_var(
    'API_STATIC_ENDPOINT',
    'url',
    'optional',
    'http://127.0.0.1:3000',
  );
  // // API_PORT=3000
  parse_env_var('API_PORT', 'port', 'optional', 3000);
  // // API_BASE_URL=/api/v1
  parse_env_var('API_BASE_URL', 'path', 'optional', '/api/v1');
  // // API_USE_SSL=false
  parse_env_var('API_USE_SSL', 'boolean', 'optional', 'false');
  // // TOKEN_LIFETIME=1h
  parse_env_var('TOKEN_LIFETIME', 'duration', 'optional', '1h');
  // // JWT_SECRET_KEY=qsdijnfqosdifjnqdsoifjqdsofiqsjdfpoqisjdfpsqdiofjqsdnfoijqsdfnpoqisdjfpqnodiqpsdiojnqsdpfijnqsdpofjqsdfiopnj
  parse_env_var('JWT_SECRET_KEY', 'encrypt', 'mandatory');
  // // NODE_ENV=production
  parse_env_var('NODE_ENV', 'node_env', 'optional', 'production');
  // // REVERSE_PROXY=false
  parse_env_var('REVERSE_PROXY', 'boolean', 'optional', 'false');
  // // REVERSE_PROXY_ADDR=123.123.123.123
  parse_env_var('REVERSE_PROXY_ADDR', 'endpoint', 'optional', '127.0.0.1');
  // // HTTPS_PROXY_USED=false
  parse_env_var('HTTPS_PROXY_USED', 'boolean', 'optional', 'false');
  // // HTTPS_PROXY_URL=*******
  parse_env_var('HTTPS_PROXY_URL', 'url', 'optional', '');
  // // HONEYPOT=******
  parse_env_var('HONEYPOT', 'alphanumeric', 'optional', 'h');

  // Populates :
  // // POPULATES_KINGPINS_PATH='./.jobs/kingpins.j# MINIO (for local tests)
  parse_env_var(
    'POPULATES_KINGPINS_PATH',
    'file_path_json',
    'optional',
    '/home/node/app/kingpins.json',
  );
  // // POPULATES_CUSERS_PATH='./.jobs/cusers.json'
  parse_env_var(
    'POPULATES_CUSERS_PATH',
    'file_path_json',
    'optional',
    '/home/node/app/cusers.json',
  );
  // // POPULATES_USE_PROXY=false
  parse_env_var('POPULATES_USE_PROXY', 'boolean', 'optional', 'false');
  // // POPULATES_PROXY_URL=http://proxy.ign.fr:3128/
  parse_env_var('POPULATES_PROXY_URL', 'url', 'optional', '');

  // local backend installation (tests) :
  // // MINIO_ROOT_USER=root_minio
  parse_env_var('MINIO_ROOT_USER', 'alphanumeric', 'optional', 'root_minio');
  // // MINIO_ROOT_PASSWORD=uiyaoiruyzeroiuayeroiauyeroiayraoizeyruaioezyruoaeziy
  parse_env_var('MINIO_ROOT_PASSWORD', 'alphanumeric', 'optional', 'p@ssWord');
  // // MINIO_API_ROOT_ACCESS=on
  parse_env_var('MINIO_API_ROOT_ACCESS', 'on_off', 'optional', 'off');
  // // MONGO_INITDB_ROOT_USERNAME=ladmin_mdb
  parse_env_var(
    'MONGO_INITDB_ROOT_USERNAME',
    'alphanumeric',
    'optional',
    'ladmin_mdb',
  );
  // // MONGO_INITDB_ROOT_PASSWORD=aeziyroaiuyraoizeruyaeoziruyaozeiyruaoizeruyaeoziyrson'
  parse_env_var(
    'MONGO_INITDB_ROOT_PASSWORD',
    'alphanumeric',
    'optional',
    'p@ssWord',
  );
}

function setConfigGlobals() {
  // MongoDB collections
  _config['COLLECTION_KINGPINS'] = 'kingpins';
  _config['COLLECTION_QUIZ'] = 'quiz';
  _config['COLLECTION_SESSIONS'] = 'sessions';
  _config['COLLECTION_CUSERS'] = 'cusers';

  // WMTS Géoplateforme layers (https://data.geopf.fr/wmts?SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetCapabilities)
  _config['LAYER_ORTHO'] = 'ORTHOIMAGERY.ORTHOPHOTOS';
  _config['LAYER_PLAN'] = 'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2';
  _config['LAYER_SCAN'] = 'GEOGRAPHICALGRIDSYSTEMS.MAPS.SCAN25TOUR';

  // pixel size of WMTS tiles
  _config['TILE_PIXEL_SIZE'] = 256;

  // kingpin variables
  // width of the generated sprite
  _config['KINGPIN_CHALL_WIDTH'] = 300;
  // height of the images in the sprite
  _config['KINGPIN_CHALL_HEIGHT'] = 200;
  // width of stored WMTS images on S3
  _config['KINGPIN_WIDTH'] = 361;
  // (256 * sqrt(2))
  // height of stored WMTS images on S3
  _config['KINGPIN_HEIGHT'] = 361;
  // (256 * sqrt(2))

  // roles
  // end users role
  _config['PUBLIC_ROLE'] = 'public';
  // friend applications role
  _config['PRIVATE_ROLE'] = 'private';
  // admin role
  _config['ADMIN_ROLE'] = 'admin';

  // authorizations
  // public routes for end users
  _config['PUBLIC_ROUTES'] = [
    '^/lib.js',
    '^/captcha.js',
    '^/challenge',
    '^/api-doc',
    '^/health',
    '^/challengeTypes',
    '^/',
  ];
  // client routes for applications
  _config['PRIVATE_ROUTES'] = ['^/challenge/.*/validation'];
  // admin routes
  _config['ADMIN_ROUTES'] = ['^/admin'];
}

function config(key) {
  if (key in _config) {
    return _config[key];
  }
  else {
    onelogs.msg('error', `call to undefined global key: ${key}`);
    return null;
  }
}

setConfigEnv();
setConfigGlobals();
Object.freeze(_config);

export default config;
