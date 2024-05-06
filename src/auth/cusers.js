import express from 'express';
import { validationResult, checkSchema, matchedData } from 'express-validator';

import onelogs from '../utils/onelogs.js';
import asyncMiddleware from '../utils/async-wrapper.js';
import mdb from '../backend/mdb-gw.js';

const PUBLIC_ROUTES = ['challenges'];
const PRIVATE_ROUTES = ['health', 'sessions'];
const ADMIN_ROUTES = ['tiles', 'locations', 'kingpins'];

const cusers = express.Router();

const cUsersSchema = {
  appId: {
    escape: true,
    notEmpty: {
      errorMessage: 'Authentication error',
    },
    isString: true,
    optional: true,
    errorMessage: 'error parsing api key parameter',
  },
  appKey: {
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

    const { appId, appKey } = matchedData(req, { locations: ['headers'] });

    // user role for autorization
    let role = null;

    // authentication phase
    try {
      role = await mdb.findUser(appId, appKey);
      // no client
      if (!role) {
        //return res.status(401).json({ message: 'Error. Need a client' });
        role = 'public';
      }
    }
    catch (error) {
      onelogs.msg('error', error);
      result.msg = 'service unvailable';
      status = 500;
    }

    // autorization phase
    if (ADMIN_ROUTES.includes(req.baseUrl)) {
      if (role !== 'admin') {
        onelogs.msg('error', `admin privilege unautorized for ${appId}`);
        status = 403;
        result.msg = 'access forbidden';
        res.status(status).send(result);
        return true;
      }

      return next();
    }

    if (PRIVATE_ROUTES.includes(req.baseUrl)) {
      if (role !== 'client') {
        onelogs.msg('error', `admin privilege unautorized for ${appId}`);
        status = 403;
        result.msg = 'access forbidden';
        res.status(status).send(result);
        return true;
      }

      return next();
    }

    if (PUBLIC_ROUTES.includes(req.baseUrl)) {
      return next();
    }

    onelogs.msg('error', `unknown base URL ${req.baseUrl}`);
    status = 403;
    result.msg = 'access forbidden';
    res.status(status).send(result);
    return true;
  }),
);

export default cusers;
