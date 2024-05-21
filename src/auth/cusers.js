import express from 'express';
import { validationResult, checkSchema, matchedData } from 'express-validator';
import process from 'process';
import util from 'util';

import onelogs from '../utils/onelogs.js';
import asyncMiddleware from '../utils/async-wrapper.js';
import mdb from '../backend/mdb-gw.js';

const API_BASE_URL_SIZE = process.env.API_BASE_URL.length;

// public routes
const PUBLIC_ROUTES = [
  '^/kingpin/.*',
  '^/puzzle/.*',
  '^/challenge',
  '^/api-doc',
  '^/health',
  '^/challengeTypes',
];
const PUBLIC_ROLE = 'public';

// application client routes
const PRIVATE_ROUTES = ['^/challenge/.*/validation'];
const PRIVATE_ROLE = 'private';

// admin routes
const ADMIN_ROUTES = ['^/admin'];
const ADMIN_ROLE = 'admin';

const cusers = express.Router();

const cUsersSchema = {
  'X-APP-ID': {
    escape: true,
    notEmpty: {
      errorMessage: 'Authentication error',
    },
    isString: true,
    optional: true,
    errorMessage: 'error parsing api key parameter',
  },
  'X-API-KEY': {
    escape: true,
    notEmpty: {
      errorMessage: 'Authentication error',
    },
    isString: true,
    optional: true,
    errorMessage: 'error parsing api key parameter',
  },
};

cusers.use(
  checkSchema(cUsersSchema),
  asyncMiddleware(async (req, res, next) => {
    onelogs.msg('verbose', 'API Key Middleware / check');
    let status;
    const result = {};

    const validate = validationResult(req);
    if (!validate.isEmpty()) {
      onelogs.msg('error', validate.array());
      status = 403;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }

    // user role for autorization
    let role = null;

    //const { appId, appKey } = matchedData(req, { locations: ['headers'] });
    const headers = matchedData(req, { locations: ['headers'] });
    onelogs.msg('debug', `headers: ${util.inspect(headers)}`);
    const appId = matchedData(req, { locations: ['headers'] })['x-app-id'];
    const appKey = matchedData(req, { locations: ['headers'] })['x-api-key'];
    onelogs.msg('debug', `API Keys : ${appId} / ${appKey}`);

    if (appId === undefined && appKey === undefined) {
      role = PUBLIC_ROLE;
    }
    else {
      // authentication phase
      try {
        role = await mdb.findUser(appId, appKey);
        // no client
        if (!role) {
          onelogs.msg('error', `authentication failed : ${appId} / ${appKey}`);
          return res.status(401).json({ message: 'access forbidden' });
        }
      }
      catch (error) {
        onelogs.msg('error', error);
        result.msg = 'service unvailable';
        status = 500;
      }
    }

    const route = req.path.substring(API_BASE_URL_SIZE);
    onelogs.msg('debug', `route: ${route}`);

    // autorization phase
    if (ADMIN_ROUTES.find((elem) => route.search(elem) >= 0)) {
      if (role === ADMIN_ROLE) {
        onelogs.msg('debug', 'admin route available');
        return next();
      }

      onelogs.msg('error', `admin privilege unautorized for ${appId}`);
      status = 403;
      result.msg = 'access forbidden';
      res.status(status).send(result);
      return true;
    }

    if (PRIVATE_ROUTES.find((elem) => route.search(elem) >= 0)) {
      if (role === ADMIN_ROLE || role === PRIVATE_ROLE) {
        onelogs.msg('debug', 'private route available');
        return next();
      }

      onelogs.msg('error', `private privilege unautorized for ${appId}`);
      status = 403;
      result.msg = 'access forbidden';
      res.status(status).send(result);
      return true;
    }

    if (PUBLIC_ROUTES.find((elem) => route.search(elem) >= 0)) {
      onelogs.msg('debug', 'public route available');
      return next();
    }

    onelogs.msg('error', `unknown base URL ${req.path}`);
    status = 403;
    result.msg = 'access forbidden';
    res.status(status).send(result);
    return true;
  }),
);

export default cusers;
