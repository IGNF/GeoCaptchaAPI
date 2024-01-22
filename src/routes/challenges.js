/**
 * @openapi
 * components:
 *   schemas:
 *     PieceOfPuzzle:
 *       type: object
 *       properties:
 *         position:
 *           type: string
 *           enum: [01, 02, 03, 04]
 *         rotation:
 *           type: string
 *           enum: [00, 01, 02, 03]
 *     Puzzle:
 *       type: object
 *       required:
 *         - p1
 *         - p2
 *         - p3
 *         - p4
 *       properties:
 *         p1:
 *           $ref: '#/components/schemas/PieceOfPuzzle'
 *         p2:
 *           $ref: '#/components/schemas/PieceOfPuzzle'
 *         p3:
 *           $ref: '#/components/schemas/PieceOfPuzzle'
 *         p4:
 *           $ref: '#/components/schemas/PieceOfPuzzle'
 *     Challenge:
 *       type: object
 *       required:
 *         - puzzle
 *         - context
 *       properties:
 *         puzzle:
 *           $ref: '#/components/schemas/Puzzle'
 *         context:
 *           type: string
 *           enum: [b1, b2, b3]
 */
import express from 'express';
import process from 'process';
import { Buffer } from 'buffer';
import dotenv from 'dotenv';
import onelogs from '../utils/onelogs.js';
import asyncMiddleware from '../utils/async-wrapper.js';
import tokens from '../utils/tokens.js';
import mdb from '../backend/mdb-gw.js';
import diverse from '../utils/diverse.js';
import s3GW from '../backend/s3-gw.js';

dotenv.config();

const challenges = express.Router();

challenges.use((req, res, next) => {
  onelogs.msg('debug', onelogs.fmtRequest(req));

  next();
});

async function mkChallenge() {
  onelogs.msg('verbose', 'mkChallenge');
  let chall = null;

  try {
    const objs = await mdb.getRandomObjects('locations');
    if (objs === null) {
      return null;
    }

    const location = objs[0];

    // random sur les contextes
    // context random order
    const tc = diverse.shuffle([0, 1, 2]);
    let ctx = 'b1';
    if (tc[1] === 0) {
      ctx = 'b2';
    }
    else if (tc[2] === 0) {
      ctx = 'b3';
    }

    const context = {
      b1: { url: objs[tc[0]].context },
      b2: { url: objs[tc[1]].context },
      b3: { url: objs[tc[2]].context },
      ctx,
    };

    // rotations aléatoires des pièces du puzzle
    // tiles random order
    const to = diverse.shuffle([1, 2, 3, 4]);
    // tiles rotation
    const tr = [4, 4, 4, 4].map((x) => Math.floor(Math.random() * x));

    const puzzle = {
      p1: {
        tile: to[0],
        rotation: tr[0],
        url: diverse.tilePath(location, to[0], tr[0]),
      },
      p2: {
        tile: to[1],
        rotation: tr[1],
        url: diverse.tilePath(location, to[1], tr[1]),
      },
      p3: {
        tile: to[2],
        rotation: tr[2],
        url: diverse.tilePath(location, to[2], tr[2]),
      },
      p4: {
        tile: to[3],
        rotation: tr[3],
        url: diverse.tilePath(location, to[3], tr[3]),
      },
    };

    chall = {
      puzzle,
      context,
    };
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }

  onelogs.msg('debug', chall);
  return chall;
}

/**
 * @openapi
 * /challenges:
 *   get :
 *     summary: Compute a challenge
 *     description: Compute a challenge
 *     tags: [Challenge]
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
challenges.get('/', asyncMiddleware(async (req, res) => {
  onelogs.msg('verbose', 'challenges.get');
  let result = {};
  let status = 500;

  try {
    const chall = await mkChallenge();
    if (result === null) {
      status = 500;
      result = 'no challenge available';
      onelogs.msg('error', 'mkChallenge error');
      res.status(status).send(result);
      return false;
    }

    const payload = {
      time: Date(),
      type: 'challenge',
      challenge: chall,
    };

    const token = await tokens.generateToken(payload, process.env.TOKEN_LIFETIME);
    if (!token) {
      status = 500;
      result = 'no tokenization available';
      onelogs.msg('error', 'tokens.generateToken error');
      res.status(status).send(result);
      return false;
    }

    status = 200;
    // result.token = `Bearer ${token}`;
    result.token = token;
  }
  catch (err) {
    onelogs.msg('error', err);
    status = 500;
    result = 'no challenge available';
  }

  res.status(status).send(result);
  return true;
}));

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
 *             $ref: '#/components/schemas/Challenge'
 *     responses:
 *       200:
 *         description: tile image in PNG format
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *               enum: ['is human']
 *       401:
 *         description: error parsing token
 *       404:
 *         description: error parsing request body
 *       500:
 *         description: server error
 */
challenges.put('/', asyncMiddleware(async (req, res) => {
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
  onelogs.msg('debug', 'init parsing body');

  if (!req.body.puzzle || !req.body.ctx) {
    status = 404;
    result = 'unavailable argument(s) in params';
    onelogs.msg('debug', result);
    return res.status(status).send(result);
  }

  const { puzzle, ctx } = req.body;

  onelogs.msg('debug', `ctx clicked = ${ctx}`);
  onelogs.inspect('debug', puzzle);

  if (puzzle.p1.position !== payload.challenge.puzzle.p1.tile
    || puzzle.p2.position !== payload.challenge.puzzle.p2.tile
    || puzzle.p3.position !== payload.challenge.puzzle.p3.tile
    || puzzle.p4.position !== payload.challenge.puzzle.p4.tile) {
    onelogs.msg('error', 'puzzle placement error');
    status = 401;
    result = 'not human';
    return res.status(status).json(result);
  }

  if ((puzzle.p1.rotation + payload.challenge.puzzle.p1.rotation) % 4 !== 0
    || (puzzle.p2.rotation + payload.challenge.puzzle.p2.rotation) % 4 !== 0
    || (puzzle.p3.rotation + payload.challenge.puzzle.p3.rotation) % 4 !== 0
    || (puzzle.p4.rotation + payload.challenge.puzzle.p4.rotation) % 4 !== 0) {
    onelogs.msg('error', 'puzzle rotation error');
    status = 401;
    result = 'not human';
    return res.status(status).json(result);
  }

  if (ctx !== payload.challenge.context.ctx) {
    onelogs.msg('error', 'bad localization');
    status = 401;
    result = 'not human';
    return res.status(status).json(result);
  }

  status = 200;
  result = 'is human';
  return res.status(status).json(result);
}));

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
 *           enum: [p1, p2, p3, p4, b1, b2, b3]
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
challenges.get('/images/:id', asyncMiddleware(async (req, res) => {
  onelogs.msg('verbose', 'challenges.get image');
  let status;
  let result = [];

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
  onelogs.msg('debug', `image id : ${id}`);

  let tile = null;

  switch (id) {
    case 'p1':
      tile = payload.challenge.puzzle.p1.url;
      break;
    case 'p2':
      tile = payload.challenge.puzzle.p2.url;
      break;
    case 'p3':
      tile = payload.challenge.puzzle.p3.url;
      break;
    case 'p4':
      tile = payload.challenge.puzzle.p4.url;
      break;
    case 'b1':
      tile = payload.challenge.context.b1.url;
      break;
    case 'b2':
      tile = payload.challenge.context.b2.url;
      break;
    case 'b3':
      tile = payload.challenge.context.b3.url;
      break;
    default:
      onelogs.msg('error', `bad index : ${id}`);
  }

  onelogs.msg('debug', `url tile: ${tile}`);

  if (tile) {
    try {
      const bufferArray = await s3GW.getObject(tile);
      if (bufferArray !== null) {
        result = Buffer.concat(bufferArray);
        res.type('image/png');
        res.attachment(`${id}.png`);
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
  }
  else {
    result = 'bad image id';
    status = 401;
    onelogs.msg('error', result);
  }

  return res.status(status).send(result);
}));

export default challenges;
