import createError from 'http-errors';
import express from 'express';
import cookieParser from 'cookie-parser';
import logger from 'morgan';
import process from 'process';
import dotenv from 'dotenv';
import util from 'util';
import { readFileSync } from 'node:fs';
import cors from 'cors';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

import onelogs from './utils/onelogs.js';
import tile from './routes/tile.js';
import captcha from './routes/captcha.js';
import challenge from './routes/challenge.js';
import health from './routes/health.js';
import apiKeyMiddleware from './routes/cusers.js';
import challengeType from './routes/challengetype.js';
import session from './routes/session.js';

dotenv.config();
onelogs.setLogLevel(process.env.LOG_LEVEL);
onelogs.msg('debug', `process.env : ${util.inspect(process.env)}`);

const corsOptions = {
  origin: '*',
  optionsSuccessStatus: 200, // some legacy browsers (IE11, various SmartTVs) choke on 204
};

let openapiSpecification = null;
try {
  const data = readFileSync('openapi-specification.json');
  onelogs.msg('debug', data);
  openapiSpecification = JSON.parse(data);
  onelogs.msg('debug', JSON.stringify(openapiSpecification));
  onelogs.msg('info', 'Open API initialized');
}
catch (err) {
  onelogs.msg('error', err);
  process.exit();
}

const app = express();

// application middlewares
app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(cors(corsOptions));
if (process.env.REVERSE_PROXY === 'true') {
  app.set('trust proxy', process.env.REVERSE_PROXY_ADDR);
}

// authentication & authorization middleware
app.use(apiKeyMiddleware);

// routes middleware
////////////////////
// CHALLENGE API
app.use(`${process.env.API_BASE_URL}/challengeTypes`, challengeType);
app.use(`${process.env.API_BASE_URL}/challenge`, challenge);

// STATUS API
app.use(`${process.env.API_BASE_URL}/health`, health);

// ADMIN API
app.use(`${process.env.API_BASE_URL}/admin/captcha`, captcha);
app.use(`${process.env.API_BASE_URL}/admin/tile`, tile);
app.use(`${process.env.API_BASE_URL}/admin/session`, session);

// app.use(`${process.env.API_BASE_URL}/sessions`, sessions);

const openapiSpecs = swaggerJsdoc(openapiSpecification);

app.use(
  '/api/v1/api-doc',
  swaggerUi.serve,
  swaggerUi.setup(openapiSpecs, { explorer: true }),
);

app.use(express.static('static'));

// set the view engine to ejs
app.set('view engine', 'ejs');
// specify the views directory
const __dirname = dirname(fileURLToPath(import.meta.url));
// set static contents
app.set('views', resolve(__dirname, '../static'));
// declare ejs templates
app.get(`${process.env.API_BASE_URL}/kingpin`, function (req, res) {
  res.render('/kingpin/lib.js', { API_ENDPOINT: process.env.API_ENDPOINT });
});
app.get(
  `${process.env.API_BASE_URL}/kingpin/assets/captcha.js`,
  function (req, res) {
    res.render('kingpin/assets/captcha.js', {
      API_ENDPOINT: process.env.API_ENDPOINT,
    });
  },
);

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
