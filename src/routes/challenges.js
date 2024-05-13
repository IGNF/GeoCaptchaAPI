/**
 * @openapi
 * components:
 *   schemas:
 *     ListOfChallenges:
 *       type: string
 *       enum: [kingpin, puzzle]
 *     PieceOfPuzzle:
 *       type: object
 *       properties:
 *         position:
 *           type: string
 *           enum: [01, 02, 03, 04]
 *         rotation:
 *           type: string
 *           enum: [00, 01, 02, 03]
 *     Challenge:
 *       type: object
 *       required:
 *         - type
 *       properties:
 *         type:
 *           $ref: '#/components/schemas/ListOfChallenges'
 *     PuzzleChallenge:
 *       type: object
 *       properties:
 *         puzzle:
 *           type: object
 *           properties:
 *             p1:
 *               $ref: '#/components/schemas/PieceOfPuzzle'
 *             p2:
 *               $ref: '#/components/schemas/PieceOfPuzzle'
 *             p3:
 *               $ref: '#/components/schemas/PieceOfPuzzle'
 *             p4:
 *               $ref: '#/components/schemas/PieceOfPuzzle'
 *         context:
 *           type: string
 *           enum: [b1, b2, b3]
 *     KingpinChallenge:
 *       type: object
 *       properties:
 *         angle:
 *           type: number
 *           min: 0
 *           max: 360
 *           exclusiveMaximum: true
 */
import express from 'express';
import process from 'process';
import dotenv from 'dotenv';
import { validationResult, checkSchema, matchedData } from 'express-validator';
import util from 'util';
import onelogs from '../utils/onelogs.js';
import asyncMiddleware from '../utils/async-wrapper.js';
import tokens from '../utils/tokens.js';
import sessions from '../captchas/sessions.js';

dotenv.config();

const challenges = express.Router();

challenges.use((req, res, next) => {
  onelogs.msg('debug', onelogs.fmtRequest(req));

  next();
});

const getChallengesSchema = {
  type: {
    escape: true,
    notEmpty: {
      errorMessage: 'no challenge type',
    },
    isIn: { options: [['kingpin', 'puzzle']] },
    errorMessage: 'error parsing type parameter',
  },
};

const putChallengesSchema = {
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
  angle: {
    escape: true,
    optional: true,
    isInt: {
      options: {
        min: 0,
        max: 360,
      },
    },
  },
};

const getImageChallengeSchema = {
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
  id: {
    escape: true,
    notEmpty: {
      errorMessage: 'no challenge image',
    },
    isString: true,
    //matches: { options: /[\d\w-\.]+/ },
    errorMessage: 'error parsing image parameter',
  },
};

/**
 * @openapi
 * /challenges:
 *   get :
 *     summary: Compute a challenge
 *     description: Compute a challenge from [ Kingpin, Puzzle ]
 *     tags:
 *       - 'PUBLIC API'
 *     parameters:
 *       - in: query
 *         name: type
 *         description: ask a challenge
 *         schema:
 *           $ref: '#/components/schemas/ListOfChallenges'
 *         required: true
 *     responses:
 *       200:
 *         description: challenge Token
 *         content:
 *           application/json:
 *             schema:
 *               properties:
 *                 token:
 *                   type: string
 *                   description: encrypted challenge token (A256CBC-HS512 algorithm)
 *       404:
 *         description: not found
 *         content:
 *           text/html:
 *             schema:
 *               $ref: '#/components/schemas/error404'
 *       500:
 *         description: server error
 */
challenges.get(
  '/',
  checkSchema(getChallengesSchema),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'challenges.get');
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
      onelogs.msg('error', 'Puzzle capcha not available');
      status = 500;
      result.msg = 'Puzzle capcha not available';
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
        //captcha: currSession.captcha,
        session: currSession._id,
      };

      try {
        const token = await tokens.generateToken(
          payload,
          process.env.TOKEN_LIFETIME,
        );
        if (!token) {
          status = 500;
          result = 'no tokenization available';
          onelogs.msg('error', 'tokens.generateToken error');
        }

        status = 200;
        result.token = token;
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

/**
 * @openapi
 * /challenges:
 *   put :
 *     summary: Test challenge
 *     description: Try to resolve a challenge.
 *     tags:
 *       - 'PUBLIC API'
 *     parameters:
 *       - in: query
 *         name: token
 *         description: challenge Token
 *         schema:
 *           type: string
 *           required: true
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             anyOf:
 *               - $ref: '#/components/schemas/PuzzleChallenge'
 *               - $ref: '#/components/schemas/KingpinChallenge'
 *     responses:
 *       200:
 *         description: challenge resolved
 *       401:
 *         description: error parsing token
 *       404:
 *         description: error parsing request body
 *       500:
 *         description: server error
 */
challenges.put(
  '/',
  checkSchema(putChallengesSchema),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'challenges.put');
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

    const { token } = matchedData(req, { locations: ['query'] });
    const infos = matchedData(req, { locations: ['body'] });
    onelogs.msg('debug', `body : ${util.inspect(infos)}`);

    const payload = await tokens.readToken(token);
    if (!payload) {
      status = 401;
      result = 'token error';
      onelogs.msg('error', result);
      return res.status(status).send(result);
    }

    onelogs.inspect('debug', `payload: ${util.inspect(payload)}`);
    //let test = false;
    //if (['puzzle', 'kingpin'].includes(payload.captcha.type)) {
    const test = await sessions.update(payload.session, req.ip, infos);
    onelogs.msg('debug', `puzzle challenge test : ${test}`);
    //}
    //else {
    //  onelogs.msg('error', 'no captcha defined in payload');
    //}

    if (!test) {
      status = 401;
      result = 'not human';
    }
    else {
      status = 200;
      result = 'is human';
    }

    return res.status(status).json(result);
  }),
);

/**
 * @openapi
 * /challenges/images/{id}:
 *   get :
 *     summary: Retrieve a tile for a challenge
 *     description: Retrieve a tile for a challenge
 *     tags:
 *       - 'PUBLIC API'
 *     parameters:
 *       - in: path
 *         name: id
 *         description: tile image id
 *         schema:
 *           type: string
 *           required: true
 *       - in: query
 *         name: token
 *         description: challenge Token
 *         schema:
 *           type: string
 *           required: true
 *     responses:
 *       200:
 *         description: tile image in PNG format
 *         content:
 *           image/png:
 *             schema:
 *               type: string
 *               format: binary
 *       401:
 *         description: error parsing token
 *       500:
 *         description: server error
 */
challenges.get(
  '/images/:id',
  checkSchema(getImageChallengeSchema),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'challenges.get image');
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

    const { token } = matchedData(req, { locations: ['query'] });
    const { id } = matchedData(req, { locations: ['params'] });

    const payload = await tokens.readToken(token);
    if (!payload) {
      status = 401;
      result = 'token error';
      onelogs.msg('error', result);
      return res.status(status).send(result);
    }

    try {
      result = await sessions.getResource(payload.session, id);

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

export default challenges;
