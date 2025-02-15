import express from 'express';
import { validationResult, checkSchema, matchedData } from 'express-validator';
import util from 'util';
import onelogs from '../utils/onelogs.js';
import asyncMiddleware from '../utils/async-wrapper.js';
import tokens from '../utils/tokens.js';
import sessions from '../captchas/sessions.js';
import oneglobals from '../utils/oneglobals.js';
import diverse from '../utils/diverse.js';
import { Buffer } from 'buffer';
import mdb from '../backend/mdb-gw.js';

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
    //isLength: { options: { min: 266, max: 266 } },
    isLength: { options: { max: 266 } },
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
    //isLength: { options: { min: 266, max: 266 } },
    isLength: { options: { max: 266 } },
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
    //isLength: { options: { min: 266, max: 266 } },
    isLength: { options: { max: 266 } },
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
      status = 400;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }

    const { type } = matchedData(req, { locations: ['query'] });
    let { referer } = matchedData(req, { locations: ['headers'] });
    referer = diverse.cleanReferer(referer);

    onelogs.msg('debug', `requesting challenge type ${type} from ${referer}`);

    let currSession = null;

    try {
      currSession = await sessions.create(type, req.ip, referer);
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
          oneglobals('TOKEN_LIFETIME'),
        );
        if (!challengeId) {
          status = 500;
          result = 'no tokenization available';
          onelogs.msg('error', 'tokens.generateToken error');
        }

        const doc = await sessions.add_challenge(currSession._id, challengeId);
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
    referer = diverse.cleanReferer(referer);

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
  }),
);

challenge.get(
  '/:challengeId/validation',
  checkSchema(challengeValidationSchema),
  asyncMiddleware(async (req, res) => {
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
        return diverse.cleanReferer(user.referer);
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
  }),
);

challenge.get(
  '/:challengeId',
  checkSchema(challengeResourceSchema),
  asyncMiddleware(async (req, res) => {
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
    referer = diverse.cleanReferer(referer);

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
  }),
);

export default challenge;
