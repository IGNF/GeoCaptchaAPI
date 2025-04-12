#!/usr/bin/env node

import createError from 'http-errors';
import debug from 'debug';
import http from 'http';
import express from 'express';
import { exit } from 'process';
import logger from 'morgan';
import cors from 'cors';
import { readFileSync } from 'node:fs';
import swaggerUi from 'swagger-ui-express';
import swaggerJSDoc from 'swagger-jsdoc';
import yaml from 'yaml';
import compression from 'compression';
import { Schema } from 'mongoose';

import onelogs from './utils/onelogs.js';
import oneglobals from './utils/oneglobals.js';
import token from './utils/tokens.js';
import authMiddleware from './middleware/auth.js';
import healthRoute from './routes/healthRoute.js';
import challengeRoute from './routes/challengeRoute.js';
import {
  adminRouter,
  setupAdminChallengesRoutes,
} from './routes/adminRoute.js';
import mdb from './backend/mdb-gw.js';
import { Challenge } from './captchas/Challenge.js';
import s3Gw from './backend/s3-gw.js';

// import tileRoute from './routes/tileroute.js';
// import kingpinRoute from './routes/kingpinroute.js';
// import cuserRoute from './routes/cuserroute.js';
// import sessionRoute from './routes/sessionroute.js';
//import proxyRoute from './routes/proxyroute.js';

function globalsInit() {
  /* Gestion des variables globales */
  oneglobals.setConfigFromEnv('LOG_LEVEL', 'log_level', 'optional', 'info');
  onelogs.setLogLevel(oneglobals.get('LOG_LEVEL'));

  oneglobals.setConfigFromEnv('S3_ENDPOINT', 'endpoint', 'mandatory');
  oneglobals.setConfigFromEnv('S3_PORT', 'port', 'optional', 443);
  oneglobals.setConfigFromEnv('S3_USESSL', 'boolean', 'optional', true);
  oneglobals.setConfigFromEnv('S3_TILES_KEY_ID', 'alphanumeric', 'mandatory');
  oneglobals.setConfigFromEnv(
    'S3_TILES_KEY_SECRET',
    'alphanumeric',
    'mandatory',
  );
  oneglobals.setConfigFromEnv(
    'S3_TILES_BUCKET',
    'alphanumeric',
    'optional',
    'geocaptcha',
  );
  oneglobals.setConfigFromEnv(
    'S3_REGION',
    'alphanumeric',
    'optional',
    'us-east-1',
  );
  oneglobals.setConfigFromEnv(
    'MDB_DATABASE_SERVER',
    'endpoint',
    'optional',
    '127.0.0.1',
  );
  oneglobals.setConfigFromEnv('MDB_DATABASE_PORT', 'port', 'optional', 27017);
  oneglobals.setConfigFromEnv(
    'MDB_DATABASE_NAME',
    'alphanumeric',
    'optional',
    'challenges',
  );
  oneglobals.setConfigFromEnv(
    'MDB_DATABASE_USER',
    'alphanumeric',
    'optional',
    'geocaptcha',
  );
  oneglobals.setConfigFromEnv(
    'MDB_DATABASE_PASSWORD',
    'alphanumeric',
    'mandatory',
  );
  oneglobals.setConfigFromEnv(
    'MDB_CLUSTER_CONNECTION',
    'boolean',
    'optional',
    'false',
  );

  oneglobals.setConfigFromEnv(
    'API_ENDPOINT',
    'url',
    'optional',
    'http://127.0.0.1:3000',
  );
  oneglobals.setConfigFromEnv(
    'API_STATIC_ENDPOINT',
    'url',
    'optional',
    'http://127.0.0.1:3000/api/v1/',
  );
  oneglobals.setConfigFromEnv('API_PORT', 'port', 'optional', 3000);
  oneglobals.setConfigFromEnv('API_BASE_URL', 'path', 'optional', '/api/v1');
  oneglobals.setConfigFromEnv('API_USE_SSL', 'boolean', 'optional', 'false');
  oneglobals.setConfigFromEnv('TOKEN_LIFETIME', 'duration', 'optional', '1h');
  oneglobals.setConfigFromEnv('JWT_SECRET_KEY', 'encrypt', 'mandatory');
  oneglobals.setConfigFromEnv('NODE_ENV', 'node_env', 'optional', 'production');
  oneglobals.setConfigFromEnv('REVERSE_PROXY', 'endpoint', 'optional', '');
  oneglobals.setConfigFromEnv('HTTPS_PROXY', 'url', 'optional', '');
  oneglobals.setConfigFromEnv('HONEYPOT', 'alphanumeric', 'optional', 'h');
  oneglobals.setConfigFromEnv('INITIAL_DATA', 'boolean', 'optional', 'false');
  oneglobals.setConfigFromEnv(
    'POPULATES_KINGPINS_PATH',
    'file_path_json',
    'optional',
    '/home/node/app/kingpins.json',
  );
  oneglobals.setConfigFromEnv(
    'POPULATES_CUSERS_PATH',
    'file_path_json',
    'optional',
    '/home/node/app/cusers.json',
  );
  oneglobals.setConfigFromEnv('POPULATES_PROXY', 'url', 'optional', '');
  oneglobals.setConfigFromEnv(
    'MINIO_ROOT_USER',
    'alphanumeric',
    'optional',
    'root_minio',
  );
  oneglobals.setConfigFromEnv(
    'MINIO_ROOT_PASSWORD',
    'alphanumeric',
    'optional',
    'p@ssWord',
  );
  oneglobals.setConfigFromEnv(
    'MINIO_API_ROOT_ACCESS',
    'on_off',
    'optional',
    'off',
  );
  oneglobals.setConfigFromEnv(
    'MONGO_INITDB_ROOT_USERNAME',
    'alphanumeric',
    'optional',
    'ladmin_mdb',
  );
  oneglobals.setConfigFromEnv(
    'MONGO_INITDB_ROOT_PASSWORD',
    'alphanumeric',
    'optional',
    'p@ssWord',
  );

  //TODO : déporter dans les fichiers ad-hoc
  oneglobals.setConfigGlobals('COLLECTION_KINGPINS', 'kingpin');
  oneglobals.setConfigGlobals('COLLECTION_QUIZ', 'quiz');

  oneglobals.setConfigGlobals('COLLECTION_SESSIONS', 'sessions');
  oneglobals.setConfigGlobals('COLLECTION_CUSERS', 'cusers');
  oneglobals.setConfigGlobals('LAYER_ORTHO', 'ORTHOIMAGERY.ORTHOPHOTOS');
  oneglobals.setConfigGlobals(
    'LAYER_PLAN',
    'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2',
  );
  oneglobals.setConfigGlobals(
    'LAYER_SCAN',
    'GEOGRAPHICALGRIDSYSTEMS.MAPS.SCAN25TOUR',
  );
  oneglobals.setConfigGlobals('TILE_PIXEL_SIZE', 256);
  oneglobals.setConfigGlobals('KINGPIN_CHALL_WIDTH', 300);
  oneglobals.setConfigGlobals('KINGPIN_CHALL_HEIGHT', 200);
  oneglobals.setConfigGlobals('KINGPIN_WIDTH', 361);
  oneglobals.setConfigGlobals('KINGPIN_HEIGHT', 361);
  oneglobals.setConfigGlobals('PUBLIC_ROLE', 'public');
  oneglobals.setConfigGlobals('PRIVATE_ROLE', 'private');
  oneglobals.setConfigGlobals('ADMIN_ROLE', 'admin');
  oneglobals.setConfigGlobals('PUBLIC_ROUTES', [
    '^/lib.js',
    '^/captcha.js',
    '^/challenge',
    '^/api-doc',
    '^/health',
    '^/',
  ]);
  oneglobals.setConfigGlobals('PRIVATE_ROUTES', ['^/challenge/.*/validation']);
  oneglobals.setConfigGlobals('ADMIN_ROUTES', ['^/admin']);
  oneglobals.freezeConfig();
}

function JWTInit() {
  token.setSecret(oneglobals.get('JWT_SECRET_KEY'));
}

function normalizeHTTPPort(val) {
  const port = parseInt(val, 10);
  if (Number.isNaN(port)) {
    return val;
  }
  if (port >= 0) {
    return port;
  }
  return false;
}

function onHTTPError(error, port) {
  if (error.syscall !== 'listen') {
    throw error;
  }
  const bind = typeof port === 'string' ? `Pipe ${port}` : `Port ${port}`;
  switch (error.code) {
    case 'EACCES':
      onelogs.msg('error', `${bind} requires elevated privileges`);
      exit(1);
      break;
    case 'EADDRINUSE':
      onelogs.msg('error', `${bind} is already in use`);
      exit(1);
      break;
    default:
      throw error;
  }
}

function httpServerInit() {
  /* Gestion des CORS */
  const corsOptions = {
    origin: '*',
    optionsSuccessStatus: 200,
  };
  const app = express();
  // chargement des middlewares
  app.use(logger('dev'));
  app.use(express.json());
  app.use(express.urlencoded({ extended: false }));
  app.use(cors(corsOptions));
  if (oneglobals.get('REVERSE_PROXY') != '') {
    app.set('trust proxy', oneglobals.get('REVERSE_PROXY'));
  }
  app.use(compression());
  app.use(authMiddleware);
  app.use(`${oneglobals.get('API_BASE_URL')}/health`, healthRoute);
  app.use(`${oneglobals.get('API_BASE_URL')}/challenge`, challengeRoute);
  // ADMIN API
  app.use(`${oneglobals.get('API_BASE_URL')}/admin`, adminRouter);
  setupAdminChallengesRoutes();
  //app.use('/api/v1/api-doc', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  // redirection de la racinve vers la version de l'API
  app.all('/', (req, res) => {
    res.set('location', `${oneglobals.get('API_BASE_URL')}`);
    res.status(301).send();
  });
  app.use(`${oneglobals.get('API_BASE_URL')}`, express.static('static'));
  // catch 404 and forward to error handler
  app.use((req, res, next) => {
    next(createError(404));
  });
  // error handler
  app.use((err, req, res) => {
    // set locals, only providing error in development
    res.locals.message = err.message;
    res.locals.error = req.app.get('env') === 'development' ? err : {};
    // render the error page
    res.status(err.status || 500);
    res.send('error');
  });

  const server = http.createServer(app);
  const port = normalizeHTTPPort(oneglobals.get('API_PORT') || '3000');
  onelogs.msg('debug', `port: ${port}`);
  app.set('port', port);
  server.listen(port);
  server.on('error', onHTTPError);
  server.on('listening', () => {
    const addr = server.address();
    const bind =
      typeof addr === 'string' ? `pipe ${addr}` : `port ${addr.port}`;
    debug(`Listening on ${bind}`);
  });
}

/* Gestion du swagger de doc */
// let swaggerDefinition = null;
// try {
//     const data = readFileSync('./src/spec/openapi-definition.yaml', 'utf8');
//     swaggerDefinition = yaml.parse(data);
//     onelogs.msg('info', 'Open API initialized');
// } catch (err) {
//     onelogs.msg('error', err);
//     exit(1);
// }

//TODO : ajouter dynamiquement les routes de captchas
// const options = {
//     failOnErrors: true,
//     swaggerDefinition,
//     apis: [
//         './src/spec/tags.yaml', // TAGS
//         './src/spec/root-path.yaml', // librairies cliente JS
//         './src/routes/challenge.js',
//         './src/routes/health.js',
//         './src/routes/cuserroute.js',
//         './src/routes/sessionroute.js',
//         //'./src/routes/kingpinroute.js',
//         './src/routes/tileroute.js',
//         './src/routes/authroute.js', // security schemas
//         './src/spec/http-standard-codes.yaml', // responses schemas
//         //'./src/routes/proxyroute.js',
//     ]
// };

// const swaggerSpec = swaggerJSDoc(options);
// onelogs.msg('debug', `${util.inspect(swaggerSpec)}`);

function mongoModelInit() {
  /* Initialisation des modèles communs MongoDB */
  mdb.start();

  //TODO : pourquoi la session à besoin d'un type?
  mdb.loadModel(
    oneglobals.get('COLLECTION_SESSIONS'),
    {
      captcha: {
        type: { $type: String, enum: ['kingpin', 'quiz'] },
        challenge: Schema.Types.Mixed,
      },
      ip: String,
      success: { $type: Boolean, default: false },
      attempts: { $type: Number, default: 0 },
      available: { $type: Boolean, default: true },
      begin: { $type: Date, default: Date.now },
      end: { $type: Date, default: null },
      referer: { $type: String },
      visited: { $type: Boolean, default: false },
      challengeId: { $type: String, default: '' },
    },
    { typeKey: '$type', timestamps: true },
  );

  mdb.loadModel(
    oneglobals.get('COLLECTION_CUSERS'),
    {
      appId: { $type: String },
      apiKey: { $type: String },
      role: { $type: String },
      referer: { $type: String },
      email: { $type: String },
    },
    { typeKey: '$type', timestamps: true },
  );

  // et des types de challenges

  Challenge.getChallenges()
    .then((challenges) => {
      onelogs.msg('debug', `challenges chargés : ${challenges.length}`);
      // Crée un tableau de promesses à partir de loadModel
      const loadModelPromises = challenges.map((challenge) =>
        mdb.loadModel(
          challenge.getChallengeType(),
          challenge.getMongoModel(),
          challenge.getMongoOption(),
        ),
      );

      // Attend que toutes les promesses soient résolues
      return Promise.all(loadModelPromises);
    })
    .then(() => {});
}

function S3Init() {
  s3Gw.init();
}

/* Main application */

globalsInit();
JWTInit();
mongoModelInit();
httpServerInit();
S3Init();
