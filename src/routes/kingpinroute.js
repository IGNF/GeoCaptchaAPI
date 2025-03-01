import express from 'express';
import util from 'util';
import { validationResult, checkSchema, matchedData } from 'express-validator';

import onelogs from '../utils/onelogs.js';
import oneglobals from '../utils/oneglobals.js';
import mdb from '../backend/mdb-gw.js';
import kingpin from '../captchas/kingpin.js';
import s3Gw from '../backend/s3-gw.js';

import rk from '../jobs/kingpins.js';

/**
 * @swagger
 * components:
 *   schemas:
 *     KingpinCaptcha:
 *       type: object
 *       description: KIngpin capcha structure
 *       required:
 *         - name
 *         - tileCoord
 *         - tileMatrix
 *         - mode
 *         - backendId
 *         - frontendId
 *       properties:
 *         name:
 *           type: string
 *           description: captcha Id
 *         tileCoord:
 *           type: object
 *           required:
 *             - x
 *             - y
 *           properties:
 *             x:
 *               type: number
 *               format: integer
 *               description: tile col in tile matrix set
 *             y:
 *               type: number
 *               format: integer
 *               description: tile row in tile matrix set
 *         tileMatrix:
 *           type: number
 *           description: Tile matrix (1..21)
 *           format: int64
 *           minimum: 0
 *           maximum: 21
 *         mode:
 *           type: string
 *           enum:
 *             - ortho
 *             - scan
 *             - plan-sur-plan
 *           description: layers stack of the sprite
 *         backendId:
 *           type: string
 *           description: image of backend layer
 *         frontendId:
 *           type: string
 *           description: image of frontend layer
 *       example:
 *         tileCoord:
 *           x: 66857
 *           y: 44689
 *         name: 570-02000
 *         tileMatrix: 17
 *         backendId: 570-02000-backend.png
 *         frontendId: 570-02000-frontend.png
 *         mode: scan
 *     TinderKingpin:
 *       type: object
 *       description: Object exported from TinderGeoCaptcha
 *       required:
 *         - id
 *         - zipcode
 *         - x
 *         - y
 *         - z
 *         - mode
 *         - ok
 *       properties:
 *         id:
 *           type: string
 *           description: captcha Id
 *           pattern: '^\d+$'
 *         x:
 *           type: number
 *           description: Tile column
 *           format: int64
 *           minimum: 0
 *         y:
 *           type: number
 *           description: Tile row
 *           format: int64
 *           minimum: 0
 *         z:
 *           type: number
 *           description: Tile matrix (1..21)
 *           format: int64
 *           minimum: 0
 *           maximum: 21
 *         zipcode:
 *           type: string
 *           description: Zip code
 *           pattern: '^\d{5}$'
 *         mode:
 *           type: string
 *           enum: [ortho, scan, plan-sur-plan]
 *           description: layers stack of the sprite
 *         ok:
 *           type: string
 *           enum:
 *             - "0"
 *             - "1"
 *           description: "availability of the captcha (1: ok, 0: ko)"
 *       example:
 *         id: 570
 *         x: 66857
 *         y: 44689
 *         z: 17
 *         zipcode: 02000
 *         mode: ortho
 *         ok: 1
 */

const kingpinRoute = express.Router();

kingpinRoute.use((req, res, next) => {
  onelogs.msg('debug', onelogs.fmtRequest(req));
  next();
});

const kingpinGetSchema = {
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

const kingpinSchemaName = {
  kingpinId: {
    escape: true,
    notEmpty: {
      errorMessage: 'no name parameter',
    },
    matches: {
      options: [/^[\w-]*$/],
    },
  },
};

const kingpinPostSchema = {
  id: {
    escape: true,
    notEmpty: {
      errorMessage: 'no id parameter',
    },
    isInt: {
      options: {
        min: 1,
        max: 99000,
      },
      errorMessage: 'parameter id lower than 1 or greater than 100 000',
    },
    errorMessage: 'error parsing id parameter',
  },
  zipcode: {
    escape: true,
    notEmpty: {
      errorMessage: 'no zipcode parameter',
    },
    matches: {
      options: [/^\d{5}$/],
      errorMessage: 'zipcode is 5 digits code',
    },
    isLength: {
      options: { min: 5, max: 5 },
      errorMessage: 'zipcode is 5 digits code',
    },
    errorMessage: 'error parsing zipcode parameter',
  },
  x: {
    escape: true,
    notEmpty: {
      errorMessage: 'no Tile column parameter',
    },
    isInt: {
      options: {
        min: 0,
      },
      errorMessage: 'Tile colum must be positive',
    },
    errorMessage: 'error parsing x parameter',
  },
  y: {
    escape: true,
    notEmpty: {
      errorMessage: 'no Tile row parameter',
    },
    isInt: {
      options: {
        min: 0,
      },
      errorMessage: 'Tile row must be positive',
    },
    errorMessage: 'error parsing y parameter',
  },
  z: {
    escape: true,
    notEmpty: {
      errorMessage: 'no Tile matrix parameter',
    },
    isInt: {
      options: {
        min: 1,
        max: 21,
      },
      errorMessage: 'Tile matrix must be between 1 and 21',
    },
    errorMessage: 'error parsing z parameter',
  },
  mode: {
    escape: true,
    notEmpty: {
      errorMessage: 'no mode',
    },
    isIn: {
      options: [['ortho', 'scan', 'plan|ortho', 'plan|scan', 'plan-sur-plan']],
      errorMessage:
        'modes available : ortho, scan, plan|ortho , plan|scan, plan-sur-plan',
    },
    errorMessage: 'error parsing mode parameter',
  },
  ok: {
    escape: true,
    notEmpty: {
      errorMessage: 'no ok parameter',
    },
    isIn: {
      options: [['0', '1']],
      errorMessage: 'ok availability : 0 or 1',
    },
    errorMessage: 'error parsing ok parameter',
  },
};

const kingpinPatchSchema = {
  daysLeft: {
    escape: true,
    notEmpty: {
      errorMessage: 'no days left parameter',
    },
    isInt: {
      options: {
        min: 5,
      },
      errorMessage: 'Days left must be positive',
    },
    errorMessage: 'error parsing daysLeft parameter',
  },
  numOfCaptchas: {
    escape: true,
    notEmpty: {
      errorMessage: 'no number of captchas to substitute parameter',
    },
    isInt: {
      options: {
        min: 1,
      },
      errorMessage: 'number of catpchas to substitue must be positive',
    },
    errorMessage: 'error parsing numOfCaptchas parameter',
  },
};

const kingpinResetSchema = {
  'reset-inactive-only': {
    escape: true,
    notEmpty: {
      errorMessage: 'no all parameter',
    },
    isBoolean: true,
    errorMessage: 'error parsing all parameter',
  },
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
 * /admin/kingpin:
 *   get:
 *     tags:
 *       - ADMIN API
 *     summary: get all kingpin captchas pre-calculated
 *     description: "get all pre-calculated challenges from captcha type : Kingpin"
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
 *         description: kingpins listing
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 captcha:
 *                   type: array
 *                   items:
 *                     $ref: "#/components/schemas/KingpinCaptcha"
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
kingpinRoute.get('/', checkSchema(kingpinGetSchema), async (req, res) => {
  onelogs.msg('verbose', 'kingpin.get');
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
  const { firstObject, nbObjects } = matchedData(req, {
    locations: ['query'],
  });
  onelogs.msg(
    'debug',
    `requesting kingpins from # ${firstObject} to ${nbObjects}`,
  );

  try {
    result.kingpin = await mdb.findAll(
      oneglobals('COLLECTION_KINGPINS'),
      firstObject,
      nbObjects,
    );
    status = 200;
    if (result.kingpin === null) {
      result.msg = 'no object';
    }
    else {
      result.nbObjects = result.kingpin.length;
    }
  }
  catch (err) {
    status = 500;
    onelogs.msg('verbose', err);
    result.msg = 'internal server error';
  }

  onelogs.msg('debug', `result kingpin.get: ${util.inspect(result)}`);
  res.status(status).send(result);
  return true;
});

/**
 * @swagger
 * /admin/kingpin:
 *   post:
 *     tags:
 *       - ADMIN API
 *     summary: Add a new kingpin captcha
 *     description: Add a new pre-calculated captcha of type Kingpin from TinderGeocaptcha
 *     security:
 *       - apiKey: []
 *         appId: []
 *     requestBody:
 *       description: exported tinder Geocaptcha
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: "#/components/schemas/TinderKingpin"
 *     responses:
 *       201:
 *         description: Successful added
 *       400:
 *         $ref: "#/components/responses/400"
 *       403:
 *         $ref: "#/components/responses/403"
 *       500:
 *         $ref: "#/components/responses/500"
 */
kingpinRoute.post('/', checkSchema(kingpinPostSchema), async (req, res) => {
  onelogs.msg('verbose', 'kingpin/kingping POST');
  let status = 500;
  const result = {};
  const infos = {};

  onelogs.msg('debug', onelogs.fmtRequest(req));

  const validate = validationResult(req);

  if (!validate.isEmpty()) {
    onelogs.msg('error', validate.array());
    status = 400;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }

  const { id, zipcode, x, y, z, mode, ok } = matchedData(req, {
    locations: ['body'],
  });

  if (ok === '0') {
    status = 200;
    result.msg = 'kingpin is marked as ko';
    res.status(status).send(result);
    return true;
  }
  else if (ok === '1') {
    onelogs.msg('debug', 'validated kingpin');
  }
  else {
    status = 400;
    result.msg = 'error parsing ok property';
    res.status(status).send(result);
    return true;
  }

  infos.name = `${id}-${zipcode}`;
  infos.tileCoord = {
    x,
    y,
  };
  infos.tileMatrix = z;
  infos.mode = mode;

  const tileCoord = [x, y];

  let backendImage = null;
  let frontendImage = null;
  try {
    [backendImage, frontendImage] = await kingpin.mkBaseImage(
      tileCoord,
      infos.tileMatrix,
      infos.mode,
    );
  }
  catch (err) {
    onelogs.msg('error', err);
    status = 500;
    result.msg = 'WMTS request failed';
    res.status(status).json(result);
    return true;
  }

  onelogs.msg('debug', 'mkBaseImage succedeed');

  infos.backendId = `${infos.name}-backend.png`;
  infos.frontendId = `${infos.name}-frontend.png`;

  // store kingpin images
  try {
    await s3Gw.putObject(infos.backendId, backendImage);
    await s3Gw.putObject(infos.frontendId, frontendImage);
  }
  catch (err) {
    onelogs.msg('error', err);
    status = 500;
    result.msg = 'Objects service unavailable';
    res.status(status).json(result);
    return true;
  }

  // store kingpin kingpin
  try {
    const doc = await mdb.putObject(oneglobals('COLLECTION_KINGPINS'), infos);
    if (doc === null) {
      status = 500;
      result.msg = 'db service unavailable';
      res.status(status).json(result);
      return true;
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    status = 500;
    result.msg = 'db service unavailable';
    res.status(status).json(result);
    return true;
  }

  onelogs.msg('debug', `kingpin.post document: ${util.inspect(infos)}`);
  status = 201;
  result.msg = 'kingpin added or updated';
  res.status(status).json(result);
  return true;
});

/**
 * @swagger
 * /admin/kingpin:
 *   patch:
 *     tags:
 *       - UPDATE API
 *     summary: update captcha list
 *     description: Add new, randomly choosen, pre-calculated captchas of type Kingpin
 *     security:
 *       - apiKey: []
 *         appId: []
 *     requestBody:
 *       description: exported tinder Geocaptcha
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               daysLeft: integer
 *               numOfCaptchas: integer
 *     responses:
 *       201:
 *         description: kingpins list successfully patched
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 created:
 *                   type: array
 *                   items:
 *                     type: string
 *                 deleted:
 *                   type: array
 *                   items:
 *                     type: string
 *       400:
 *         $ref: "#/components/responses/400"
 *       403:
 *         $ref: "#/components/responses/403"
 *       500:
 *         $ref: "#/components/responses/500"
 */
kingpinRoute.patch('/', checkSchema(kingpinPatchSchema), async (req, res) => {
  onelogs.msg('verbose', 'kingpin/kingpin PATCH');
  let status = 500;
  const result = {};
  const infos = {};

  onelogs.msg('debug', onelogs.fmtRequest(req));

  const validate = validationResult(req);

  if (!validate.isEmpty()) {
    onelogs.msg('error', validate.array());
    status = 400;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }

  const { daysLeft, numOfCaptchas } = matchedData(req, {
    locations: ['body'],
  });

  infos.name = `${id}-${zipcode}`;
  infos.tileCoord = {
    x,
    y,
  };
  infos.tileMatrix = z;
  infos.mode = mode;

  const tileCoord = [x, y];

  let backendImage = null;
  let frontendImage = null;
  try {
    [backendImage, frontendImage] = await kingpin.mkBaseImage(
      tileCoord,
      infos.tileMatrix,
      infos.mode,
    );
  }
  catch (err) {
    onelogs.msg('error', err);
    status = 500;
    result.msg = 'WMTS request failed';
    res.status(status).json(result);
    return true;
  }

  onelogs.msg('debug', 'mkBaseImage succedeed');

  infos.backendId = `${infos.name}-backend.png`;
  infos.frontendId = `${infos.name}-frontend.png`;

  // store kingpin images
  try {
    await s3Gw.putObject(infos.backendId, backendImage);
    await s3Gw.putObject(infos.frontendId, frontendImage);
  }
  catch (err) {
    onelogs.msg('error', err);
    status = 500;
    result.msg = 'Objects service unavailable';
    res.status(status).json(result);
    return true;
  }

  // store kingpin kingpin
  try {
    const doc = await mdb.putObject(oneglobals('COLLECTION_KINGPINS'), infos);
    if (doc === null) {
      status = 500;
      result.msg = 'db service unavailable';
      res.status(status).json(result);
      return true;
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    status = 500;
    result.msg = 'db service unavailable';
    res.status(status).json(result);
    return true;
  }

  onelogs.msg('debug', `kingpin.post document: ${util.inspect(infos)}`);
  status = 201;
  result.msg = 'kingpin added or updated';
  res.status(status).json(result);
  return true;
});

/**
 * @swagger
 * /admin/kingpin/reset:
 *   post:
 *     tags:
 *       - RESET API
 *     summary: Reset captcha resources
 *     description: Reset captcha resources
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
 *                 example: 2017-07-21T14:32:00Z
 *               end:
 *                 type: string
 *                 format: date-time
 *                 example: 2017-07-24T17:32:28Z
 *               reset-inactive-only:
 *                 type: boolean
 *                 example: true
 *               full-no-remorse-no-regret:
 *                 type: boolean
 *                 example: false
 *     responses:
 *       200:
 *         description: kingpins reseted
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 deletedKingpins:
 *                   type: integer
 *                   description: number of kingpins deleted
 *                   example: 12
 *                 deletedTiles:
 *                   type: integer
 *                   description: number of tiles deleted
 *                   example: 24
 *                 msg:
 *                   type: string
 *                   example: "Kingpins reseted"
 *       400:
 *         $ref: "#/components/responses/400"
 *       403:
 *         $ref: "#/components/responses/403"
 *       500:
 *         $ref: "#/components/responses/500"
 */
kingpinRoute.post(
  '/reset',
  checkSchema(kingpinResetSchema),
  async (req, res) => {
    onelogs.msg('verbose', 'kingpin/reset POST');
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

    // timestamps used for reseting if full-no-remorse-no-regret is false
    const { begin, end } = matchedData(req, {
      locations: ['body'],
    });

    // full used for reseting all kingpins
    let full = matchedData(req, {
      locations: ['body'],
    })['full-no-remorse-no-regret'];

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

    // inactive constraint : limits reseting to inactive kingpins
    let inactive = matchedData(req, {
      locations: ['body'],
    })['reset-inactive-only'];

    if (inactive === 'true') {
      inactive = true;
    }
    else if (inactive === 'false') {
      inactive = false;
    }
    else {
      onelogs.msg('error', `inactive state is not available : ${inactive}`);
      status = 400;
      result.msg = 'inactive state is not available';
      res.status(status).send(result);
      return true;
    }

    onelogs.msg(
      'debug',
      `Resting : all: ${full} / inactive: ${inactive} / from : ${begin} to :  ${end}`,
    );

    try {
      const kr = await rk.reset_kingpins(full, begin, end, inactive);
      if (kr !== null) {
        status = 200;
        result.msg = 'kingpins reseted';
        result.deletedKingpins = kr.deletedKingpins;
        result.deletedTiles = kr.deletedTiles;
      }
    }
    catch (err) {
      onelogs.msg('error', err);
    }

    res.status(status).json(result);
    return true;
  },
);

/**
 * @swagger
 * /admin/kingpin/{kingpinId}:
 *   get:
 *     tags:
 *       - ADMIN API
 *     summary: get a pre-calculated kingpin captcha
 *     description: get a pre-calculated kingpin captcha
 *     security:
 *       - apiKey: []
 *         appId: []
 *     parameters:
 *       - name: kingpinId
 *         in: path
 *         required: true
 *         description: The captcha name
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         $ref: "#/components/schemas/KingpinCaptcha"
 *       400:
 *         $ref: "#/components/responses/400"
 *       403:
 *         $ref: "#/components/responses/403"
 *       500:
 *         $ref: "#/components/responses/500"
 */
kingpinRoute.get(
  '/:kingpinId',
  checkSchema(kingpinSchemaName),
  async (req, res) => {
    onelogs.msg('verbose', 'kingpin.get name');
    let status;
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

    const { kingpinId } = matchedData(req, { locations: ['params'] });

    onelogs.msg('debug', `id : ${kingpinId}`);

    try {
      const doc = await mdb.findObjectByName(
        oneglobals('COLLECTION_KINGPINS'),
        kingpinId,
      );
      onelogs.msg('debug', `findObjectByName result: ${util.inspect(doc)}`);
      if (doc !== null) {
        result.kingpin = doc;
        status = 200;
      }
      else {
        result.msg = 'no object';
        status = 400;
      }
    }
    catch (error) {
      result.msg = error;
      status = 500;
    }

    onelogs.msg('debug', `result kingpin.get id : ${util.inspect(result)}`);
    res.status(status).send(result);
    return true;
  },
);

/**
 * @swagger
 * /admin/kingpin/{kingpinId}:
 *   delete:
 *     tags:
 *       - ADMIN API
 *     summary: Delete a pre-calculated captcha
 *     description: Delete a pre-calculated captcha
 *     security:
 *       - apiKey: []
 *         appId: []
 *     parameters:
 *       - name: kingpinId
 *         in: path
 *         required: true
 *         description: The Id of the captcha to delete
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: captcha deleted
 *       400:
 *         $ref: "#/components/responses/400"
 *       403:
 *         $ref: "#/components/responses/403"
 *       500:
 *         $ref: "#/components/responses/500"
 */
kingpinRoute.delete(
  '/:kingpinId',
  checkSchema(kingpinSchemaName),
  async (req, res) => {
    onelogs.msg('verbose', 'kingpin.delete name');
    let status;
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

    const { kingpinId } = matchedData(req, { locations: ['params'] });

    onelogs.msg('debug', `id : ${kingpinId}`);
    result.kingpinId = kingpinId;

    try {
      const delStatus = await mdb.deleteObjectByName(
        oneglobals('COLLECTION_KINGPINS'),
        kingpinId,
      );
      if (delStatus) {
        status = 204;
        result.msg = 'kingpin deleted';
      }
      else {
        status = 400;
        result.msg = 'kingpin deletion failed';
      }
    }
    catch (e) {
      status = 500;
      onelogs.msg('error', e);
      result.msg = 'Internal server error';
    }

    return res.status(status).send(result);
  },
);

/**
 * @swagger
 * /admin/kingpin/{kingpinId}/deactivate:
 *   post:
 *     tags:
 *       - ADMIN API
 *     summary: deactivate a kingpin captcha
 *     description: deactivate a kingpin captcha
 *     security:
 *       - apiKey: []
 *         appId: []
 *     parameters:
 *       - name: kingpinId
 *         in: path
 *         required: true
 *         description: The captcha name
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: captcha deactivated
 *       400:
 *         $ref: "#/components/responses/400"
 *       403:
 *         $ref: "#/components/responses/403"
 *       500:
 *         $ref: "#/components/responses/500"
 */
kingpinRoute.post(
  '/:kingpinId/deactivate',
  checkSchema(kingpinSchemaName),
  async (req, res) => {
    onelogs.msg('verbose', 'kingpin.deactivate name');
    let status;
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

    const { kingpinId } = matchedData(req, { locations: ['params'] });

    onelogs.msg('debug', `id for deactivation: ${kingpinId}`);
    result.kingpinId = kingpinId;

    try {
      const b = await mdb.deactivate(
        oneglobals('COLLECTION_KINGPINS'),
        kingpinId,
      );

      if (b === null) {
        status = 500;
        result.msg = 'server error';
      }
      else if (b === false) {
        status = 400;
        result.msg = 'no doc available';
      }
      else {
        status = 200;
        result.msg = 'kingpin deactivated';
      }
    }
    catch (err) {
      onelogs.msg('error', err);
      status = 500;
      result.msg = 'db service unavailable';
      res.status(status).json(result);
      return true;
    }

    return res.status(status).json(result);
  },
);

kingpinRoute.delete('/', checkSchema(kingpinSchemaName), async (req, res) => {
  onelogs.msg('verbose', 'kingpin.delete all');
  onelogs.msg('verbose', 'deactivated');
  let status = 200;
  let result = {};

  onelogs.msg('debug', onelogs.fmtRequest(req));

  const validate = validationResult(req);
  if (!validate.isEmpty()) {
    onelogs.msg('error', validate.array());
    status = 400;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }

  const { kingpinId } = matchedData(req, { locations: ['params'] });

  try {
    const delStatus = await mdb.deleteObjectByName(
      oneglobals('COLLECTION_KINGPINS'),
      kingpinId,
    );
    if (delStatus >= 0) {
      status = 200;
      result = { deleted: delStatus };
    }
    else {
      status = 404;
      result = 'deleting kingpin objects failed';
    }
  }
  catch (e) {
    status = 500;
    result = e;
  }

  res.status(status).send(result);
  return true;
});

export default kingpinRoute;
