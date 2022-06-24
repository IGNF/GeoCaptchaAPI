var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');

const YAML = require('yamljs');
const swaggerUi = require('swagger-ui-express');
const pathToSwaggerUi = require('swagger-ui-dist').absolutePath();


// OpenAPI Backend init

const OpenAPIBackend = require('openapi-backend').default;
const api = new OpenAPIBackend({ definition: path.join(__dirname, '/../doc/geocaptcha_openapi_v1.yaml'), apiRoot: '/api/v1' });

// register your framework specific request handlers here
api.register({
    initChallenge: (c, req, res) => res.status(200).json({ operationId: c.operation.operationId }),
    testChallenge: (c, req, res) => res.status(200).json({ operationId: c.operation.operationId }),
    getChallengeFromId: (c, req, res) => res.status(200).json({ operationId: c.operation.operationId }),
    deleteChallengeFromId: (c, req, res) => res.status(200).json({ operationId: c.operation.operationId }),
    getLocationFromId: (c, req, res) => res.status(200).json({ operationId: c.operation.operationId }),
    deleteLocationFromId: (c, req, res) => res.status(200).json({ operationId: c.operation.operationId }),
    createsLocation: (c, req, res) => res.status(200).json({ operationId: c.operation.operationId }),
    getTileFromId: (c, req, res) => res.status(200).json({ operationId: c.operation.operationId }),
    deleteTileFromId: (c, req, res) => res.status(200).json({ operationId: c.operation.operationId }),
    createsTile: (c, req, res) => res.status(200).json({ operationId: c.operation.operationId }),
    notFound: (c, req, res) => res.status(404).json({ err: 'oa-backend error: not found' })
});


// documentation
var apiRouter = require('./routes/api');


var app = express();

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

// index.html
app.use(express.static(path.join(__dirname, 'public')));
// default route
app.use('/api', apiRouter);
// documentation
const swaggerDocument = YAML.load(path.join(__dirname, '/../doc/geocaptcha_openapi_v1.yaml'));
app.use('/api/doc', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
// openapi (/api/v1)
app.use((req, res) => api.handleRequest(req, req, res));



/*
// catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404));
});

// error handler
app.use(function(err, req, res, next) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // render the error page
  res.status(err.status || 500);
  res.render('error');
});

*/

module.exports = app;
