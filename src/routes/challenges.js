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
import { validationResult, checkSchema } from 'express-validator';
import onelogs from '../utils/onelogs.js';
import asyncMiddleware from '../utils/async-wrapper.js';
import tokens from '../utils/tokens.js';
import puzzleCaptcha from '../captchas/puzzle.js';
import kingpinCaptcha from '../captchas/kingpin.js';

dotenv.config();

const challenges = express.Router();

challenges.use((req, res, next) => {
  onelogs.msg('debug', onelogs.fmtRequest(req));

  next();
});

const challengesSchema = {
  type: {
    escape: true,
    notEmpty: {
      errorMessage: 'no challenge type',
    },
    isIn: { options: [['kingpin', 'puzzle']] },
    errorMessage: 'error parsing type parameter',
  },
};

/**
 * @openapi
 * /challenges:
 *   get :
 *     summary: Compute a challenge
 *     description: Compute a challenge from [ Kingpin, Puzzle ]
 *     tags: [Challenge]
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
 *       500:
 *         description: server error
 */
challenges.get(
  '/',
  checkSchema(challengesSchema),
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
    else {
      onelogs.msg('error', 'ou suis je ?');
    }

    const { type } = req.query;
    onelogs.msg('debug', `requesting challenge type ${type}`);

    let chall = null;

    try {
      if (type === 'puzzle') {
        chall = await puzzleCaptcha.mkChallenge();
      }
      else if (type === 'kingpin') {
        chall = await kingpinCaptcha.mkChallenge();
      }
    }
    catch (err) {
      onelogs.msg('error', err);
      status = 500;
      result = 'no challenge available';
    }

    if (!chall) {
      status = 500;
      result = 'no challenge available';
      onelogs.msg('error', 'mkChallenge error');
    }
    else {
      const payload = {
        time: Date(),
        type: 'challenge',
        captcha: type,
        challenge: chall,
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
 *     tags: [Challenge]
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
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'challenges.put');
    let status = 500;
    let result = null;

    onelogs.msg('debug', onelogs.fmtRequest(req));

    if (req.query.token === 'undefined') {
      status = 401;
      result = 'no token specified';
      onelogs.msg('error', result);
      return res.status(status).send(result);
    }

    const { token } = req.query;

    const payload = await tokens.readToken(token);
    if (!payload) {
      status = 401;
      result = 'token error';
      onelogs.msg('error', result);
      return res.status(status).send(result);
    }

    onelogs.inspect('debug', payload);
    let test = false;
    if (payload.captcha === 'puzzle') {
      test = await puzzleCaptcha.testChallenge(payload, req.body);
      onelogs.msg('debug', `puzzle challenge test : ${test}`);
    }
    else if (payload.captcha === 'kingpin') {
      test = await kingpinCaptcha.testChallenge(payload, req.body);
      onelogs.msg('debug', `kingpin challenge test : ${test}`);
    }
    else {
      onelogs.msg('error', 'no captcha defined in payload');
    }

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
 *     tags: [Challenge]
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
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'challenges.get image');
    let status;
    let result = null;

    onelogs.msg('debug', onelogs.fmtRequest(req));

    if (req.query.token === 'undefined') {
      status = 401;
      result = 'no token specified';
      onelogs.msg('error', result);
      return res.status(status).send(result);
    }

    const { token } = req.query;

    const payload = await tokens.readToken(token);
    if (!payload) {
      status = 401;
      result = 'token error';
      onelogs.msg('error', result);
      return res.status(status).send(result);
    }

    const { id } = req.params;
    onelogs.msg('debug', `captcha: ${payload.captcha}`);
    onelogs.msg('debug', `image id : ${id}`);

    try {
      if (payload.captcha === 'puzzle') {
        result = await puzzleCaptcha.getResource(payload, id);
      }
      else if (payload.captcha === 'kingpin') {
        result = await kingpinCaptcha.getResource(payload, id);
      }

      if (result) {
        res.type('image/png');
        status = 200;
      }
      else {
        result = 'no buffer available from S3 service';
        status = 500;
        onelogs.msg('error', result);
      }
    }
    catch (error) {
      result = error;
      status = 500;
      onelogs.msg('error', error);
    }

    return res.status(status).send(result);
  }),
);

export default challenges;
