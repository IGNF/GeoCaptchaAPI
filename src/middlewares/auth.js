import express from 'express';
import { validationResult, checkSchema, matchedData } from 'express-validator';

import onelogs from '../utils/onelogs.js';
import oneglobals from '../utils/oneglobals.js';
import mdb from '../backend/mdb-gw.js';

/**
 * @swagger
 * components:
 *  securitySchemes:
 *   appId:
 *     type: apiKey
 *     in: header
 *     name: x-app-id
 *   apiKey:
 *     type: apiKey
 *     in: header
 *     name: x-api-key
 */

const authRoute = express.Router();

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

async function getUserRole(appId, apiKey) {
  if (appId === undefined || apiKey === undefined) {
    return oneglobals.get('PUBLIC_ROLE');
  }

  return await mdb.validateUserCredentials(appId, apiKey);
}

authRoute.use(checkSchema(cUsersSchema), async (req, res, next) => {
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

  if (!req.path.includes(oneglobals.get('API_BASE_URL'))) {
    // nous ne sommes pas sur une route de l'API
    onelogs.msg('error', `unknown route called: ${req.path}`);
    return next();
  }

  // nous sommes sur une route de l'API
  const route = req.path.substring(oneglobals.get('API_BASE_URL').length);
  let role = undefined;

  const routeAdmin = oneglobals.get('ADMIN_ROUTES').find((elem) => route.search(elem) >= 0);
  if (routeAdmin != null) {
    onelogs.msg('debug', `admin route: ${route} match ${routeAdmin}`);
    role = await getUserRole(appId, apiKey);
    onelogs.msg('debug', `user role: ${role}`);
    if (!role || role != oneglobals.get('ADMIN_ROLE')) {
      onelogs.msg('error', `authentication failed : ${appId} / ${apiKey}`);
      status = 403;
      result.msg = 'access forbidden';
      return res.status(status).json(result);
    }
    onelogs.msg('debug', 'admin route authorized');
    return next();
  }
  else {
    const routePrivate = oneglobals.get('PRIVATE_ROUTES').find((elem) => route.search(elem) >= 0);
    if (routePrivate != null) {
      onelogs.msg('debug', `private route: ${route} match ${routePrivate}`);
      role = await getUserRole(appId, apiKey);
      onelogs.msg('debug', `user role: ${role}`);
      if (!role || (role != oneglobals.get('ADMIN_ROLE') && role != oneglobals.get('PRIVATE_ROLE'))) {
        onelogs.msg('error', `authentication failed : ${appId} / ${apiKey}`);
        status = 403;
        result.msg = 'access forbidden';
        return res.status(status).json(result);
      }
      onelogs.msg('debug', 'private route authorized');
      return next();
    }
    else {
      const routePublic = oneglobals.get('PUBLIC_ROUTES').find((elem) => route.search(elem) >= 0);
      if (routePublic != null) {
        onelogs.msg('debug', `public route: ${route} match ${routePublic}`);
        return next();
      }
    }
  }

  onelogs.msg('error', `unknown base URL ${req.path}`);
  status = 403;
  result.msg = 'access forbidden';
  res.status(status).send(result);
  return true;
});

export default authRoute;
