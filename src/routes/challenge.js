import express from 'express';
import { validationResult, checkSchema, matchedData } from 'express-validator';
import util from 'util';
import onelogs from '../utils/onelogs.js';
import tokens from '../utils/tokens.js';
import sessions from '../captchas/sessions.js';
import oneglobals from '../utils/oneglobals.js';
import cleanReferer from '../utils/cleanreferer.js';
import { Buffer } from 'buffer';
import mdb from '../backend/mdb-gw.js';

/**
 * @swagger
 * components:
 *   schemas:
 *     ChallengeProposal:
 *       type: string
 *       format: byte
 *       description: base64 encoded proposal for challenge resolution
 *     ChallengeType:
 *       type: string
 *       enum:
 *         - kingpin
 *         - quiz
 */

const challenge = express.Router();

challenge.use((req, res, next) => {
  onelogs.msg('debug', onelogs.fmtRequest(req));
  next();
});

const getchallengeSchema = {
  type: {
    escape: true,
    notEmpty: {
      errorMessage: 'no challenge type',
    },
    isIn: { options: [['kingpin', 'quiz']] },
    errorMessage: 'error parsing type parameter',
  },
  referer: {
    notEmpty: {
      errorMessage: 'no referer',
    },
    isURL: true,
    errorMessage: 'error parsing referer parameter',
  },
};

const challengeAttemptSchema = {
  challengeId: {
    escape: true,
    notEmpty: {
      errorMessage: 'no challenge ID',
    },
    isString: true,
    matches: {
      options: /^eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0\.\./,
    },
    //isLength: { options: { min: 266, max: 512} },
    isLength: { options: { max: 512} },
    errorMessage: 'error parsing token parameter',
  },
  value: {
    escape: true,
    optional: true,
    isBase64: true,
  },
  referer: {
    notEmpty: {
      errorMessage: 'no referer',
    },
    isURL: true,
    errorMessage: 'error parsing referer parameter',
  },
};

const challengeValidationSchema = {
  challengeId: {
    escape: true,
    notEmpty: {
      errorMessage: 'no challenge ID',
    },
    isString: true,
    matches: {
      options: /^eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0\.\./,
    },
    //isLength: { options: { min: 266, max: 512} },
    isLength: { options: { max: 512} },
    errorMessage: 'error parsing token parameter',
  },
};

const challengeResourceSchema = {
  challengeId: {
    escape: true,
    notEmpty: {
      errorMessage: 'no challenge ID',
    },
    isString: true,
    matches: {
      options: /^eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0\.\./,
    },
    //isLength: { options: { min: 266, max: 512} },
    isLength: { options: { max: 512} },
    errorMessage: 'error parsing token parameter',
  },
  referer: {
    notEmpty: {
      errorMessage: 'no referer',
    },
    isURL: true,
    errorMessage: 'error parsing referer parameter',
  },
};

/**
 * @swagger
 * /challenge:
 *  get:
 *    tags:
 *      - CHALLENGE API
 *    summary: Get a new challenge
 *    description: Get a new challenge from [ Kingpin, Quiz ]
 *    parameters:
 *      - in: query
 *        name: type
 *        description: Type of challenge to return
 *        schema:
 *          $ref: "#/components/schemas/ChallengeType"
 *        required: true
 *    responses:
 *      200:
 *        description: challenge created
 *        content:
 *          application/json:
 *            schema:
 *              type: object
 *              properties:
 *                challengeId:
 *                  type: string
 *                  description: encrypted challenge token (A256CBC-HS512 algorithm)
 *            examples:
 *              challenge token:
 *                value:
 *                  challengeId: eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..-WVjDIm--gJOa9G4kZfYyg.e4Yo6t3HX0J6IrCbnhOG92CA1Oo2WsrHEHiNOMBAQFgqjn2U6h3BSJ5Ajaortu238wKGxKSNm8FwRj_zteA4sLasQhsIVIzzok-9CLuK6W77I8LZedWho9M8m5G34S8ja_Iy0lZExdSA164ovTky8g.7QUzXhDCm0akL6Ns9QPqPD7lSLqkBaKU3ETn-pzyYIs
 *      400:
 *        $ref: "#/components/responses/400"
 *      500:
 *        $ref: "#/components/responses/500"
 */
challenge.get('/', checkSchema(getchallengeSchema), async (req, res) => {
  onelogs.msg('verbose', 'challenge.get');
  const result = {};
  let status = 500;

  const validate = validationResult(req);

  if (!validate.isEmpty()) {
    onelogs.msg('error', validate.array());
    status = 400;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }

  const { type } = matchedData(req, { locations: ['query'] });
  let { referer } = matchedData(req, { locations: ['headers'] });
  referer = cleanReferer(referer);

  onelogs.msg('debug', `requesting challenge type ${type} from ${referer}`);

  let currSession = null;

  try {
    currSession = await sessions.create(type, req.ip, referer);

  }
  catch (err) {
    onelogs.msg('error', err);
    status = 500;
    result.msg = 'no challenge available';
  }

  if (!currSession) {
    status = 500;
    result.msg = 'no challenge available';
    onelogs.msg('error', 'challenge creation error');
  }
  else {
    const payload = {
      time: currSession.begin,
      type: 'challenge',
      session: currSession._id.toString(),
    };

    onelogs.msg('debug'," currSesssion payload : ");
    onelogs.msg('debug',payload);


    try {
      const challengeId = await tokens.generateToken(
        payload,
        oneglobals('TOKEN_LIFETIME'),
      );
      onelogs.msg('debug','challengeID payload : '+util.inspect(payload));
      onelogs.msg('debug','challengeID lifetime : '+oneglobals('TOKEN_LIFETIME'));
      onelogs.msg('debug','challengeID from /challenge : '+challengeId);
      if (!challengeId) {
        status = 500;
        result.msg = 'no tokenization available';
        onelogs.msg('error', 'tokens.generateToken error');
      }

      const doc = await sessions.add_challenge(currSession._id.toString(), challengeId);
      if (doc === null) {
        status = 500;
        result.msg = 'internal server error';
      }
      else {
        status = 200;
        result.challengeId = doc.challengeId;
      }
    }
    catch (err) {
      onelogs.msg('error', err);
      status = 500;
      result.msg = 'no challenge available';
    }
  }

  res.status(status).send(result);
  return true;
});

/**
 * @swagger
 * /challenge/{challengeId}:
 *   get:
 *     tags:
 *       - CHALLENGE API
 *     summary: Get resource challenge (PNG or JSON)
 *     parameters:
 *       - name: challengeId
 *         in: path
 *         description: The challenge ID
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: challenge resources
 *         content:
 *           image/png:
 *             schema:
 *               type: string
 *               format: binary
 *               example: buffer of PNG sprite
 *           application/json:
 *             schema:
 *               properties:
 *                 question:
 *                   type: string
 *                   example: quel nombre est avant 458 ?
 *       400:
 *         $ref: "#/components/responses/400"
 *       500:
 *         $ref: "#/components/responses/500"
 */
challenge.get(
  '/:challengeId',
  checkSchema(challengeResourceSchema),
  async (req, res) => {
    onelogs.msg('verbose', 'challenge.get image');
    const result = {};
    let status = 500;

    const validate = validationResult(req);

    if (!validate.isEmpty()) {
      onelogs.msg('error', validate.array());
      status = 400;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }

    const { challengeId } = matchedData(req, {
      locations: ['params'],
    });
    let { referer } = matchedData(req, { locations: ['headers'] });
    referer = cleanReferer(referer);

    const payload = await tokens.readToken(challengeId);
    if (!payload) {
      status = 400;
      result.msg = 'Challenge ID parsing error';
      onelogs.msg('error', result.msg);
      return res.status(status).send(result);
    }

    let session = null;
    try {
      session = await mdb.getObject(
        oneglobals('COLLECTION_SESSIONS'),
        payload.session,
      );
      if (session === null) {
        onelogs.msg('error', `no session id ${payload.session} available`);
        return null;
      }
    }
    catch (err) {
      onelogs.msg('error', err);
      return null;
    }

    if (session.referer !== referer) {
      result.msg = 'no data available';
      status = 400;
      onelogs.msg(
        'error',
        `no matching for referer: ${session.referer} != ${referer}`,
      );
      return res.status(status).send(result);
    }

    if (session.ip !== req.ip) {
      result.msg = 'no data available';
      status = 400;
      onelogs.msg('error', `no matching for IP: ${session.ip} != ${req.ip}`);
      return res.status(status).send(result);
    }

    try {
      const resource = await sessions.getResource(session);
      if (resource === null) {
        result.msg = 'no data available';
        status = 500;
        onelogs.msg('error', result.msg);
      }
      else if (Buffer.isBuffer(resource)) {
        // png image
        res.type('image/png');
        status = 200;
        return res.status(status).send(resource);
      }
      else if (typeof resource === 'object') {
        // png image
        res.type('application/json');
        status = 200;
        return res.status(status).send(resource);
      }
      else {
        result.msg = 'no data available';
        status = 500;
        onelogs.msg('error', result);
      }
    }
    catch (error) {
      result.msg = 'service unavailable';
      status = 500;
      onelogs.msg('error', error);
    }

    return res.status(status).send(result);
  },
);

/**
 * @swagger
 * /challenge/{challengeId}/attempt:
 *   get:
 *     tags:
 *       - CHALLENGE API
 *     summary: Attempt to resolve a challenge
 *     description: Attempt to resolve a challenge
 *     parameters:
 *       - name: challengeId
 *         in: path
 *         description: The challenge ID
 *         required: true
 *         schema:
 *           type: string
 *       - name: value
 *         in: query
 *         description: the challenge response
 *         required: true
 *         schema:
 *           $ref: "#/components/schemas/ChallengeProposal"
 *     responses:
 *       200:
 *         description: Challenge result
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required:
 *                 - result
 *               properties:
 *                 result:
 *                   type: boolean
 *             examples:
 *               sucessfull_attempt:
 *                 value:
 *                   result: true
 *                   msg: first attempt
 *               failed_attempt:
 *                 value:
 *                   result: false
 *                   msg: first attempt
 *               too_much_time:
 *                 value:
 *                   result: false
 *                   msg: deadline exceeded
 *               too_much_attempt:
 *                 value:
 *                   result: false
 *                   msg: too much attempts
 *       400:
 *         $ref: "#/components/responses/400"
 *       500:
 *         $ref: "#/components/responses/500"
 */
challenge.get(
  '/:challengeId/attempt',
  checkSchema(challengeAttemptSchema),
  async (req, res) => {
    onelogs.msg('verbose', 'challenge.attempt');
    const result = {};
    let status = 500;

    const validate = validationResult(req);

    if (!validate.isEmpty()) {
      onelogs.msg('error', validate.array());
      status = 400;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }

    const { challengeId } = matchedData(req, { locations: ['params'] });
    const { value } = matchedData(req, { locations: ['query'] });
    let { referer } = matchedData(req, { locations: ['headers'] });
    referer = cleanReferer(referer);

    const base64Buffer = Buffer.from(value, 'base64');
    const stringBase64Decoded = base64Buffer.toString();
    const infos = JSON.parse(stringBase64Decoded);
    onelogs.msg('debug', `infos : ${util.inspect(infos)}`);

    try {
      const payload = await tokens.readToken(challengeId);
      if (!payload) {
        status = 400;
        result.msg = 'Challenge ID parsing error';
        onelogs.msg('error', result);
        return res.status(status).send(result);
      }

      onelogs.inspect('debug', `payload: ${util.inspect(payload)}`);

      let session = null;
      try {
        session = await mdb.getObject(
          oneglobals('COLLECTION_SESSIONS'),
          payload.session,
        );
        if (session === null) {
          onelogs.msg('error', `no session id ${payload.session} available`);
          return null;
        }
      }
      catch (err) {
        onelogs.msg('error', err);
        return null;
      }

      if (session.referer !== referer) {
        result.msg = 'no data available';
        status = 400;
        onelogs.msg(
          'error',
          `no matching for referer: ${session.referer} != ${referer}`,
        );
        return res.status(status).send(result);
      }

      if (session.ip !== req.ip) {
        result.msg = 'no data available';
        status = 400;
        onelogs.msg('error', `no matching for IP: ${session.ip} != ${req.ip}`);
        return res.status(status).send(result);
      }

      const test = await sessions.update(
        payload.session,
        req.ip,
        referer,
        infos,
      );
      onelogs.msg('debug', `challenge test : ${test}`);

      if (test === 1) {
        status = 200;
        result.result = true;
        result.msg = 'is human';
      }
      else if (test === 0) {
        status = 200;
        result.result = false;
        result.msg = 'not human';
      }
      else if (test > 1) {
        status = 200;
        result.result = false;
        result.msg = 'too much attempts';
      }
      else {
        // test === null or undefined
        status = 500;
        result.msg = 'internal server error';
      }
    }
    catch (err) {
      onelogs.msg('error', err);
      status = 500;
      result.msg = 'no challenge available';
    }

    return res.status(status).json(result);
  },
);

/**
 * @swagger
 * /challenge/{challengeId}/validation:
 *   get:
 *     tags:
 *       - CHALLENGE API
 *     summary: Validate a challenge attempt
 *     description: Validate a challenge attempt
 *     security:
 *       - apiKey: []
 *         appId: []
 *     parameters:
 *       - name: challengeId
 *         in: path
 *         description: The challenge ID
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Challenge result
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required:
 *                 - success
 *                 - captcha
 *                 - ip
 *                 - attempts
 *                 - available
 *                 - begin
 *                 - end
 *               properties:
 *                 success:
 *                   type: boolean
 *                   description: result of first session attempt (another ones are not saved)
 *                 captcha:
 *                   $ref: "#/components/schemas/ChallengeType"
 *                 ip:
 *                   type: string
 *                   format: ipv4
 *                   description: ip source of the last attempt
 *                 attempts:
 *                   type: number
 *                   description: number of attempts
 *                   format: int64
 *                   minimum: 0
 *                 available:
 *                   type: boolean
 *                   description: avaibility of current session, if false, something wrong has happened (multiple ips sources for example)
 *                 begin:
 *                   type: string
 *                   description: beginning session timestamp
 *                   format: date-time
 *                 end:
 *                   type: string
 *                   description: end session timestamp
 *                   format: date-time
 *             examples:
 *               successfull challenge:
 *                 value:
 *                   success: true
 *                   captcha: kinpin
 *                   ip: 123.123.123.123
 *                   attempts: 1
 *                   available: false
 *                   begin: 2020-05-12T23:50:21.817Z
 *                   end: 2020-05-12T23:53:12.543Z
 *               challenge failed (bad response):
 *                 value:
 *                   success: false
 *                   captcha: kinpin
 *                   ip: 123.123.123.123
 *                   attempts: 1
 *                   available: false
 *                   begin: 2020-05-12T23:50:21.817Z
 *                   end: null
 *               challenge failed (attempts > 1):
 *                 value:
 *                   success: false
 *                   captcha: kinpin
 *                   ip: 123.123.123.123
 *                   attempts: 50
 *                   available: false
 *                   begin: 2020-05-12T23:50:21.817Z
 *                   end: null
 *       400:
 *         $ref: "#/components/responses/400"
 *       403:
 *         $ref: "#/components/responses/403"
 *       500:
 *         $ref: "#/components/responses/500"
 */
challenge.get(
  '/:challengeId/validation',
  checkSchema(challengeValidationSchema),
  async (req, res) => {
    onelogs.msg('verbose', 'challenge.validation');
    const result = {};
    let status = 500;

    const validate = validationResult(req);

    if (!validate.isEmpty()) {
      onelogs.msg('error', validate.array());
      status = 400;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }

    const { challengeId } = matchedData(req, { locations: ['params'] });
    const appId = matchedData(req, { locations: ['headers'] })['x-app-id'];

    onelogs.inspect('debug', `appID: ${util.inspect(appId)}`);

    try {
      const payload = await tokens.readToken(challengeId);
      if (!payload) {
        status = 400;
        result.msg = 'Challenge ID parsing error';
        onelogs.msg('error', result);
        return res.status(status).send(result);
      }

      onelogs.inspect('debug', `payload: ${util.inspect(payload)}`);

      const appReferer = await mdb.findUser(appId).then((user) => {
        onelogs.inspect('debug', `user for referer: ${util.inspect(user)}`);
        return cleanReferer(user.referer);
      });

      const session = await sessions.read(payload.session);

      if (session.referer !== appReferer) {
        onelogs.msg(
          'error',
          `different referers : ${session.referer} <> ${appReferer}`,
        );
        result.result = false;
        result.msg = 'Application unknown';
        status = 400;
      }
      else {
        result.result = session.success;
        result.msg = session;
        status = 200;
      }
    }
    catch (err) {
      onelogs.msg('error', err);
      status = 500;
      result.msg = 'no challenge available';
    }

    return res.status(status).json(result);
  },
);




/*
challenge.get(
  '/:challengeId',
  checkSchema(challengeResourceSchema),
  async (req, res) => {
    onelogs.msg('verbose', 'challenge.get image');
    const result = {};
    let status = 500;

    const validate = validationResult(req);

    if (!validate.isEmpty()) {
      onelogs.msg('error', validate.array());
      status = 400;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }

    const { challengeId } = matchedData(req, {
      locations: ['params'],
    });
    let { referer } = matchedData(req, { locations: ['headers'] });
    referer = cleanReferer(referer);

    const payload = await tokens.readToken(challengeId);
    if (!payload) {
      status = 400;
      result.msg = 'Challenge ID parsing error';
      onelogs.msg('error', result.msg);
      return res.status(status).send(result);
    }

    let session = null;
    try {
      session = await mdb.getObject(
        oneglobals('COLLECTION_SESSIONS'),
        payload.session,
      );
      if (session === null) {
        onelogs.msg('error', `no session id ${payload.session} available`);
        return null;
      }
    }
    catch (err) {
      onelogs.msg('error', err);
      return null;
    }

    if (session.referer !== referer) {
      result.msg = 'no data available';
      status = 400;
      onelogs.msg(
        'error',
        `no matching for referer: ${session.referer} != ${referer}`,
      );
      return res.status(status).send(result);
    }

    if (session.ip !== req.ip) {
      result.msg = 'no data available';
      status = 400;
      onelogs.msg('error', `no matching for IP: ${session.ip} != ${req.ip}`);
      return res.status(status).send(result);
    }

    try {
      const resource = await sessions.getResource(session);
      if (resource === null) {
        result.msg = 'no data available';
        status = 500;
        onelogs.msg('error', result.msg);
      }
      else if (Buffer.isBuffer(resource)) {
        // png image
        res.type('image/png');
        status = 200;
        return res.status(status).send(resource);
      }
      else if (typeof resource === 'object') {
        // png image
        res.type('application/json');
        status = 200;
        return res.status(status).send(resource);
      }
      else {
        result.msg = 'no data available';
        status = 500;
        onelogs.msg('error', result);
      }
    }
    catch (error) {
      result.msg = 'service unavailable';
      status = 500;
      onelogs.msg('error', error);
    }

    return res.status(status).send(result);
  },
);
*/

export default challenge;
