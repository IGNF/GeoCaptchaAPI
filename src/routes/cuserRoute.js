import express from 'express';
import { validationResult, checkSchema, matchedData } from 'express-validator';
import util from 'util';

import onelogs from '../utils/onelogs.js';
import cusers from '../backend/cusers.js';
import token from '../utils/tokens.js';
import oneglobals from '../utils/oneglobals.js';

const cuserRoute = express.Router();

const cuserGetLimitsSchema = {
  paginated: {
    in: ['query'],
    optional: true,
    isBoolean: true,
    errorMessage: 'parameter paginated error',
    escape: true,
  },
  cursor: {
    in: ['query'],
    optional: true,
    escape: true,
    isRFC3339: true,
    errorMessage: 'parameter cursor error',
  },
  order: {
    in: ['query'],
    optional: true,
    escape: true,
    isIn: { options: [['olderFirst', 'newerFirst']] },
    errorMessage: 'parameter order error',
  },
  fields: {
    in: ['query'],
    optional: true,
    escape: true,
    default: null,
    isArray: { min: 1 },
    isIn: { options: [['appId', 'email', 'referer', 'role', 'createdAt', 'updatedAt']] },
    errorMessage: 'parameter fields error',
  },
  nbObjects: {
    in: ['query'],
    optional: true,
    default: 10000,
    escape: true,
    isInt: {
      options: {
        min: 1,
        max: 10000,
      },
      errorMessage: 'parameter nbObjects not in 1..10000',
    },
  },
};

const cuserPostSchema = {
  appId: {
    in: ['body'],
    escape: true,
    isString: true,
    isLength: { options: { max: 100 } },
    notEmpty: {
      errorMessage: 'no id parameter',
    },
    matches: {
      options: [/^[\w-_]+$/],
      errorMessage: 'parameter id inconsistant',
    },
    errorMessage: 'error parsing id parameter',
  },
  referer: {
    in: ['body'],
    isArray: true,
    errorMessage: 'referer is not an array',
  },
  'referer.*': {
    in: ['body'],
    isLength: { options: { max: 256 } },
    notEmpty: {
      errorMessage: 'no referer parameter',
    },
    isURL: true,
    errorMessage: 'error parsing referer parameter',
  },
  role: {
    in: ['body'],
    escape: true,
    notEmpty: {
      errorMessage: 'no role provided',
    },
    isIn: { options: [['admin', 'private']] },
    errorMessage: 'error parsing role parameter',
  },
  email: {
    in: ['body'],
    escape: false,
    isString: true,
    isLength: { options: { max: 100 } },
    notEmpty: {
      errorMessage: 'no email parameter',
    },
    isEmail: true,
    errorMessage: 'error parsing email parameter',
  },
};

const cuserPutSchema = {
  appId: {
    in: ['params'],
    escape: true,
    isString: true,
    isLength: { options: { max: 100 } },
    notEmpty: {
      errorMessage: 'no id parameter',
    },
    matches: {
      options: [/^[\w-_]+$/],
      errorMessage: 'parameter id inconsistant',
    },
    errorMessage: 'error parsing id parameter',
  },
  referer: {
    optional: true,
    in: ['body'],
    isArray: true,
    errorMessage: 'referer is not an array',
  },
  'referer.*': {
    optional: true,
    in: ['body'],
    isLength: { options: { max: 256 } },
    notEmpty: {
      errorMessage: 'no referer parameter',
    },
    isURL: true,
    errorMessage: 'error parsing referer parameter',
  },
  role: {
    optional: true,
    in: ['body'],
    escape: true,
    notEmpty: {
      errorMessage: 'no role provided',
    },
    isIn: { options: [['admin', 'private']] },
    errorMessage: 'error parsing role parameter',
  },
  email: {
    optional: true,
    in: ['body'],
    escape: false,
    isString: true,
    isLength: { options: { max: 100 } },
    notEmpty: {
      errorMessage: 'no email parameter',
    },
    isEmail: true,
    errorMessage: 'error parsing email parameter',
  },
};

const cuserIdSchema = {
  appId: {
    in: ['params'],
    escape: true,
    isString: true,
    isLength: { options: { max: 100 } },
    notEmpty: {
      errorMessage: 'no id parameter',
    },
    matches: {
      options: [/^[\w-_]+$/],
      errorMessage: 'parameter id inconsistant',
    },
    errorMessage: 'error parsing id parameter',
  },
};

cuserRoute.get('/', checkSchema(cuserGetLimitsSchema), async (req, res) => {
  onelogs.msg('info', { function: 'cuserRoute.get' });
  let status = 500;
  const result = {};

  const validate = validationResult(req);

  if (!validate.isEmpty()) {
    onelogs.msg('error', { msg: validate.array() });
    status = 400;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }

  let { paginated, cursor, order, fields, nbObjects } = matchedData(req, {
    locations: ['query'],
  });

  if (paginated === 'true') {
    paginated = true;
  }
  else {
    paginated = false;
  }

  if (order === undefined) {
    order = 'olderFirst';
    onelogs.msg('debug', `order undefined forcing to ${order}`);
  }

  if (cursor === undefined) {
    if (order === 'newerFirst') {
      const now = new Date(Date.now());
      cursor = now.toISOString();
    }
    else {
      const epoch = new Date(null);
      cursor = epoch.toISOString();
    }
    onelogs.msg('debug', `cursor undefined forcing to ${cursor}`);
  }

  if (fields === undefined) {
    fields = ['appId', 'role', 'referer', 'email', 'createdAt', 'updatedAt'];
    onelogs.msg('debug', `fields undefined forcing to ${fields}`);
  }

  if (nbObjects === undefined || nbObjects === null || nbObjects < 1 || nbObjects > 10000) {
    nbObjects = 10000;
  }

  onelogs.msg('debug', {
    msg: `requesting cusers paginated: ${paginated}, cursor: ${cursor}, order: ${order}, fields: ${fields}, nbObjects: ${nbObjects}`,
  });

  try {
    result.cusers = await cusers.findPage(cursor, order, fields, nbObjects);
    status = 200;
  }
  catch (err) {
    status = 500;
    onelogs.msg('info', err);
    result.msg = 'internal server error';
    res.status(status).send(result);
    return true;
  }

  if (result.cusers === null) {
    result.msg = 'no object';
  }
  else {
    // TODO: ce n'est pas satisfaisant car il faudrait pouvoir indiquer 10 sur 40 par exemple!
    result.nbObjects = result.cusers.length;
  }

  if (paginated) {
    if (result.cusers.length === 0) {
      result.next = null;
    }
    else {
      let d = Date.parse(result.cusers[result.cusers.length - 1].updatedAt);
      if (d === 'newerFirst') {
        cursor -= 1;
      }
      else {
        d += 1;
      }
      const dd = new Date(d);
      const newCursor = dd.toISOString();

      let nextRequestString = `${oneglobals.get('API_ENDPOINT')}admin/cuser?paginated=true&`;
      nextRequestString += `cursor=${encodeURIComponent(newCursor)}&`;
      nextRequestString += `order=${encodeURIComponent(order)}&`;
      nextRequestString += `nbObjects=${encodeURIComponent(nbObjects)}`;
      for (const field of fields) {
        nextRequestString += `&fields=${encodeURIComponent(field)}`;
      }

      result.next = nextRequestString;
    }
  }

  onelogs.msg('debug', { msg: 'result cusers.get', result });
  res.status(status).send(result);
  return true;
});

cuserRoute.post('/', checkSchema(cuserPostSchema), async (req, res) => {
  onelogs.msg('info', { function: 'cuserRoute.post' });
  let status = 500;
  const result = {};

  const validate = validationResult(req);

  if (!validate.isEmpty()) {
    onelogs.msg('error', { msg: validate.array() });
    status = 400;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }

  const { appId, email, referer, role } = matchedData(req, {
    locations: ['body'],
  });

  const user = { appId, email, referer, role };

  const existingUser = await cusers.find(appId);
  if (existingUser != null) {
    status = 400;
    result.msg = `user ${appId} allready Exists`;
    res.status(status).send(result);
    return true;
  }

  // store new cuser
  try {
    const { key, hashedKey } = await token.generateKeyAndHash();
    user['apiKey'] = hashedKey;
    const newUser = await cusers.create(user, hashedKey);

    onelogs.msg('debug', { msg: 'API KEY generated', apiKey: key, hashedKey });

    if (newUser === null || newUser === false) {
      status = 500;
      result.msg = 'error creating user (see log for more info)';
      res.status(status).json(result);
      return true;
    }
    else {
      onelogs.msg('debug', { msg: `created User info :  ${util.inspect(newUser)}` });
      const plainUser = { ...newUser }['_doc'];
      plainUser.apiKey = key; // return the real apiKey
      delete plainUser.__v; // unnecessary key
      status = 201;
      result.msg = 'creating user';
      result.cuser = plainUser;
      res.status(status).json(result);
      return true;
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    status = 500;
    result.msg = 'error creating user (see log for more info)';
    res.status(status).json(result);
    return true;
  }
});

cuserRoute.get('/:appId', checkSchema(cuserIdSchema), async (req, res) => {
  onelogs.msg('info', { function: 'cuserRoute.get appId' });
  let status = 500;
  const result = {};

  const validate = validationResult(req);

  if (!validate.isEmpty()) {
    onelogs.msg('error', { msg: validate.array() });
    status = 400;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }

  const { appId } = matchedData(req, {
    locations: ['params'],
  });

  try {
    const user = await cusers.find(appId);
    if (user === null) {
      status = 404;
      result.msg = `user ${appId} not found`;
      res.status(status).send(result);
      return true;
    }
    else {
      status = 200;
      result.cuser = user;
      const newUser = { ...user }['_doc']; // Pour pouvoir retirer un attribut mongoose
      delete newUser.apiKey;
      delete newUser.__v;
      result.cuser = newUser;
      result.msg = `user ${appId} found`;
      res.status(status).send(result);
      return true;
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    status = 500;
    result.msg = 'error searching user';
    res.status(status).json(result);
    return true;
  }
});

cuserRoute.put('/:appId', checkSchema(cuserPutSchema), async (req, res) => {
  onelogs.msg('info', { function: 'cuserRoute.put appId' });
  let status = 500;
  const result = {};

  const validate = validationResult(req);

  const { appId } = matchedData(req, {
    locations: ['params'],
  });

  if (!validate.isEmpty()) {
    onelogs.msg('error', { msg: validate.array() });
    status = 400;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }

  // check fields
  const allowedFields = ['email', 'referer', 'role'];
  const fields = matchedData(req, {
    locations: ['body'],
  });

  let hasAtLeastOne = false;
  let unexpectedField = false;
  const userData = {};

  for (const [key, value] of Object.entries(fields)) {
    onelogs.msg('debug', { msg: 'parsing fields', key, value });
    if (allowedFields.includes(key)) {
      hasAtLeastOne = true;
      userData[key] = value;
    }
    else {
      unexpectedField = true;
    }
  }

  onelogs.msg('debug', { msg: 'updating', ...userData });

  if (unexpectedField) {
    onelogs.msg('error', { msg: 'unexpected field in body', ...fields });
    status = 400;
    result.msg = 'unexpected field in body';
    res.status(status).json(result);
    return true;
  }

  if (!hasAtLeastOne) {
    onelogs.msg('error', { msg: 'no update field in body', ...fields });
    status = 400;
    result.msg = 'missing of malformed parameter';
    res.status(status).json(result);
    return true;
  }

  try {
    const user = await cusers.find(appId);
    if (user === null) {
      status = 404;
      result.msg = `user ${appId} not found`;
      onelogs.msg('error', { msg: 'user not found', appId });
      res.status(status).send(result);
      return true;
    }
    else {
      for (const key in user) {
        if (userData[key]) {
          user[key] = userData[key];
        }
      }
      const updatedUser = await cusers.update(user);

      if (updatedUser === null) {
        status = 500;
        result.msg = 'error updating user';
        onelogs.msg('error', { msg: 'error updating user', ...userData, appId });
        res.status(status).json(result);
        return true;
      }
      else {
        const plainUser = { ...updatedUser }['_doc']; // Pour pouvoir retirer un attribut mongoose
        delete plainUser.apiKey;
        delete plainUser.__v;
        status = 204;
        result.cuser = plainUser;
        result.msg = `user ${appId} updated`;
        onelogs.msg('debug', { msg: 'user updated', ...result });
        res.status(status).send(result);
        return true;
      }
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    status = 500;
    result.msg = 'error searching user';
    res.status(status).json(result);
    return true;
  }
});

cuserRoute.delete('/:appId', checkSchema(cuserIdSchema), async (req, res) => {
  onelogs.msg('info', { function: 'cuserRoute.delete cuser' });
  let status = 500;
  const result = {};

  const validate = validationResult(req);

  if (!validate.isEmpty()) {
    onelogs.msg('error', { msg: validate.array() });
    status = 400;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }

  const { appId } = matchedData(req, {
    locations: ['params'],
  });

  if (appId === 'admin') {
    onelogs.msg('error', { msg: 'deleting admin is forbidden' });
    status = 400;
    result.msg = 'deleting admin is forbidden';
    res.status(status).send(result);
    return true;
  }

  if (appId === undefined || appId === '' || appId === null) {
    onelogs.msg('error', { msg: 'deleting unavailable appId' });
    status = 400;
    result.msg = 'no appId parameter available';
    res.status(status).send(result);
    return true;
  }
  try {
    const deleted = await cusers.remove(appId);
    if (deleted) {
      status = 204;
      result.msg = `${appId} deleted`;
    }
    else {
      status = 404;
      result.msg = `${appId} not found`;
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    status = 500;
    result.msg = 'error deleting user';
    res.status(status).json(result);
    return true;
  }

  return res.status(status).send(result);
});

cuserRoute.post('/:appId/renew', checkSchema(cuserIdSchema), async (req, res) => {
  onelogs.msg('info', { function: 'cuserRoute.post.renew' });
  let status = 500;
  const result = {};

  const validate = validationResult(req);

  if (!validate.isEmpty()) {
    onelogs.msg('error', { msg: validate.array() });
    status = 400;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }

  const { appId } = matchedData(req, {
    locations: ['params'],
  });

  if (appId === undefined || appId === '' || appId === null) {
    onelogs.msg('error', { msg: 'no appId parameter available' });
    status = 400;
    result.msg = 'no appId parameter available';
    res.status(status).send(result);
    return true;
  }

  const adminXappId = matchedData(req, { locations: ['headers'] })['x-app-id'];
  // TODO : faut-il juste empêcher qu'un admin ne change sa propre apiKey?
  // ou restreindre complètement la modification des apiKey des admins ?
  // ou rien du tout ?
  if (appId === adminXappId) {
    onelogs.msg('error', { msg: 'renewing own apiKey is forbidden' });
    status = 400;
    result.msg = 'renewing own apiKey is forbidden';
    res.status(status).send(result);
    return true;
  }

  try {
    //create new key
    const { key, hashedKey } = await token.generateKeyAndHash();

    const user = await cusers.find(appId);
    if (user === null) {
      status = 404;
      result.msg = `user ${appId} not found`;
      res.status(status).send(result);
      return true;
    }
    else {
      const renewedUser = await cusers.renewApiKey(user, hashedKey);

      if (renewedUser === null) {
        status = 500;
        result.msg = 'error renewing apiKey of user';
        res.status(status).json(result);
        return true;
      }
      else {
        status = 200;
        result.apiKey = key;
        result.msg = `user ${appId} apiKey renewed`;
        res.status(status).send(result);
        return true;
      }
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    status = 500;
    result.msg = 'error searching user';
    res.status(status).json(result);
    return true;
  }
});

export default cuserRoute;
