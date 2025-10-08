import express from 'express';
import { validationResult, checkSchema, matchedData } from 'express-validator';
import util from 'util';

import onelogs from '../utils/onelogs.js';
import cusers from '../backend/cusers.js';
import token from '../utils/tokens.js';

/**
 * @swagger
 * components:
 *   schemas:
 *     Cuser:
 *       type: object
 *       required:
 *         - appId
 *         - email
 *         - referer
 *         - role
 *       properties:
 *         appId:
 *           type: string
 *           minimum: 5
 *         apiKey:
 *           type: string
 *           minimum: 50
 *         email:
 *           type: string
 *           format: email
 *         referer:
 *           type: array
 *           items:
 *             type: string
 *             format: uri
 *         role:
 *           type: string
 *           enum:
 *             - private
 *             - admin
 *       example:
 *         appId: ApplicationClient1
 *         email: support@application-client1.eu
 *         referer: [ https://application-client1.eu/, https://autreapplication.fr ]
 *         role: private
 */

const cuserRoute = express.Router();

const cuserGetLimitsSchema = {
  firstObject: {
    in: ['query'],
    optional: true,
    default: 1,
    escape: true,
    isInt: {
      options: {
        min: 1,
      },
      errorMessage: 'parameter firstObject error',
    },
  },
  nbObjects: {
    in: ['query'],
    optional: true,
    default: 10,
    escape: true,
    isInt: {
      options: {
        min: 1,
        max: 20,
      },
      errorMessage: 'parameter nbObjects not in 1..20',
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

/**
 * @swagger
 * /admin/cuser:
 *   get:
 *     tags:
 *       - ADMIN API
 *     summary: get all captcha users
 *     description: "get all captcha users"
 *     security:
 *       - apiKey: []
 *         appId: []
 *     parameters:
 *       - in: query
 *         name: firstObject
 *         description: index of first object (1 indexed array)
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 0
 *       - in: query
 *         name: nbObjects
 *         description: number of objects to retrieve
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 20
 *     responses:
 *       200:
 *         description: cusers listing
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 captcha:
 *                   type: array
 *                   items:
 *                     $ref: "#/components/schemas/Cuser"
 *                 nbObjects:
 *                   type: integer
 *                   description: number of objects in listing
 *                   example: 1
 *       400:
 *         $ref: "#/components/responses/400"
 *       403:
 *         $ref: "#/components/responses/403"
 *       500:
 *         $ref: "#/components/responses/500"
 */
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

  let { firstObject, nbObjects } = matchedData(req, {
    locations: ['query'],
  });

  if (!firstObject || firstObject == '') firstObject = 1;
  if (!nbObjects || nbObjects == '') nbObjects = 10;

  onelogs.msg('debug', { msg: `requesting cusers from # ${firstObject} to ${nbObjects}` });

  try {
    result.cusers = await cusers.findAll(firstObject, nbObjects);
    status = 200;
    if (result.cusers === null) {
      result.msg = 'no object';
    }
    else {
      // TODO: ce n'est pas satisfaisant car il faudrait pôur voir indiquer 10 su 40 par exemple!
      result.nbObjects = result.cusers.length;
    }
  }
  catch (err) {
    status = 500;
    onelogs.msg('info', err);
    result.msg = 'internal server error';
  }

  onelogs.msg('debug', { msg: 'result cusers.get', result });
  res.status(status).send(result);
  return true;
});

/**
 * @swagger
 * /admin/cuser:
 *   post:
 *     tags:
 *       - ADMIN API
 *     summary: Add / modify a captcha user
 *     description: Add / modify a captcha user
 *     security:
 *       - apiKey: []
 *         appId: []
 *     requestBody:
 *       description: captcha user information
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: "#/components/schemas/Cuser"
 *     responses:
 *       201:
 *         description: captcha user
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/Cuser"
 *             example:
 *               appId: ApplicationClient1
 *               apiKey: 6Javx8H43UNlH2h9tmHjiLb3Xoxi4s_IVs059dfKw96IlJolXffusdhnrDuxAlBTn6J9qsvQqZmQLw7o2P2VBA
 *               email: support@application-client1.eu
 *               referer: [ https://application-client1.eu/ ]
 *               role: private
 *       400:
 *         $ref: "#/components/responses/400"
 *       403:
 *         $ref: "#/components/responses/403"
 *       500:
 *         $ref: "#/components/responses/500"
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

  const dbUser = await cusers.find(appId);
  if (dbUser != null) {
    status = 400;
    result.msg = `user ${appId} allready Exists`;
    res.status(status).send(result);
    return true;
  }

  // store new cuser
  try {
    const { key, hashedKey } = await token.generateKeyAndHash();
    user['apiKey'] = hashedKey;
    const doc = await cusers.createOrUpdate(user);

    onelogs.msg('debug', { msg: 'API KEY generated', apiKey: key, hashedKey });

    if (doc === null || doc === false) {
      status = 500;
      result.msg = 'error creating user (see log for more info)';
      res.status(status).json(result);
      return true;
    }
    else {
      onelogs.msg('debug', { msg: `created User info :  ${util.inspect(doc)}` });
      const plainDoc = { ...doc }['_doc'];
      plainDoc.apiKey = key; // return the real apiKey
      status = 201;
      result.msg = 'creating user';
      result.cuser = doc;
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
 * @swagger
 * /admin/cuser/{appId}:
 *   get:
 *     tags:
 *       - ADMIN API
 *     summary: get a captcha user
 *     description: get a captcha user
 *     security:
 *       - apiKey: []
 *         appId: []
 *     parameters:
 *       - name: appId
 *         in: path
 *         required: true
 *         description: The captcha name
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: captcha user
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 cuser:
 *                   $ref: "#/components/schemas/Cuser"
 *                   example:
 *                     appId: ApplicationClient1
 *                     apiKey: 6Javx8H43UNlH2h9tmHjiLb3Xoxi4s_IVs059dfKw96IlJolXffusdhnrDuxAlBTn6J9qsvQqZmQLw7o2P2VBA
 *                     email: support@application-client1.eu
 *                     referer: [ https://application-client1.eu/ ]
 *                     role: private
 *                 msg:
 *                   type: string
 *                   example: "cuser ApplicationClient1 found"
 *       400:
 *         $ref: "#/components/responses/400"
 *       404:
 *         description: np captcha user found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 msg:
 *                   type: string
 *                   example: "user ApplicationClient1 not found"
 *       403:
 *         $ref: "#/components/responses/403"
 *       500:
 *         $ref: "#/components/responses/500"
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
 * @swagger
 * /admin/cuser/{appId}:
 *   put:
 *     tags:
 *       - ADMIN API
 *     summary: update a captcha user
 *     description: update a captcha user
 *     security:
 *       - apiKey: []
 *         appId: []
 *     requestBody:
 *       description: captcha user information
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: "#/components/schemas/Cuser"
 *     parameters:
 *       - name: appId
 *         in: path
 *         required: true
 *         description: The captcha name
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: captcha user
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 cuser:
 *                   $ref: "#/components/schemas/Cuser"
 *                   example:
 *                     appId: ApplicationClient1
 *                     apiKey: 6Javx8H43UNlH2h9tmHjiLb3Xoxi4s_IVs059dfKw96IlJolXffusdhnrDuxAlBTn6J9qsvQqZmQLw7o2P2VBA
 *                     email: support@application-client1.eu
 *                     referer: [ https://application-client1.eu/ ]
 *                     role: private
 *                 msg:
 *                   type: string
 *                   example: "cuser ApplicationClient1 found"
 *       400:
 *         $ref: "#/components/responses/400"
 *       404:
 *         description: np captcha user found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 msg:
 *                   type: string
 *                   example: "user ApplicationClient1 not found"
 *       403:
 *         $ref: "#/components/responses/403"
 *       500:
 *         $ref: "#/components/responses/500"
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
    onelogs.msg('error', { msg: 'unattended field in body', ...fields });
    status = 400;
    result.msg = 'unattended field in body';
    res.status(status).json(result);
    return true;
  }

  if (!hasAtLeastOne) {
    onelogs.msg('error', { msg: 'no update field in body', ...fields });
    status = 400;
    result.msg = 'no update field in body';
    res.status(status).json(result);
    return true;
  }

  try {
    const user = await cusers.find(appId);
    if (user === null) {
      status = 400;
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
      const doc = await cusers.createOrUpdate(user);

      if (doc === null) {
        status = 500;
        result.msg = 'error updating user';
        onelogs.msg('error', { msg: 'error updating user', ...userData, appId });
        res.status(status).json(result);
        return true;
      }
      else {
        status = 204;
        result.cuser = user;
        result.msg = `user ${appId} updated`;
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
 * @swagger
 * /admin/cuser/{appId}:
 *   delete:
 *     tags:
 *       - ADMIN API
 *     summary: Delete a captcha user
 *     description: Delete a captcha user
 *     security:
 *       - apiKey: []
 *         appId: []
 *     parameters:
 *       - name: appId
 *         in: path
 *         required: true
 *         description: The Id of the captcha user to delete
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: captcha user deleted
 *       404:
 *         description: no captcha user found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 msg:
 *                   type: string
 *                   example: "user ApplicationClient1 not found"
 *       400:
 *         $ref: "#/components/responses/400"
 *       403:
 *         $ref: "#/components/responses/403"
 *       500:
 *         $ref: "#/components/responses/500"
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

export default cuserRoute;
