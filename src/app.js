#!/usr/bin/env node

import createError from 'http-errors';
import http from 'http';
import express from 'express';
import { exit } from 'process';
import cors from 'cors';
import { readFileSync } from 'node:fs';
import yaml from 'yaml';
import swaggerUi from 'swagger-ui-express';
import swaggerJSDoc from 'swagger-jsdoc';
import compression from 'compression';
import { Schema } from 'mongoose';

import onelogs from './utils/onelogs.js';
import oneglobals from './utils/oneglobals.js';
import token from './utils/tokens.js';
import authMiddleware from './middlewares/auth.js';
import healthRoute from './routes/healthRoute.js';
import challengeRoute from './routes/challengeRoute.js';
import { adminRouter, setupAdminChallengesRoutes } from './routes/adminRoute.js';
import mdb from './backend/mdb-gw.js';
import { Challenge } from './captchas/Challenge.js';
import s3Gw from './backend/s3-gw.js';

const app = express();

async function initGlobals() {
  /* Gestion des variables globales */
  oneglobals.setConfigFromEnv('LOG_LEVEL', 'log_level', 'optional', 'info');
  onelogs.setLogLevel(oneglobals.get('LOG_LEVEL'));

  oneglobals.setConfigFromEnv('S3_ENDPOINT', 'endpoint', 'optional', '127.0.0.1');
  oneglobals.setConfigFromEnv('S3_PORT', 'port', 'optional', 443);
  oneglobals.setConfigFromEnv('S3_USESSL', 'boolean', 'optional', true);
  oneglobals.setConfigFromEnv('S3_TILES_KEY_ID', 'alphanumeric', 'optional', 'geocaptcha');
  oneglobals.setConfigFromEnv('S3_TILES_KEY_SECRET', 'alphanumeric', 'mandatory');
  oneglobals.setConfigFromEnv('S3_TILES_BUCKET', 'alphanumeric', 'optional', 'geocaptcha');
  oneglobals.setConfigFromEnv('S3_REGION', 'alphanumeric', 'optional', 'us-east-1');
  oneglobals.setConfigFromEnv('MDB_DATABASE_SERVER', 'endpoint', 'optional', '127.0.0.1');
  oneglobals.setConfigFromEnv('MDB_DATABASE_PORT', 'port', 'optional', 27017);
  oneglobals.setConfigFromEnv('MDB_DATABASE_NAME', 'alphanumeric', 'optional', 'challenges');
  oneglobals.setConfigFromEnv('MDB_DATABASE_USER', 'alphanumeric', 'optional', 'geocaptcha');
  oneglobals.setConfigFromEnv('MDB_DATABASE_PASSWORD', 'alphanumeric', 'mandatory');
  oneglobals.setConfigFromEnv('MDB_CLUSTER_CONNECTION', 'boolean', 'optional', false);
  oneglobals.setConfigFromEnv('API_ENDPOINT', 'url', 'optional', 'http://127.0.0.1:3000');
  oneglobals.setConfigFromEnv('API_STATIC_ENDPOINT', 'url', 'optional', 'http://127.0.0.1:3000/api/v1/');
  oneglobals.setConfigFromEnv('NODE_PORT', 'port', 'optional', 3000);
  oneglobals.setConfigFromEnv('TOKEN_LIFETIME', 'duration', 'optional', '1h');
  oneglobals.setConfigFromEnv('JWT_SECRET_KEY', 'encrypt', 'mandatory');
  oneglobals.setConfigFromEnv('PASSWORD_SALT', 'salt', 'optional', 10);
  oneglobals.setConfigFromEnv('NODE_ENV', 'node_env', 'optional', 'production');
  oneglobals.setConfigFromEnv('HTTPS_PROXY', 'url', 'optional', '');
  oneglobals.setConfigFromEnv('HONEYPOT', 'alphanumeric', 'optional', 'h');

  oneglobals.setConfigGlobals('API_BASE_URL', '/api/v1');
  oneglobals.setConfigGlobals('COLLECTION_SESSIONS', 'sessions');
  oneglobals.setConfigGlobals('COLLECTION_CUSERS', 'cusers');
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

  await Challenge.initGlobals();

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
      onelogs.msg('error', { msg: `${bind} requires elevated privileges` });
      exit(1);
      break;
    case 'EADDRINUSE':
      onelogs.msg('error', { msg: `${bind} is already in use` });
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

  app.enable('trust proxy');
  app.use(onelogs.expressLogger);
  app.use(express.json());
  app.use(express.urlencoded({ extended: false }));
  app.use(cors(corsOptions));
  app.use(compression());
  app.use(authMiddleware);
  app.use(`${oneglobals.get('API_BASE_URL')}/health`, healthRoute);
  app.use(`${oneglobals.get('API_BASE_URL')}/challenge`, challengeRoute);
  // ADMIN API
  app.use(`${oneglobals.get('API_BASE_URL')}/admin`, adminRouter);
  setupAdminChallengesRoutes();

  const swaggerSpec = generateSwagger();
  app.use(`${oneglobals.get('API_BASE_URL')}/api-doc`, swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  // diffusion lib.js/captcha.js
  app.use(`${oneglobals.get('API_BASE_URL')}/lib.js`, express.static('static/lib.js'));
  app.use(`${oneglobals.get('API_BASE_URL')}/captcha.js`, express.static('static/captcha.js'));

  // redirection de la racine vers l'api
  app.all('/', (req, res) => {
    res.set('location', `${oneglobals.get('API_BASE_URL')}/`);
    res.status(301).send();
  });
  app.use(`${oneglobals.get('API_BASE_URL')}`, (req, res) => {
    res.json({ message: 'no root access to API. Doc at https://github.com/IGNF/GeocaptchaAPI' }).send();
  });

  // interception des erreurs 404
  app.use((req, res, next) => {
    next(createError(404));
  });
  // traitement des erreurs
  app.use((err, req, res) => {
    res.locals.message = err.message;
    res.locals.error = req.app.get('env') === 'development' ? err : {};
    res.status(err.status || 500);
    res.send('error');
  });

  // Initialisation du serveur HTTP
  const server = http.createServer(app);
  const port = normalizeHTTPPort(oneglobals.get('NODE_PORT') || '3000');
  onelogs.msg('debug', { msg: `port: ${port}` });
  app.set('port', port);
  server.listen(port);
  server.on('error', onHTTPError);
  server.on('listening', () => {
    const addr = server.address();
    const bind = typeof addr === 'string' ? `pipe ${addr}` : `port ${addr.port}`;
    onelogs.msg('info', { msg: `Listening on ${bind}` });
  });
}

/* Gestion du swagger de doc */
function generateSwagger() {
  let swaggerDefinition = null;
  try {
    const data = readFileSync('./src/spec/openapi-definition.yaml', 'utf8');
    swaggerDefinition = yaml.parse(data);
    onelogs.msg('info', { msg: 'Open API initialized' });
  }
  catch (err) {
    onelogs.msg('error', err);
    exit(1);
  }

  const options = {
    failOnErrors: false,
    swaggerDefinition,
    apis: [
      './src/spec/tags.yaml', // TAGS
      //'./src/middleware/auth.js', // security schema
      './src/spec/http-standard-codes.yaml', // responses schemas
      './src/spec/root-path.yaml', // librairies cliente JS
      './src/routes/challengeRoute.js',
      './src/routes/healthRoute.js',
      './src/routes/cuserRoute.js',
      './src/routes/sessionRoute.js',
      './src/routes/AdminRoute.js',
      './src/captchas/types/*.js',
    ],
  };

  const swaggerSpec = swaggerJSDoc(options);
  //onelogs.msg('debug', { SWAGGER_SPEC: `${util.inspect(swaggerSpec, { showHidden: true, depth: null })}` });
  return swaggerSpec;
}

function mongoModelInit() {
  mdb.loadModel(
    oneglobals.get('COLLECTION_SESSIONS'),
    {
      captcha: {
        type: { type: String, enum: ['kingpin', 'quiz'] },
        challenge: Schema.Types.Mixed,
      },
      ip: String,
      success: { type: Boolean, default: false },
      attempts: { type: Number, default: 0 },
      available: { type: Boolean, default: true },
      begin: { type: Date, default: Date.now },
      end: { type: Date, default: null },
      referer: { type: String },
      visited: { type: Boolean, default: false },
      challengeId: { type: String, default: '' },
    },
    { typeKey: 'type', timestamps: true },
  );

  mdb.loadModel(
    oneglobals.get('COLLECTION_CUSERS'),
    {
      appId: { type: String, index: true, unique: true, required: true },
      apiKey: { type: String },
      role: { type: String, required: true },
      referer: { type: String },
      email: { type: String, index: true, unique: true, required: true },
    },
    { typeKey: 'type', timestamps: true },
  );

  // et des types de challenges

  return Challenge.getChallenges().then((challenges) => {
    onelogs.msg('debug', { msg: `challenges chargés : ${challenges.length}` });
    // Crée un tableau de promesses à partir de loadModel
    const loadModelPromises = challenges.map((challenge) =>
      mdb.loadModel(challenge.getChallengeType(), challenge.getMongoModel(), challenge.getMongoOption()),
    );

    // Attend que toutes les promesses soient résolues
    return Promise.all(loadModelPromises);
  });
  //.then(mdb.start());
}

function S3Init() {
  s3Gw.init();
}

async function FakeModeInit() {
  onelogs.msg('debug', { msg: `FakeModeInit` });
  try {
    const fakeModeData = await s3Gw.getObject('fakeModeConfig.json');
    const jsonData = JSON.parse(fakeModeData);
    oneglobals.setFakeModeConfig(jsonData);
  }
  catch (err) {
    onelogs.msg('error', { msg: `Erreur lors de la récupération de fakeMode.conf ` });
    onelogs.msg('debug', { msg: `${err.message}` });
  }
}

async function checkDatabase() {
  const status = await mdb.start();

  if (status) {
    if (oneglobals.getFakeMode()) {
      oneglobals.setFakeModeOff();
      onelogs.msg('info', { msg: 'DB available, Back to normal mode ' });
    }
  }
  else {
    if (!oneglobals.getFakeMode()) {
      onelogs.msg('info', { msg: 'DB unavailable, switch to fake mode' });
      oneglobals.setFakeModeOn();
    }
  }
}

/* Main application */

await initGlobals();
JWTInit();

// Les appels asynchrones peuvent être lancés en parallèle
httpServerInit();
mongoModelInit().then(checkDatabase());
S3Init();
await FakeModeInit();

// Lancer le check à intervalle régulier (toutes les 35 secondes)
// eslint-disable-next-line no-undef
setInterval(checkDatabase, 10000);

export default app;
