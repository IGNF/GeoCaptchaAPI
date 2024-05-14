/**
 * @openapi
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
 *       properties:
 *         captcha:
 *           $ref: '#/components/schemas/ListOfChallenges'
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
import tokens from '../utils/tokens.js';
import sessionsControler from '../captchas/sessions.js';

const sessions = express.Router();

sessions.use((req, res, next) => {
  onelogs.msg('debug', onelogs.fmtRequest(req));

  next();
});

const sessionsGetSchema = {
  token: {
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
};

/**
 * @openapi
 * /sessions:
 *   get :
 *     summary: Retrieve a session
 *     description: Retrieve a session
 *     tags:
 *       - 'CLIENT API'
 *     security:
 *       - appKey: []
 *         appId:  []
 *     parameters:
 *       - in: query
 *         name: token
 *         description: challenge token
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
 *       500:
 *         description: server error
 *       403:
 *         description: request body empty
 *       404:
 *         description: error in request body
 *         example: no object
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

    const { token } = matchedData(req, { locations: ['query'] });

    const payload = await tokens.readToken(token);
    if (!payload) {
      status = 401;
      result.msg = 'token error';
      onelogs.msg('error', result);
      return res.status(status).send(result);
    }

    onelogs.inspect('debug', `payload: ${util.inspect(payload)}`);

    try {
      const doc = await sessionsControler.read(payload.session);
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

    res.status(status).send(result);
    return true;
  }),
);

export default sessions;
