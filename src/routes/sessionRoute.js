import express from 'express';
import util from 'util';
import { validationResult, checkSchema, matchedData } from 'express-validator';

import onelogs from '../utils/onelogs.js';
import mdb from '../backend/mdb-gw.js';
import oneglobals from '../utils/oneglobals.js';
import rs from '../jobs/sessions.js';

/**
 * @swagger
 * components:
 *   schemas:
 *     Session:
 *       type: object
 *       required:
 *         - captcha
 *         - ip
 *         - success
 *         - attempts
 *         - available
 *         - begin
 *         - end
 *         - visited
 *         - referer
 *         - challengeId
 *       properties:
 *         captcha:
 *           type: object
 *           required:
 *             - type
 *             - challenge
 *           properties:
 *             type:
 *               type: string
 *               $ref: "#/components/schemas/ChallengeType"
 *             challenge:
 *               type: string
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
 *         visited:
 *           type: boolean
 *           description: the session has been visited by application
 *         referer:
 *           type: string
 *           format: uri
 *         challengeId:
 *           type: string
 *           description: encrypted challenge token (A256CBC-HS512 algorithm)
 */

const sessionRoute = express.Router();

sessionRoute.use((req, res, next) => {
  onelogs.msg('debug', onelogs.fmtRequest(req));

  next();
});

const sessionGetSchema = {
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

/*const challengeIdSchema = {
  challengeId: {
    escape: true,
    notEmpty: {
      errorMessage: 'no challenge token',
    },
    isString: true,
    matches: {
      options: /^eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0\.\./,
    },
    isLength: { options: { min: 266, max: 266 } },
    errorMessage: 'error parsing token parameter',
  },
};*/

const sessionIdSchema = {
  sessionId: {
    escape: true,
    notEmpty: {
      errorMessage: 'no mongo Id',
    },
    isString: true,
    errorMessage: 'error parsing mongo ObjectID parameter',
  },
};

const sessionResetSchema = {
  'full-no-remorse-no-regret': {
    escape: true,
    notEmpty: {
      errorMessage: 'no all parameter',
    },
    isBoolean: true,
    errorMessage: 'error parsing all parameter',
  },
  begin: {
    optional: true,
    escape: true,
    isISO8601: { strict: true, strictSeparator: true },
    errorMessage: 'error parsing begin Date - Time parameter',
  },
  end: {
    optional: true,
    escape: true,
    isISO8601: { strict: true, strictSeparator: true },
    errorMessage: 'error parsing begin Date - Time parameter',
  },
};

/**
 * @swagger
 * /admin/session:
 *   get:
 *     tags:
 *       - ADMIN API
 *     summary: get all sessions
 *     description: "get all sessions"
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
 *         description: sessions listing
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 captcha:
 *                   type: array
 *                   items:
 *                     $ref: "#/components/schemas/Session"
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
sessionRoute.get('/', checkSchema(sessionGetSchema), async (req, res) => {
  onelogs.msg('verbose', 'session.get');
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
    `requesting sessions from # ${firstObject} of ${nbObjects} objects`,
  );

  try {
    result.sessions = await mdb.findAll(
      oneglobals.get('COLLECTION_SESSIONS'),
      firstObject,
      nbObjects,
    );
    status = 200;
    if (result.sessions === null || result.sessions === undefined) {
      result.msg = 'no object';
    }
    else {
      result.nbObjects = result.sessions.length;
    }
  }
  catch (err) {
    status = 500;
    onelogs.msg('error', err);
    result.msg = 'internal server error';
  }

  onelogs.msg('debug', `result sessions.get: ${util.inspect(result)}`);
  res.status(status).send(result);
  return true;
});

/**
 * @swagger
 * /admin/session/{sessionId}:
 *   get:
 *     tags:
 *       - ADMIN API
 *     summary: get the session document
 *     description: get the session document
 *     security:
 *       - apiKey: []
 *         appId: []
 *     parameters:
 *       - name: sessionId
 *         in: path
 *         required: true
 *         description: The session ID
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: session
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/Session"
 *             example:
 *               captcha:
 *                 type: kingpin
 *                 challenge:
 *                   name: 28350-97424
 *                   backendId: 28350-97424-backend.png
 *                   frontendId: 28350-97424-frontend.png
 *                   angle: 74
 *               ip: 192.133.134.28
 *               success: false
 *               attempts: 0
 *               available: true
 *               begin: 2024-11-11T18:20:20.244Z
 *               end: 2020-05-12T23:53:12.543Z
 *               visited: false
 *               referer: https://aplication-client1.ign.fr
 *               challengeId: eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..KK-toKnclYZ_NkoQr08Kyw._tKqpY6atGRA_7gsgGZ-Q89ezi8N7ByxMWl6-zrnwr953jfeB8Bmi189XfE9as-7Tmi3NrSQV1IRd7WXSoL-5qXDtIGqZx49Hha71O6GG0frXnoJTIua-th7WSru8c3SU2sw5Ps75q9_UB7RlDGM_g.7xl-oh0_YZ4g4iAxBd06l0RLpUnvr_zr26ZXUtqtDeg
 *       400:
 *         $ref: "#/components/responses/400"
 *       403:
 *         $ref: "#/components/responses/403"
 *       500:
 *         $ref: "#/components/responses/500"
 */
sessionRoute.get(
  '/:sessionId',
  checkSchema(sessionIdSchema),
  async (req, res) => {
    onelogs.msg('verbose', 'session.get sessionId');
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

    const { sessionId } = matchedData(req, {
      locations: ['params'],
    });

    try {
      const doc = await mdb.getObject(
        oneglobals.get('COLLECTION_SESSIONS'),
        sessionId,
      );
      onelogs.msg('debug', `session read: ${util.inspect(doc)}`);
      if (doc !== null) {
        result.session = doc;
        status = 200;
      }
      else {
        result.msg = 'no object';
        status = 404;
      }
    }
    catch (error) {
      onelogs.msg('error', error);
      result.msg = 'service unvailable';
      status = 500;
    }

    return res.status(status).send(result);
  },
);

/**
 * @swagger
 * /admin/session/{sessionId}:
 *   delete:
 *     tags:
 *       - ADMIN API
 *     summary: Delete a session
 *     description: Delete a session
 *     security:
 *       - apiKey: []
 *         appId: []
 *     parameters:
 *       - name: sessionId
 *         in: path
 *         required: true
 *         description: MongoDB session ID
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: session deleted
 *       404:
 *         description: no session found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 msg:
 *                   type: string
 *                   example: "session < session ID > not found"
 *       400:
 *         $ref: "#/components/responses/400"
 *       403:
 *         $ref: "#/components/responses/403"
 *       500:
 *         $ref: "#/components/responses/500"
 */
sessionRoute.delete(
  '/:sessionId',
  checkSchema(sessionIdSchema),
  async (req, res) => {
    onelogs.msg('verbose', 'sessionRoute.delete sessionId');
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

    const { sessionId } = matchedData(req, {
      locations: ['params'],
    });

    if (sessionId === undefined || sessionId === '' || sessionId === null) {
      onelogs.msg('error', 'deleting unavailable challengeId');
      status = 400;
      result.msg = 'no challengeId parameter available';
      res.status(status).send(result);
      return true;
    }
    try {
      const deleted = await mdb.deleteObjectById(
        oneglobals.get('COLLECTION_SESSIONS'),
        sessionId,
      );
      if (deleted) {
        status = 204;
        result.msg = `${sessionId} deleted`;
      }
      else {
        status = 404;
        result.msg = `${sessionId} not found`;
      }
    }
    catch (err) {
      onelogs.msg('error', err);
      status = 500;
      result.msg = 'error deleting session';
      res.status(status).json(result);
      return true;
    }

    return res.status(status).send(result);
  },
);

sessionRoute.delete(
  '/:sessionId',
  checkSchema(sessionIdSchema),
  async (req, res) => {
    onelogs.msg('verbose', 'sessionRoute.delete sessionId');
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

    const { sessionId } = matchedData(req, {
      locations: ['params'],
    });

    if (sessionId === undefined || sessionId === '' || sessionId === null) {
      onelogs.msg('error', 'deleting unavailable sessionId');
      status = 400;
      result.msg = 'no sessionId parameter available';
      res.status(status).send(result);
      return true;
    }
    try {
      const deleted = await mdb.deleteObjectById(sessionId);
      if (deleted) {
        status = 204;
        result.msg = `${sessionId} deleted`;
      }
      else {
        status = 404;
        result.msg = `${sessionId} not found`;
      }
    }
    catch (err) {
      onelogs.msg('error', err);
      status = 500;
      result.msg = 'error deleting session';
      res.status(status).json(result);
      return true;
    }

    return res.status(status).send(result);
  },
);

/**
 * @swagger
 * /admin/session/reset:
 *   post:
 *     tags:
 *       - RESET API
 *     summary: Reset sessions resources
 *     description: Reset sessions resources
 *     security:
 *       - apiKey: []
 *         appId: []
 *     requestBody:
 *       description: reset parameters
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - all
 *             properties:
 *               begin:
 *                 type: string
 *                 format: date-time
 *                 example: 2017-07-19T14:32:00Z
 *               end:
 *                 type: string
 *                 format: date-time
 *                 example: 2017-07-21T17:32:28Z
 *               full-no-remorse-no-regret:
 *                 type: boolean
 *                 example: false
 *     responses:
 *       200:
 *         description: sessions reseted
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 deletedSessions:
 *                   type: integer
 *                   description: number of sessions deleted
 *                   example: 12
 *                 msg:
 *                   type: string
 *                   example: "Sessions reseted"
 *       400:
 *         $ref: "#/components/responses/400"
 *       403:
 *         $ref: "#/components/responses/403"
 *       500:
 *         $ref: "#/components/responses/500"
 */
sessionRoute.post(
  '/reset',
  checkSchema(sessionResetSchema),
  async (req, res) => {
    onelogs.msg('verbose', 'session/reset POST');
    let status = 500;
    const result = {};

    onelogs.msg('debug', onelogs.fmtRequest(req));

    const validate = validationResult(req);

    if (!validate.isEmpty()) {
      onelogs.msg('error', validate.array());
      status = 400;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }

    let full = matchedData(req, {
      locations: ['body'],
    })['full-no-remorse-no-regret'];
    const { begin, end } = matchedData(req, {
      locations: ['body'],
    });

    if (full === 'true') {
      full = true;
    }
    else if (full === 'false') {
      full = false;
    }
    else {
      onelogs.msg('error', 'full is not available');
      status = 400;
      result.msg = 'full is not available';
      res.status(status).send(result);
      return true;
    }

    onelogs.msg(
      'debug',
      `Resting : all: ${full} / from : ${begin} to :  ${end}`,
    );

    try {
      const sr = await rs.reset_sessions(full, begin, end);
      onelogs.msg('debug', `sr: ${util.inspect(sr)}`);
      if (sr !== null) {
        status = 200;
        result.msg = 'sessions reseted';
        result.deletedSessions = sr.deletedSessions;
      }
    }
    catch (err) {
      onelogs.msg('error', err);
    }

    res.status(status).json(result);
    return true;
  },
);

export default sessionRoute;
