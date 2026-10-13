import express from 'express';
import { validationResult, checkSchema, matchedData } from 'express-validator';
import validator from 'validator';
import util from 'util';
import onelogs from '../utils/onelogs.js';
import cusers from '../backend/cusers.js';
import token from '../utils/tokens.js';
import { findPage, pagingSchema } from '../middlewares/paging.js';
import oneglobals from '../utils/oneglobals.js';

const cuserRoute = express.Router();

const optionalReferer = {
  in: ['body'],
  isLength: { options: { max: 256 } },
  custom: {
    options: (value) => {
      // vérifie si c'est une URL ou si localhost ou si ""
      const isLocalhost = /^(https?:\/\/)?localhost(:\d+)?(\/[^\s]*)?$/i.test(value);
      const isempty = value === '';
      return isempty || isLocalhost || validator.isURL(value);
    },
  },
  errorMessage: 'error parsing referer parameter',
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
      errorMessage: 'parameter id inconsistent',
    },
    errorMessage: 'error parsing id parameter',
  },
  referer: {
    in: ['body'],
    isArray: true,
    errorMessage: 'referer is not an array',
  },
  'referer.*': optionalReferer,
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
      errorMessage: 'parameter id inconsistent',
    },
    errorMessage: 'error parsing id parameter',
  },
  referer: {
    optional: true,
    in: ['body'],
    isArray: true,
    errorMessage: 'referer is not an array',
  },
  'referer.*': optionalReferer,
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
      errorMessage: 'parameter id inconsistent',
    },
    errorMessage: 'error parsing id parameter',
  },
};

const cuserPagingSchema = {
  ...pagingSchema,
  fields: {
    in: ['query'],
    optional: true,
    toArray: true,
    escape: true,
    isArray: { min: 1 },
    isIn: { options: [['appId', 'email', 'referer', 'role', 'createdAt', 'updatedAt']] },
    errorMessage: 'parameter fields error',
  },
};

/**
 * Retrieves a paginated list of cusers.
 *
 * Validates the query parameters, applies the requested pagination and field selection, and
 * retrieves the users through the cuser database gateway. When no fields are specified, the
 * default fields defined by the paging schema are used.
 *
 * @route GET /
 * @async
 * @param {import('express').Request} req - Express request containing the pagination parameters in
 * the query string.
 * @param {import('express').Response} res - Express response used to return the list of cuser or
 * an error.
 * @returns {Promise<boolean>} Resolves to `true` after the HTTP response has been sent.
 */
cuserRoute.get('/', checkSchema(cuserPagingSchema), async (req, res) => {
  onelogs.msg('info', { function: 'cuser.get' });
  let status;
  let result = {};

  onelogs.msg('debug', req);

  const validate = validationResult(req);

  if (!validate.isEmpty()) {
    onelogs.msg('error', { msg: validate.array() });
    status = 400;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }

  let collection = oneglobals.get('COLLECTION_CUSERS');

  let { paginated, cursor, order, fields, nbObjects } = matchedData(req, {
    locations: ['query'],
  });

  onelogs.msg('debug', `fields : ${fields}`);

  if (fields === undefined) {
    fields = cuserPagingSchema.fields.isIn.options[0];
    onelogs.msg('debug', `fields undefined forcing to cuser / ${fields}`);
  }

  try {
    result = await findPage('cuser', collection, paginated, cursor, order, fields, nbObjects);
    status = 200;
  }
  catch (err) {
    status = 500;
    onelogs.msg('error', err);
    result.msg = 'internal server error';
    res.status(status).send(result);
    return true;
  }

  onelogs.msg('debug', { msg: 'result cusers.get', result });
  res.status(status).send(result);
  return true;
});

/**
 * Creates a new cuser and generates its API key.
 *
 * Validates the user information, checks that the application identifier does not already exist,
 * generates a new API key and its hash, and creates the user through the cuser service.
 *
 * The generated plaintext API key is returned to the client only when the user is successfully
 * created.
 *
 * @route POST /
 * @async
 * @param {import('express').Request} req - Express request containing the cuser information in the
 * request body.
 * @param {import('express').Response} res - Express response used to return the created cuser or
 * an error.
 * @returns {Promise<boolean>} Resolves to `true` after the HTTP response has been sent.
 */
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
    result.msg = `user ${appId} already Exists`;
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

/**
 * Retrieves a cuser by its application identifier.
 *
 * Validates the application identifier, retrieves the corresponding user, and removes the API key
 * and Mongoose version field before returning the user information
 *
 * @route Get /:appId
 * @async
 * @param {import('express').Request} req - Express request containing the cuser information in the
 * request body.
 * @param {import('express').Response} res - Express response used to return the created cuser or
 * an error.
 * @returns {Promise<boolean>} Resolves to `true` after the HTTP response has been sent.
 */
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

/**
 * Updates an existing cuser.
 *
 * Validates the application identifier and update fields, restricts updates to the allowed user
 * properties, retrieves the existing user, and persists the modifier user through the cuser
 * service.
 *
 * The API key cannot be modified through this route.
 *
 * @route PUT /:appId
 * @async
 * @param {import('express').Request} req - Express request containing the cuser information in the
 * request body.
 * @param {import('express').Response} res - Express response used to return the created cuser or
 * an error.
 * @returns {Promise<boolean>} Resolves to `true` after the HTTP response has been sent.
 */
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
        status = 200;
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

/**
 * Deletes a cuser by its application identifier.
 *
 * Validates the application identifier, prevents deletion of the special `admin` user, and removes
 * the requested cuser through the cuser service.
 *
 * @route DELETE /:appId
 * @async
 * @param {import('express').Request} req - Express request containing the cuser information in the
 * request body.
 * @param {import('express').Response} res - Express response used to return the created cuser or
 * an error.
 * @returns {Promise<boolean>} Resolves to `true` after the HTTP response has been sent.
 */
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

/**
 * Reviews the API key of an existing cuser.
 *
 * Validates the application identifier, prevents renewing the API key of the requesting
 * application, generates a new API key and its hash, and stores the new ey through the cuser
 * service.
 *
 * The newly generated plaintext API is returned to the caller when the renewal succeeds.
 *
 * @route POST /:appId/renew
 * @async
 * @param {import('express').Request} req - Express request containing the cuser information in the
 * request body.
 * @param {import('express').Response} res - Express response used to return the created cuser or
 * an error.
 * @returns {Promise<boolean>} Resolves to `true` after the HTTP response has been sent.
 */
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
