var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');

const OpenAPIBackend = require('openapi-backend').default;
const Challenges = require('./middle/challenges');


const swaggerUi = require('swagger-ui-express');
const YAML = require('yamljs');
const apiDocYaml = 'api/spec/geocaptcha_openapi_v1.yaml';


// OpenAPI Backend init

//const api = new OpenAPIBackend({ definition: apiDocYaml, apiRoot: '/api/v1' });
const api = new OpenAPIBackend({ definition: apiDocYaml });

// register your framework specific request handlers here

api.register({
  initChallenge: Challenges.initChallenge
});

// default handlers
api.register({
	// operation ids :
  //initChallenge: (c, req, res) => res.status(200).json({ operationId: c.operation.operationId }),
  testChallenge: (c, req, res) => res.status(200).json({ operationId: c.operation.operationId }),
  getChallengeFromId: (c, req, res) => res.status(200).json({ operationId: c.operation.operationId }),
  deleteChallengeFromId: (c, req, res) => res.status(200).json({ operationId: c.operation.operationId }),
  getLocationFromId: (c, req, res) => res.status(200).json({ operationId: c.operation.operationId }),
  deleteLocationFromId: (c, req, res) => res.status(200).json({ operationId: c.operation.operationId }),
  createsLocation: (c, req, res) => res.status(200).json({ operationId: c.operation.operationId }),
  getTileFromId: (c, req, res) => res.status(200).json({ operationId: c.operation.operationId }),
  deleteTileFromId: (c, req, res) => res.status(200).json({ operationId: c.operation.operationId }),
  createsTile: (c, req, res) => res.status(200).json({ operationId: c.operation.operationId })
});


// error handlers
api.register({
  validationFail: (c, req, res) => res.status(400).json({ err: `OpenAPI backend / ${cvalidation.errors}` }),
  notFound: (c, req, res) => res.status(404).json({ err: 'OpenAPI backend / not found' }),
});


api.init();


//var apiRouter = require('./routes/api');

var app = express();

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

// index.html
app.use(express.static(path.join(__dirname, 'public')));
// default route
//app.use('/api', apiRouter);

// documentation
const swaggerDocument = YAML.load(apiDocYaml);
app.use('/api-doc', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// openapi (/api/v1)
app.use('/api/v1', (req, res) => api.handleRequest(req, req, res));

module.exports = app;

