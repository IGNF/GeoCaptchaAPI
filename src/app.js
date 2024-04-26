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

import mdb from './backend/mdb-gw.js';
import s3gw from './backend/s3-gw.js';
import onelogs from './utils/onelogs.js';
import tiles from './routes/tiles.js';
import locations from './routes/locations.js';
import challenges from './routes/challenges.js';
import health from './routes/health.js';
import kingpins from './routes/kingpins.js';
import asyncMiddleware from './utils/async-wrapper.js';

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

/*
try {
  asyncMiddleware(async () => {
    await mdb.start();
  });
  onelogs.msg('info', 'db available');
}
catch (err) {
  onelogs.msg('error', err);
  process.exit();
}

try {
  asyncMiddleware(async () => {
    await s3gw.start();
  });
  onelogs.msg('info', 'tiles service available');
}
catch (err) {
  onelogs.msg('error', err);
  process.exit();
}
*/

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(cors(corsOptions));

app.use('/api/v1/tiles', tiles);
app.use('/api/v1/locations', locations);
app.use('/api/v1/challenges', challenges);
app.use('/api/v1/health', health);
app.use('/api/v1/kingpins', kingpins);

const openapiSpecs = swaggerJsdoc(openapiSpecification);

app.use(
  '/api-doc',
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
app.get('/kingpin/lib.js', function (req, res) {
  res.render('kingpin/lib', { API_ENDPOINT: process.env.API_ENDPOINT });
});
app.get('/kingpin/assets/captcha.js', function (req, res) {
  res.render('kingpin/assets/captcha', {
    API_ENDPOINT: process.env.API_ENDPOINT,
  });
});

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
