import createError from 'http-errors';
import express from 'express';
import { exit } from 'process';
import logger from 'morgan';
import { readFileSync } from 'node:fs';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import yaml from 'yaml';
import compression from 'compression';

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

onelogs.setLogLevel(oneglobals('LOG_LEVEL'));

const corsOptions = {
  origin: '*',
  optionsSuccessStatus: 200, // some legacy browsers (IE11, various SmartTVs) choke on 204
};

let openapiSpecification = null;
try {
  const data = readFileSync('./src/spec/openapi.yaml', 'utf8');
  openapiSpecification = yaml.parse(data);
  onelogs.msg('info', 'Open API initialized');
}
catch (err) {
  onelogs.msg('error', err);
  exit(1);
}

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
//const openapiSpecs = swaggerJsdoc(openapiSpecification);

app.use(
  '/api/v1/api-doc',
  swaggerUi.serve,
  swaggerUi.setup(openapiSpecification, { explorer: true }),
);
app.all('/', (req, res) => {
  res.set('location', `${oneglobals('API_BASE_URL')}`);
  res.status(301).send();
});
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
