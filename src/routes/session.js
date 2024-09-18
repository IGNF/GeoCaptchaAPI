import express from 'express';
import util from 'util';
import { validationResult, checkSchema, matchedData } from 'express-validator';

import onelogs from '../utils/onelogs.js';
//import asyncMiddleware from '../utils/async-wrapper.js';
import tokens from '../utils/tokens.js';
import sessionsControler from '../captchas/sessions.js';

const session = express.Router();

session.use((req, res, next) => {
  onelogs.msg('debug', onelogs.fmtRequest(req));

  next();
});

const sessionGetSchema = {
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
};

session.get(
  '/',
  checkSchema(sessionGetSchema),
  //asyncMiddleware(async (req, res) => {
  async (req, res) => {
    onelogs.msg('verbose', 'sessions.get');
    let status;
    const result = {};

    const validate = validationResult(req);

    if (!validate.isEmpty()) {
      onelogs.msg('error', validate.array());
      status = 400;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }

    const { challengeId } = matchedData(req, { locations: ['query'] });

    const payload = await tokens.readToken(challengeId);
    if (!payload) {
      status = 400;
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
        status = 400;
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

export default session;
