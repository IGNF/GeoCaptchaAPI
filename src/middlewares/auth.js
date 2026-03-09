import express from 'express';
import { validationResult, checkSchema, matchedData } from 'express-validator';

import onelogs from '../utils/onelogs.js';
import oneglobals from '../utils/oneglobals.js';
import cusers from '../backend/cusers.js';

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

  return await cusers.validateCredentials(appId, apiKey);
}

authRoute.use(checkSchema(cUsersSchema), async (req, res, next) => {
  onelogs.msg('info', { function: 'API Key Middleware / check' });
  let status;
  const result = {};

  onelogs.msg('debug', req);

  const validate = validationResult(req);
  if (!validate.isEmpty()) {
    onelogs.msg('error', { msg: validate.array() });
    status = 403;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }

  // get credentials
  const appId = matchedData(req, { locations: ['headers'] })['x-app-id'];
  const apiKey = matchedData(req, { locations: ['headers'] })['x-api-key'];
  onelogs.msg('debug', { msg: 'API Keys', appId, apiKey });

  if (!req.path.includes(oneglobals.get('API_BASE_URL'))) {
    // nous ne sommes pas sur une route de l'API
    onelogs.msg('error', `unknown route called: ${req.path}`);
    return next();
  }

  // nous sommes sur une route de l'API
  if (req.path === oneglobals.get('API_BASE_URL')) {
    onelogs.msg('debug', { msg: `route is API_BASE_URL: ${oneglobals.get('API_BASE_URL')}` });
    return next();
  }

  const route = req.path.substring(oneglobals.get('API_BASE_URL').length);
  let role = undefined;

  const routeAdmin = oneglobals.get('ADMIN_ROUTES').find((elem) => route.search(elem) >= 0);
  if (routeAdmin != null) {
    if (oneglobals.getFallbackMode()) {
      return res.status(503).json({
        message: 'Service en mode dégradé. Accès authentifié temporairement indisponible.',
      });
    }
    onelogs.msg('debug', { msg: `admin route: ${route} match ${routeAdmin}` });
    role = await getUserRole(appId, apiKey);
    onelogs.msg('debug', { msg: `user role: ${role}` });
    if (!role || role != oneglobals.get('ADMIN_ROLE')) {
      onelogs.msg('error', { msg: 'authentication failed', appId, apiKey });
      status = 403;
      result.msg = 'access forbidden';
      return res.status(status).json(result);
    }
    onelogs.msg('debug', { msg: 'admin route authorized' });
    return next();
  }
  else {
    const routePrivate = oneglobals.get('PRIVATE_ROUTES').find((elem) => route.search(elem) >= 0);
    if (routePrivate != null) {
      if (oneglobals.getFallbackMode()) {
        onelogs.msg('debug', { msg: 'Service en mode dégradé. Accès en fallback' });
        return next();
      }
      onelogs.msg('debug', { msg: `private route: ${route} match ${routePrivate}` });
      role = await getUserRole(appId, apiKey);
      onelogs.msg('debug', { msg: `user role: ${role}` });
      if (!role || (role != oneglobals.get('ADMIN_ROLE') && role != oneglobals.get('PRIVATE_ROLE'))) {
        onelogs.msg('error', { msg: 'authentication failed', appId, apiKey });
        status = 403;
        result.msg = 'access forbidden';
        return res.status(status).json(result);
      }
      onelogs.msg('debug', { msg: 'private route authorized' });
      return next();
    }
    else {
      const routePublic = oneglobals.get('PUBLIC_ROUTES').find((elem) => route.search(elem) >= 0);
      if (routePublic != null) {
        onelogs.msg('debug', { msg: `public route: ${route} match ${routePublic}` });
        return next();
      }
    }
  }

  onelogs.msg('error', { msg: `unknown base URL ${req.path}` });
  status = 403;
  result.msg = 'access forbidden';
  res.status(status).send(result);
  return true;
});

export default authRoute;
