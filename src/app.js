import createError from 'http-errors';
import express from 'express';
import { exit } from 'process';
import logger from 'morgan';
import { readFileSync } from 'node:fs';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import swaggerJSDoc from 'swagger-jsdoc';
import yaml from 'yaml';
import compression from 'compression';
import util from 'util';

import onelogs from './utils/onelogs.js';
import oneglobals from './utils/oneglobals.js';
import tileRoute from './routes/tileroute.js';
import kingpinRoute from './routes/kingpinroute.js';
import challenge from './routes/challenge.js';
import health from './routes/health.js';
import authRoute from './routes/authroute.js';
import cuserRoute from './routes/cuserroute.js';
import challengeType from './routes/challengetype.js';
import sessionRoute from './routes/sessionroute.js';
import proxyRoute from './routes/proxyroute.js';

onelogs.setLogLevel(oneglobals('LOG_LEVEL'));

const corsOptions = {
  origin: '*',
  optionsSuccessStatus: 200, // some legacy browsers (IE11, various SmartTVs) choke on 204
};

let swaggerDefinition = null;
try {
  const data = readFileSync('./src/spec/openapi-definition.yaml', 'utf8');
  swaggerDefinition = yaml.parse(data);
  onelogs.msg('info', 'Open API initialized');
}
catch (err) {
  onelogs.msg('error', err);
  exit(1);
}

const options = {
  failOnErrors: true, // Whether or not to throw when parsing errors. Defaults to false.
  swaggerDefinition,
  // Paths to files containing OpenAPI definitions
  apis: [
    './src/spec/tags.yaml', // TAGS
    './src/spec/root-path.yaml', // librairies cliente JS
    './src/routes/challenge.js',
    './src/routes/health.js',
    './src/routes/cuserroute.js',
    './src/routes/sessionroute.js',
    './src/routes/kingpinroute.js',
    './src/routes/tileroute.js',
    './src/routes/authroute.js', // security schemas
    './src/spec/http-standard-codes.yaml', // responses schemas
    './src/routes/proxyroute.js',
  ],
};

const swaggerSpec = swaggerJSDoc(options);

onelogs.msg('debug', `${util.inspect(swaggerSpec)}`);

const app = express();

// application middlewares
app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cors(corsOptions));
if (oneglobals('REVERSE_PROXY') === 'true') {
  app.set('trust proxy', oneglobals('REVERSE_PROXY_ADDR'));
}

// compression (GZIP) middleware
app.use(compression());

// authentication & authorization middleware
app.use(authRoute);

// routes middleware
////////////////////
// CHALLENGE API
app.use(`${oneglobals('API_BASE_URL')}/challengeTypes`, challengeType);
app.use(`${oneglobals('API_BASE_URL')}/challenge`, challenge);

// STATUS API
app.use(`${oneglobals('API_BASE_URL')}/health`, health);

// ADMIN API
app.use(`${oneglobals('API_BASE_URL')}/admin/kingpin`, kingpinRoute);
app.use(`${oneglobals('API_BASE_URL')}/admin/tile`, tileRoute);
app.use(`${oneglobals('API_BASE_URL')}/admin/session`, sessionRoute);
app.use(`${oneglobals('API_BASE_URL')}/admin/cuser`, cuserRoute);
app.use(`${oneglobals('API_BASE_URL')}/admin/proxy`, proxyRoute);

app.use('/api/v1/api-doc', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use(`${oneglobals('API_BASE_URL')}`, express.static('static'));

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

export default app;
