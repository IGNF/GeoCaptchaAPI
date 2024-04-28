/**
 * @openapi
 * components:
 *   schemas:
 *     Payload:
 *       type: object
 *       properties:
 *         captcha:
 *           type: string
 *           enum: [kingpin, puzzle]
 *         infos:
 *           oneof:
 *             - $ref: '#/components/schemas/Kingpin'
 *             - $ref: '#/components/schemas/Puzzle'
 *     Session:
 *       type: object
 *       required:
 *         - payload
 *         - ip
 *         - success
 *         - attempts
 *         - available
 *         - begin
 *         - end
 *       properties:
 *         payload:
 *           $ref: '#/components/schemas/Payload'
 *         ip:
 *           type: string
 *           format: ipv4
 *           description: ip source
 *         success:
 *           type: boolean
 *           description: result of first session attempt (another ones are not saved)
 *         attempts:
 *           type: number
 *           description: number of attempts
 *           format: int64
 *           minimum: 0
 *         available:
 *           type: boolean
 *           description: avaibility of current session, if false, something wrong has happened (multiple ips sources for example)
 *         begin:
 *           type: string
 *           description: session beginning timestamp
 *           format: date-time
 *         end:
 *           type: string
 *           description: session end timestamp
 *           format: date-time
 *       example:
 *         payload: |
 *           captcha: kinpin
 *           infos: { extract: nantes-extract.png, angle: 270 }
 *         ip: 123.123.123.123
 *         success: false
 *         attempts: 0
 *         available: true
 *         begin: 2020-05-12T23:50:21.817Z
 *         end: 2020-05-12T23:53:12.543Z
 */
import express from 'express';
import util from 'util';
import { validationResult, checkSchema, matchedData } from 'express-validator';
import onelogs from '../utils/onelogs.js';
import asyncMiddleware from '../utils/async-wrapper.js';
import mdb from '../backend/mdb-gw.js';

const sessions = express.Router();

sessions.use((req, res, next) => {
  onelogs.msg('debug', onelogs.fmtRequest(req));

  next();
});

const sessionsGetSchema = {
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

// session creation
const sessionsPostSchema = {
  captcha: {
    escape: true,
    notEmpty: {
      errorMessage: 'no token parameter',
    },
    iString: true,
    isIn: {
      options: [['kingpin', 'puzzle']],
      errorMessage: 'Invalid captcha',
    },
    errorMessage: 'error parsing token parameter',
  },
  ip: {
    escape: true,
    notEmpty: {
      errorMessage: 'no ip parameter',
    },
    isIP: true,
    errorMessage: 'error parsing source ip',
  },
};

const sessionsPutSchema = {
  token: {
    escape: true,
    notEmpty: {
      errorMessage: 'no token parameter',
    },
    errorMessage: 'error parsing token parameter',
  },
  ip: {
    escape: true,
    notEmpty: {
      errorMessage: 'no ip parameter',
    },
    isIP: true,
    errorMessage: 'error parsing source ip',
  },
  success: {
    escape: true,
    notEmpty: {
      errorMessage: 'no success parameter',
    },
    isBoolean: true,
  },
};

/**
 * @openapi
 * /sessions:
 *   get:
 *     summary: Retrieve a list of sessions
 *     description: Retrieve a list of sessions (array 1-indexed) from firstObject of nbObjects
 *     tags: [Session]
 *     parameters:
 *       - in: query
 *         name: firstObject
 *         description: index of first object (1 indexed array)
 *         schema:
 *           type: integer
 *           minimum: 0
 *           required: true
 *       - in: query
 *         name: nbObjects
 *         description: number of objects to retrieve
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 20
 *           required: true
 *     responses:
 *       200:
 *         description: sessions listing
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 sessions:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/session'
 *                 msg:
 *                   type: string
 *                   description: number of objects in listing
 *                   example: 'nbObjects: 1'
 *       500:
 *         description: server error
 *       404:
 *         description: error in parameters
 */
sessions.get(
  '/',
  checkSchema(sessionsGetSchema),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'sessions.get');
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

    const { firstObject, nbObjects } = matchedData(req);
    onelogs.msg('debug', `requesting object # ${firstObject} to ${nbObjects}`);

    try {
      result.sessions = await mdb.findAll('sessions', firstObject, nbObjects);
      status = 200;
      if (result.sessions === null) {
        result.msg = 'no object';
      }
      else {
        result.nbObjects = result.sessions.length;
      }
    }
    catch (err) {
      status = 500;
      onelogs.msg('verbose', err);
      result.msg = 'internal server error';
    }

    onelogs.msg('debug', `result sessions.get: ${util.inspect(result)}`);
    res.status(status).send(result);
    return true;
  }),
);

/**
 * @openapi
 * /sessions:
 *   post:
 *     summary: Populate a new session
 *     description: Populate a session with token challenge an ip source
 *     tags: [Session]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/session'
 *     responses:
 *       200:
 *         description: objects listing
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 msg:
 *                   type: string
 *                   enum: ['upload success']
 *                 id:
 *                   type: string
 *                   description: Id of inserted session
 *       500:
 *         description: server error
 *       403:
 *         description: request body empty
 *       404:
 *         description: error in request body
 */
sessions.post(
  '/',
  checkSchema(sessionsPostSchema),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'sessions.post');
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

    const { token, ip } = matchedData(req);

    try {
      const data = {
        token,
        ip,
        begin: Date.now(),
        end: null,
        success: false,
        attempts: 0,
        available: true,
      };
      const id = await mdb.putObject('sessions', data);
      if (id !== null) {
        status = 200;
        result.msg = 'upload success';
        result.id = id;
        onelogs.msg('debug', result.msg);
      }
      else {
        status = 500;
        result.msg = 'upload failed';
        onelogs.msg('debug', result.msg);
      }
    }
    catch (err) {
      onelogs.msg('debug', err);
      status = 500;
      result.msg = err;
    }

    onelogs.msg('debug', `result sessions.post: ${util.inspect(result)}`);
    res.status(status).json(result);
    return true;
  }),
);

/**
 * @openapi
 * /sessions/{id}:
 *   get :
 *     summary: Retrieve a session
 *     description: Retrieve a session
 *     tags: [Session]
 *     parameters:
 *       - in: path
 *         name: id
 *         description: session Id
 *         schema:
 *           type: string
 *           required: true
 *     responses:
 *       200:
 *         description: object fields
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 session:
 *                   type: object
 *                   description: object description
 *                   $ref: '#/components/schemas/session'
 *                 msg:
 *                   type: string
 *                   enum: ['session deleted']
 *                   description: Id of deleted object

*       500:
 *         description: server error
 *       403:
 *         description: request body empty
 *       404:
 *         description: error in request body
 *         example: no object
 */
sessions.get(
  '/:id',
  checkSchema(sessionsSchemaName),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'sessions.get name');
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

    const { id } = matchedData(req);

    onelogs.msg('debug', `id : ${id}`);

    try {
      const loc = await mdb.findObject('sessions', id);
      onelogs.msg('debug', `findObject result: ${util.inspect(loc)}`);
      if (loc !== null) {
        result.session = loc;
        status = 200;
      }
      else {
        result.msg = 'no object';
        status = 404;
      }
    }
    catch (error) {
      result.msg = error;
      status = 500;
    }

    onelogs.msg('debug', `result sessions.get id : ${util.inspect(result)}`);
    res.status(status).send(result);
    return true;
  }),
);

/**
 * @openapi
 * /sessions/{id}:
 *   delete:
 *     summary: Delete a session
 *     description: Delete a session identified by id.
 *     tags: [Session]
 *     parameters:
 *       - in: path
 *         name: id
 *         description: tile Id
 *         schema:
 *           type: string
 *           required: true
 *     responses:
 *       200:
 *         description: object Id deleted
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                   description: Id of deleted object
 *                 msg:
 *                   type: string
 *                   enum: ['session deleted']
 *                   description: Id of deleted object
 *       403:
 *         description: error parsing parameters
 *       404:
 *         description: object not found
 *         example:
 *           {
 *              "msg": "deleting session failed",
 *              "id": "Combs-la-ville"
 *           }
 *       500:
 *         description: server error
 */
sessions.delete(
  '/:id',
  checkSchema(sessionsSchemaName),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'sessions.delete name');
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

    const { id } = req.params;

    onelogs.msg('debug', `id : ${id}`);
    result.id = id;

    try {
      const delStatus = await mdb.deleteObject('sessions', id);
      if (delStatus) {
        status = 200;
        result.msg = 'session deleted';
      }
      else {
        status = 404;
        result.msg = 'deleting session failed';
      }
    }
    catch (e) {
      status = 500;
      result.msg = e;
    }

    res.status(status).send(result);
    return true;
  }),
);

sessions.delete(
  '/',
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'sessions.delete all');
    onelogs.msg('verbose', 'deactivated');
    const status = 200;
    const result = { msg: 'not deleting...' };

    onelogs.msg('debug', onelogs.fmtRequest(req));

    /*
  try {
    const delStatus = await mdb.deleteAllObjects('sessions');
    if (delStatus >= 0) {
      status = 200;
      result = { deleted: delStatus };
    }
    else {
      status = 404;
      result = 'deleting sessions objects failed';
    }
  }
  catch (e) {
    status = 500;
    result = e;
  }
  */

    res.status(status).send(result);
    return true;
  }),
);

export default sessions;
