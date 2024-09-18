import express from 'express';
import { validationResult, checkSchema, matchedData } from 'express-validator';

import onelogs from '../utils/onelogs.js';
import oneglobals from '../utils/oneglobals.js';
import asyncMiddleware from '../utils/async-wrapper.js';
import mdb from '../backend/mdb-gw.js';

const API_BASE_URL_SIZE = oneglobals('API_BASE_URL').length;

const cusers = express.Router();

const cUsersSchema = {
  'x-app-id': {
    escape: true,
    notEmpty: {
      errorMessage: 'Authentication error',
    },
    isString: true,
    optional: true,
    errorMessage: 'error parsing api key parameter',
  },
  'x-api-key': {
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

    onelogs.msg('debug', onelogs.fmtRequest(req));

    const validate = validationResult(req);
    if (!validate.isEmpty()) {
      onelogs.msg('error', validate.array());
      status = 403;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }

    // get credentials
    const appId = matchedData(req, { locations: ['headers'] })['x-app-id'];
    const apiKey = matchedData(req, { locations: ['headers'] })['x-api-key'];
    onelogs.msg('debug', `API Keys : ${appId} / ${apiKey}`);
    const apiKey = matchedData(req, { locations: ['headers'] })['x-api-key'];
    onelogs.msg('debug', `API Keys : ${appId} / ${apiKey}`);

    // get role
    let role = null;

    if (appId === undefined && apiKey === undefined) {
      role = oneglobals('PUBLIC_ROLE');
    }
    else {
      // bond on db / cusers
      try {
        role = await mdb.findUser(appId, apiKey);
        role = await mdb.findUser(appId, apiKey);
        // no client
        if (!role) {
          onelogs.msg('error', `authentication failed : ${appId} / ${apiKey}`);
          status = 403;
          result.msg = 'access forbidden';
          return res.status(status).json(result);
          onelogs.msg('error', `authentication failed : ${appId} / ${apiKey}`);
          status = 403;
          result.msg = 'access forbidden';
          return res.status(status).json(result);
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
    if (oneglobals('ADMIN_ROUTES').find((elem) => route.search(elem) >= 0)) {
      if (role === oneglobals('ADMIN_ROLE')) {
        onelogs.msg('debug', 'admin route available');
        return next();
      }

      onelogs.msg('error', `admin privilege unautorized for ${appId}`);
      status = 403;
      result.msg = 'access forbidden';
      res.status(status).send(result);
      return true;
    }

    if (oneglobals('PRIVATE_ROUTES').find((elem) => route.search(elem) >= 0)) {
      if (
        role === oneglobals('ADMIN_ROLE') ||
        role === oneglobals('PRIVATE_ROLE')
      ) {
        onelogs.msg('debug', 'private route available');
        return next();
      }

      onelogs.msg('error', `private privilege unautorized for ${appId}`);
      status = 403;
      result.msg = 'access forbidden';
      res.status(status).send(result);
      return true;
    }

    if (
      route === '' ||
      oneglobals('PUBLIC_ROUTES').find((elem) => route.search(elem) >= 0)
    ) {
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
