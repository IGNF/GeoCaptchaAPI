import express from 'express';
import { validationResult, checkSchema, matchedData } from 'express-validator';
import util from 'util';

import onelogs from '../utils/onelogs.js';
import oneglobals from '../utils/oneglobals.js';
import mdb from '../backend/mdb-gw.js';
import cuser from '../utils/cuser.js';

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
 *           type: string
 *           format: uri
 *         role:
 *           type: string
 *           enum:
 *             - private
 *             - admin
 *       example:
 *         appId: ApplicationClient1
 *         email: support@application-client1.eu
 *         referer: https://application-client1.eu/
 *         role: private
 */

const cuserRoute = express.Router();

const cuserGetSchema = {
  firstObject: {
    notEmpty: {
      errorMessage: 'no parameter firstObject',
    },
    escape: true,
    isInt: {
      options: {
        min: 1,
      },
      errorMessage: 'parameter firstObject error',
    },
  },
  nbObjects: {
    notEmpty: {
      errorMessage: 'no parameter nbObjects',
    },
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

const cuserInitIdSchema = {
  appId: {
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
    escape: false,
    isLength: { options: { max: 256 } },
    notEmpty: {
      errorMessage: 'no referer parameter',
    },
    isURL: true,
    errorMessage: 'error parsing id parameter',
  },
  role: {
    escape: true,
    notEmpty: {
      errorMessage: 'no role provided',
    },
    isIn: { options: [['admin', 'private']] },
    errorMessage: 'error parsing role parameter',
  },
  email: {
    escape: false,
    isString: true,
    isLength: { options: { max: 100 } },
    notEmpty: {
      errorMessage: 'no id parameter',
    },
    isEmail: true,
    errorMessage: 'error parsing id parameter',
  },
};

const cuserIdSchema = {
  appId: {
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
cuserRoute.get('/', checkSchema(cuserGetSchema), async (req, res) => {
  onelogs.msg('verbose', 'cuserRoute.get');
  let status = 500;
  const result = {};

  const validate = validationResult(req);

  if (!validate.isEmpty()) {
    onelogs.msg('error', validate.array());
    status = 400;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }

  const { firstObject, nbObjects } = matchedData(req, {
    locations: ['query'],
  });
  onelogs.msg(
    'debug',
    `requesting cusers from # ${firstObject} to ${nbObjects}`,
  );

  try {
    result.cusers = await mdb.findAll(
      oneglobals.get('COLLECTION_CUSERS'),
      firstObject,
      nbObjects,
    );
    status = 200;
    if (result.cusers === null) {
      result.msg = 'no object';
    }
    else {
      result.nbObjects = result.cusers.length;
    }
  }
  catch (err) {
    status = 500;
    onelogs.msg('verbose', err);
    result.msg = 'internal server error';
  }

  onelogs.msg('debug', `result cusers.get: ${util.inspect(result)}`);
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
 *               referer: https://application-client1.eu/
 *               role: private
 *       400:
 *         $ref: "#/components/responses/400"
 *       403:
 *         $ref: "#/components/responses/403"
 *       500:
 *         $ref: "#/components/responses/500"
 */
cuserRoute.post('/', checkSchema(cuserInitIdSchema), async (req, res) => {
  onelogs.msg('verbose', 'cuserRoute.post');
  let status = 500;
  const result = {};

  const validate = validationResult(req);

  if (!validate.isEmpty()) {
    onelogs.msg('error', validate.array());
    status = 400;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }

  const { appId, email, referer, role } = matchedData(req, {
    locations: ['body'],
  });

  const user = { appId, email, referer, role };

  // store / update cuser
  try {
    const doc = await cuser.createOrUpdateUser(user);
    if (doc === null) {
      status = 500;
      result.msg = 'error creating / updating user';
      res.status(status).json(result);
      return true;
    }
    else {
      status = 201;
      result.msg = 'creating / updating user';
      result.cuser = doc;
      res.status(status).json(result);
      return true;
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    status = 500;
    result.msg = 'error creating / updating user';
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
 *                     referer: https://application-client1.eu/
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
  onelogs.msg('verbose', 'cuserRoute.get appId');
  let status = 500;
  const result = {};

  const validate = validationResult(req);

  if (!validate.isEmpty()) {
    onelogs.msg('error', validate.array());
    status = 400;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }

  const { appId } = matchedData(req, {
    locations: ['params'],
  });

  try {
    const user = await mdb.findUser(appId);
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
 * /admin/cuser:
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
  onelogs.msg('verbose', 'cuserRoute.delete cuser');
  let status = 500;
  const result = {};

  const validate = validationResult(req);

  if (!validate.isEmpty()) {
    onelogs.msg('error', validate.array());
    status = 400;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }

  const { appId } = matchedData(req, {
    locations: ['params'],
  });

  if (appId === 'admin') {
    onelogs.msg('error', 'deleting admin is forbidden');
    status = 400;
    result.msg = 'deleting admin is forbidden';
    res.status(status).send(result);
    return true;
  }

  if (appId === undefined || appId === '' || appId === null) {
    onelogs.msg('error', 'deleting unavailable appId');
    status = 400;
    result.msg = 'no appId parameter available';
    res.status(status).send(result);
    return true;
  }
  try {
    const deleted = await mdb.deleteUser(appId);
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
