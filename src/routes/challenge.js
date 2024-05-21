import express from 'express';
import process from 'process';
import dotenv from 'dotenv';
import { validationResult, checkSchema, matchedData } from 'express-validator';
import util from 'util';
import onelogs from '../utils/onelogs.js';
import asyncMiddleware from '../utils/async-wrapper.js';
import tokens from '../utils/tokens.js';
import sessions from '../captchas/sessions.js';
import { Buffer } from 'buffer';

dotenv.config();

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
    isIn: { options: [['kingpin', 'puzzle']] },
    errorMessage: 'error parsing type parameter',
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
    isLength: { options: { min: 266, max: 266 } },
    errorMessage: 'error parsing token parameter',
  },
  value: {
    escape: true,
    optional: true,
    isBase64: true,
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
    isLength: { options: { min: 266, max: 266 } },
    errorMessage: 'error parsing token parameter',
  },
};

const getImagechallengechema = {
  challengeId: {
    escape: true,
    notEmpty: {
      errorMessage: 'no challenge ID',
    },
    isString: true,
    matches: {
      options: /^eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0\.\./,
    },
    isLength: { options: { min: 266, max: 266 } },
    errorMessage: 'error parsing token parameter',
  },
  imageId: {
    escape: true,
    notEmpty: {
      errorMessage: 'no challenge image',
    },
    isString: true,
    errorMessage: 'error parsing image parameter',
  },
};

challenge.get(
  '/',
  checkSchema(getchallengeSchema),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'challenge.get');
    let result = {};
    let status = 500;

    const validate = validationResult(req);

    if (!validate.isEmpty()) {
      onelogs.msg('error', validate.array());
      status = 403;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }

    const { type } = matchedData(req, { locations: ['query'] });
    onelogs.msg('debug', `requesting challenge type ${type}`);

    if (type !== 'kingpin') {
      onelogs.msg('error', 'only captcha Kingpin available yet');
      status = 500;
      result.msg = 'captcha unavailable';
      res.status(status).send(result);
      return true;
    }

    let currSession = null;

    try {
      currSession = await sessions.create(type, req.ip);
    }
    catch (err) {
      onelogs.msg('error', err);
      status = 500;
      result = 'no challenge available';
    }

    if (!currSession) {
      status = 500;
      result = 'no challenge available';
      onelogs.msg('error', 'challenge creation error');
    }
    else {
      const payload = {
        time: currSession.begin,
        type: 'challenge',
        session: currSession._id,
      };

      try {
        const challengeId = await tokens.generateToken(
          payload,
          process.env.TOKEN_LIFETIME,
        );
        if (!challengeId) {
          status = 500;
          result = 'no tokenization available';
          onelogs.msg('error', 'tokens.generateToken error');
        }

        status = 200;
        result.challengeId = challengeId;
      }
      catch (err) {
        onelogs.msg('error', err);
        status = 500;
        result = 'no challenge available';
      }
    }

    res.status(status).send(result);
    return true;
  }),
);

challenge.get(
  '/:challengeId/attempt',
  checkSchema(challengeAttemptSchema),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'challenge.attempt');
    let result = {};
    let status = 500;

    const validate = validationResult(req);

    if (!validate.isEmpty()) {
      onelogs.msg('error', validate.array());
      status = 403;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }

    const { challengeId } = matchedData(req, { locations: ['params'] });
    const { value } = matchedData(req, { locations: ['query'] });

    const base64Buffer = Buffer.from(value, 'base64');
    const stringBase64Decoded = base64Buffer.toString();
    const infos = JSON.parse(stringBase64Decoded);
    onelogs.msg('debug', `infos : ${util.inspect(infos)}`);

    try {
      const payload = await tokens.readToken(challengeId);
      if (!payload) {
        status = 401;
        result.msg = 'token error';
        onelogs.msg('error', result);
        return res.status(status).send(result);
      }

      onelogs.inspect('debug', `payload: ${util.inspect(payload)}`);

      const test = await sessions.update(payload.session, req.ip, infos);
      onelogs.msg('debug', `puzzle challenge test : ${test}`);

      if (!test) {
        status = 401;
        result = 'not human';
      }
      else {
        status = 200;
        result = 'is human';
      }
    }
    catch (err) {
      onelogs.msg('error', err);
      status = 500;
      result = 'no challenge available';
    }

    return res.status(status).json(result);
  }),
);

challenge.get(
  '/:challengeId/validation',
  checkSchema(challengeValidationSchema),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'challenge.validation');
    let result = {};
    let status = 500;

    const validate = validationResult(req);

    if (!validate.isEmpty()) {
      onelogs.msg('error', validate.array());
      status = 403;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }

    const { challengeId } = matchedData(req, { locations: ['params'] });

    try {
      const payload = await tokens.readToken(challengeId);
      if (!payload) {
        status = 401;
        result.msg = 'token error';
        onelogs.msg('error', result);
        return res.status(status).send(result);
      }

      onelogs.inspect('debug', `payload: ${util.inspect(payload)}`);

      const session = await sessions.read(payload.session);
      result = { ...session };
      status = 200;
    }
    catch (err) {
      onelogs.msg('error', err);
      status = 500;
      result = 'no challenge available';
    }

    return res.status(status).json(result);
  }),
);

challenge.get(
  '/:challengeId/image/:imageId',
  checkSchema(getImagechallengechema),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'challenge.get image');
    let result = {};
    let status = 500;

    const validate = validationResult(req);

    if (!validate.isEmpty()) {
      onelogs.msg('error', validate.array());
      status = 403;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }

    const { challengeId, imageId } = matchedData(req, {
      locations: ['params'],
    });

    const payload = await tokens.readToken(challengeId);
    if (!payload) {
      status = 401;
      result = 'token error';
      onelogs.msg('error', result);
      return res.status(status).send(result);
    }

    try {
      result = await sessions.getResource(payload.session, imageId);

      if (result) {
        res.type('image/png');
        status = 200;
      }
      else {
        result = 'no data available';
        status = 403;
        onelogs.msg('error', result);
      }
    }
    catch (error) {
      result = 'service unavailable';
      status = 500;
      onelogs.msg('error', error);
    }

    return res.status(status).send(result);
  }),
);

export default challenge;
