import sharp from 'sharp';
import util from 'util';
import express from 'express';
import { validationResult, checkSchema, matchedData } from 'express-validator';

import oneglobals from '../../utils/oneglobals.js';
import wmts from '../../geopf/wmts.js';
import onelogs from '../../utils/onelogs.js';
import mdb from '../../backend/mdb-gw.js';
import s3GW from '../../backend/s3-gw.js';

import { Challenge } from '../Challenge.js';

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
      errorMessage: 'modes available : ortho, scan, plan|ortho , plan|scan, plan-sur-plan',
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

// const kingpinPatchSchema = {
//   numOfCaptchas: {
//     escape: true,
//     notEmpty: {
//       errorMessage:
//         'no number of captchas to substitute (numOfCaptchas) as parameter',
//     },
//     isInt: {
//       options: {
//         min: 1,
//       },
//       errorMessage: 'number of catpchas to substitue must be positive',
//     },
//     errorMessage: 'error parsing numOfCaptchas parameter',
//   },
// };

// const kingpinResetSchema = {
//   'reset-inactive-only': {
//     escape: true,
//     notEmpty: {
//       errorMessage: 'no all parameter',
//     },
//     isBoolean: true,
//     errorMessage: 'error parsing all parameter',
//   },
//   'full-no-remorse-no-regret': {
//     escape: true,
//     notEmpty: {
//       errorMessage: 'no all parameter',
//     },
//     isBoolean: true,
//     errorMessage: 'error parsing all parameter',
//   },
//   begin: {
//     optional: true,
//     escape: true,
//     isISO8601: { strict: true, strictSeparator: true },
//     errorMessage: 'error parsing begin Date - Time parameter',
//   },
//   end: {
//     optional: true,
//     escape: true,
//     isISO8601: { strict: true, strictSeparator: true },
//     errorMessage: 'error parsing begin Date - Time parameter',
//   },
// };

export class Kingpin extends Challenge {
  getMongoModel() {
    return {
      name: String,
      tileCoord: {
        x: Number,
        y: Number,
      },
      tileMatrix: Number,
      mode: {
        type: { $type: String, enum: ['scan', 'ortho'] },
      },
      backendId: { $type: String },
      frontendId: { $type: String },
      inactive: { $type: Boolean, default: false },
    };
  }

  getMongoOption() {
    return { typeKey: '$type', timestamps: true };
  }

  async makeChallenge() {
    onelogs.msg('verbose', 'kingpin / mkChallenge');
    let challenge = null;

    try {
      const objs = await mdb.getRandomObjects('kingpin', 1);
      if (!Array.isArray(objs) || objs.length !== 1) {
        onelogs.msg('error', 'No kingpin available');
        return null;
      }

      // choix de l'image
      const { name, backendId, frontendId } = objs[0];
      // choix de la rotation
      const angle = 20 + Math.round(Math.random() * 320);

      challenge = {
        name,
        backendId,
        frontendId,
        angle,
      };
    }
    catch (err) {
      onelogs.msg('error', err);
      return null;
    }

    onelogs.msg('debug', challenge);
    return challenge;
  }

  async testChallenge(challenge, infos) {
    onelogs.msg('verbose', 'kingpin / testChallenge');
    let { angle } = infos;

    onelogs.msg('debug', `angle = ${angle}`);

    angle %= 360;
    const ecart = Math.abs(angle - challenge.angle);
    if (ecart > 2) {
      onelogs.msg('error', 'kingpin placement error');
      onelogs.msg('info', `stat: kingpin,${challenge.name},echec,${ecart}`);
      return false;
    }
    else {
      onelogs.msg('info', `stat: kingpin,${challenge.name},reussite,${ecart}`);
    }

    return true;
  }

  async getRessource(challenge) {
    onelogs.msg('verbose', 'kingpin / getResource');

    const { frontendId, backendId, angle } = challenge;

    // clockwise angle
    const deg = (360 - parseInt(angle)) % 360;

    onelogs.msg('debug', `type: kingpin, images: [${frontendId}, ${backendId}], angle (clockwise): ${deg}`);

    let backendBuffer = null;
    let frontendBuffer = null;

    try {
      const backendPromise = s3GW.getObject(backendId);
      const frontendPromise = s3GW.getObject(frontendId);

      const asyncs = await Promise.allSettled([backendPromise, frontendPromise]);
      onelogs.msg('debug', 'Promise.allSettled passed');

      {
        const backendResult = asyncs[0];
        if (backendResult.status === 'fulfilled') {
          backendBuffer = backendResult.value;
        }
        else {
          onelogs.msg('error', `no backend : ${backendResult.reason}`);
          return null;
        }
      }
      {
        const frontendResult = asyncs[1];
        if (frontendResult.status === 'fulfilled') {
          frontendBuffer = frontendResult.value;
        }
        else {
          onelogs.msg('error', `no frontend : ${frontendResult.reason}`);
          return null;
        }
      }
    }
    catch (err) {
      onelogs.msg('error', `retrieving images error: ${err}`);
      return null;
    }

    onelogs.msg('debug', 'images extracted from S3');

    try {
      // create full image (frontend on top of backend)
      // first, create rotated image of frontend
      let rotatedBuffer = await sharp(frontendBuffer)
        .rotate(deg, {
          background: {
            r: 255,
            g: 255,
            b: 255,
            alpha: 0,
          },
        })
        .toBuffer();

      // rotating an image will change the size, so get the new size
      rotatedBuffer = sharp(rotatedBuffer);
      const mr = await rotatedBuffer.metadata();
      const wr = mr.width;
      const hr = mr.height;

      onelogs.msg('debug', `Rotating is ok, image size is ${wr}/${hr}`);

      // then extract and resize to the final square size (based on height)
      let frontSize = oneglobals.get('KINGPIN_HEIGHT');

      const frontBuffer = await rotatedBuffer
        .extract({
          left: Math.round(Math.abs(hr - frontSize * 2) / 2),
          top: Math.round(Math.abs(hr - frontSize * 2) / 2),
          width: frontSize * 2,
          height: frontSize * 2,
        })
        .resize({
          width: frontSize,
          height: frontSize,
        })
        .sharpen()
        .toBuffer();

      onelogs.msg('debug', 'Foreground buffer is ready');

      // composing sprite
      // and returns png
      const buffer = await sharp(backendBuffer)
        .composite([
          {
            input: frontBuffer,
            blend: 'atop',
            left: (oneglobals.get('KINGPIN_WIDTH') - frontSize) / 2,
            top: 0,
          },
        ])
        .png({ palette: true, quality: 60 })
        .toBuffer();

      onelogs.msg('debug', 'Background and Foreground are merged');

      return buffer;
    }
    catch (error) {
      onelogs.msg('error', `buffer parsing error: ${error}`);
      return null;
    }
  }

  getChallengeType() {
    return 'kingpin';
  }
  getRessourceType() {
    return 'image/png';
  }

  getRouter() {
    const kingpinRoute = express.Router();

    kingpinRoute.use((req, res, next) => {
      onelogs.msg('debug', onelogs.fmtRequest(req));
      next();
    });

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
      onelogs.msg('debug', `requesting kingpins from # ${firstObject} to ${nbObjects}`);

      try {
        result.kingpin = await mdb.findAll(oneglobals.get('COLLECTION_KINGPINS'), firstObject, nbObjects);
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

      const captcha = await addCaptcha(infos);
      onelogs.msg('debug', `captcha returned : ${captcha}`);

      if (captcha) {
        onelogs.msg('debug', `kingpin.post document: ${util.inspect(infos)}`);
        status = 201;
        result.msg = 'kingpin added or updated';
        res.status(status).json(result);
        return true;
      }
      else {
        onelogs.msg('debug', `kingpin.post error: ${util.inspect(infos)}`);
        status = 500;
        result.msg = 'kingpin not added or updated';
        res.status(status).json(result);
        return true;
      }
    });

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
    kingpinRoute.get('/:kingpinId', checkSchema(kingpinSchemaName), async (req, res) => {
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
        const doc = await mdb.findObjectByName(oneglobals.get('COLLECTION_KINGPINS'), kingpinId);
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
    });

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
    kingpinRoute.delete('/:kingpinId', checkSchema(kingpinSchemaName), async (req, res) => {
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
        const delStatus = await mdb.deleteObjectByName(oneglobals.get('COLLECTION_KINGPINS'), kingpinId);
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
    });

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
    kingpinRoute.post('/:kingpinId/deactivate', checkSchema(kingpinSchemaName), async (req, res) => {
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
        const b = await mdb.deactivate(oneglobals.get('COLLECTION_KINGPINS'), kingpinId);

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
    });

    return kingpinRoute;
  }

  initGlobals() {
    oneglobals.setConfigGlobals('COLLECTION_KINGPINS', 'kingpin');
    oneglobals.setConfigGlobals('LAYER_ORTHO', 'ORTHOIMAGERY.ORTHOPHOTOS');
    oneglobals.setConfigGlobals('LAYER_PLAN', 'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2');
    oneglobals.setConfigGlobals('LAYER_SCAN', 'GEOGRAPHICALGRIDSYSTEMS.MAPS.SCAN25TOUR');
    oneglobals.setConfigGlobals('TILE_PIXEL_SIZE', 256);
    // width/height of the generated sprite
    oneglobals.setConfigGlobals('KINGPIN_WIDTH', 300);
    oneglobals.setConfigGlobals('KINGPIN_HEIGHT', 200);
  }
}

async function mkBaseImage(tileCoord, tileMatrix, mode) {
  onelogs.msg('verbose', 'kingpin / mkBaseImage');

  if (!Array.isArray(tileCoord) || tileCoord.length !== 2) {
    onelogs.msg('error', 'captcha generation error');
    onelogs.msg('error', `type kingpin / Coordinates: ${tileCoord}`);
    return null;
  }

  let backendLayer = null;
  let frontendLayer = null;
  switch (mode) {
    case 'plan-sur-plan':
      backendLayer = oneglobals.get('LAYER_PLAN');
      frontendLayer = oneglobals.get('LAYER_PLAN');
      break;
    case 'plan|scan':
    case 'scan':
      backendLayer = oneglobals.get('LAYER_PLAN');
      frontendLayer = oneglobals.get('LAYER_SCAN');
      break;
    case 'plan|ortho':
    case 'ortho':
      backendLayer = oneglobals.get('LAYER_PLAN');
      frontendLayer = oneglobals.get('LAYER_ORTHO');
      break;
    default:
      onelogs.msg('error', `error parsing mode : ${mode} not in ['scan', 'ortho','plan|scan','plan|ortho']`);
      return null;
  }

  const tiles = [];
  try {
    const tileCol = Number(tileCoord[0]);
    const tileRow = Number(tileCoord[1]);

    onelogs.msg('debug', `extract tiles at [col ${tileCol}, row ${tileRow}]`);

    const tileBackLeftPromise = wmts.tile(backendLayer, tileMatrix, tileCol - 1, tileRow);
    const tileBackCenterPromise = wmts.tile(backendLayer, tileMatrix, tileCol, tileRow);
    const tileBackRightPromise = wmts.tile(backendLayer, tileMatrix, tileCol + 1, tileRow);
    const tileFrontPromise = wmts.tile(frontendLayer, tileMatrix, tileCol, tileRow);

    const asyncs = await Promise.allSettled([
      tileBackLeftPromise,
      tileBackCenterPromise,
      tileBackRightPromise,
      tileFrontPromise,
    ]);
    onelogs.msg('debug', 'WMTS step passed');

    asyncs.forEach((tileResult) => {
      if (tileResult.status === 'fulfilled') {
        if (tileResult.value === null) {
          onelogs.msg('error', 'WMTS tile missing...');
          return null;
        }
        tiles.push(tileResult.value);
      }
      else {
        onelogs.msg('error', tileResult.reason);
        return null;
      }
    });

    if (tiles.length != 4) {
      onelogs.msg('error', 'WMTS error...');
      onelogs.msg('error', `type kingpin / Coordinates: ${tileCoord}`);
      return null;
    }
  }
  catch (err) {
    onelogs.msg('error', `type kingpin / Coordinates: ${tileCoord}`);
    onelogs.msg('error', `WMTS error: ${err}`);
    return null;
  }

  onelogs.msg('debug', '4 image tiles available');

  try {
    onelogs.msg('debug', 'pixelsize ' + oneglobals.get('TILE_PIXEL_SIZE'));
    onelogs.msg('debug', 'kingpinwidth ' + oneglobals.get('KINGPIN_WIDTH') + ' / ' + oneglobals.get('KINGPIN_HEIGHT'));

    // Create backend image (300x200)
    // First, create a temporary buffer to avoid Sharp pipeline behavior (composite always at the end)
    // Buffer size: width = 3*tileSize, height = tileSize
    // Composite 3 tiles
    let tempBackendBuffer = await sharp({
      create: {
        width: 3 * oneglobals.get('TILE_PIXEL_SIZE'),
        height: oneglobals.get('TILE_PIXEL_SIZE'),
        channels: 4,
        background: {
          r: 0,
          g: 0,
          b: 0,
          alpha: 100,
        },
      },
    })
      .composite([
        {
          input: tiles[0],
          left: 0,
          top: 0,
        },
        {
          input: tiles[1],
          left: oneglobals.get('TILE_PIXEL_SIZE'),
          top: 0,
        },
        {
          input: tiles[2],
          left: 2 * oneglobals.get('TILE_PIXEL_SIZE'),
          top: 0,
        },
      ])
      .png()
      .toBuffer();

    // Now, get buffer and extract to final width/height
    let backendBuffer = await sharp(tempBackendBuffer)
      .extract({
        left: (3 * oneglobals.get('TILE_PIXEL_SIZE') - oneglobals.get('KINGPIN_WIDTH')) / 2,
        top: (oneglobals.get('TILE_PIXEL_SIZE') - oneglobals.get('KINGPIN_HEIGHT')) / 2,
        width: oneglobals.get('KINGPIN_WIDTH'),
        height: oneglobals.get('KINGPIN_HEIGHT'),
      })
      .sharpen()
      .png()
      .toBuffer();

    onelogs.msg('debug', 'backend composed and created');

    // Create frontend image (400x400)
    // Image will be squared (based on height)
    let frontSize = oneglobals.get('KINGPIN_HEIGHT');

    // First, create a temporary buffer to avoid Sharp pipeline behavior (composite always at the end)
    // Buffer size: width = tileSize, height = tileSize
    // Composite 1 tile
    const tempFrontendBuffer = await sharp({
      create: {
        width: oneglobals.get('TILE_PIXEL_SIZE'),
        height: oneglobals.get('TILE_PIXEL_SIZE'),
        channels: 4,
        background: {
          r: 0,
          g: 0,
          b: 0,
          alpha: 100,
        },
      },
    })
      .composite([
        {
          input: tiles[3],
          left: 0,
          top: 0,
        },
      ])
      .png()
      .toBuffer();

    // Now, get buffer,
    // extract to a square based on height
    // then resize to double the size
    // apply a custom sharpen filter
    // and composite through a circle
    const frontendBuffer = await sharp(tempFrontendBuffer)
      .extract({
        left: (oneglobals.get('TILE_PIXEL_SIZE') - frontSize) / 2,
        top: (oneglobals.get('TILE_PIXEL_SIZE') - frontSize) / 2,
        width: frontSize,
        height: frontSize,
      })
      .resize({
        width: frontSize * 2,
        height: frontSize * 2,
      })
      .sharpen({ sigma: 0.5, m1: 0, m2: 10 })
      .composite([
        {
          input: './src/captchas/types/resources/circle-400.png',
          blend: 'dest-out',
        },
      ])
      .png()
      .toBuffer();

    onelogs.msg('debug', 'frontend composed and created');

    return [backendBuffer, frontendBuffer];
  }
  catch (err) {
    onelogs.msg('error', `type kingpin / Coordinates: ${tileCoord}`);
    onelogs.msg('error', `Composition image error: ${err}`);
    return null;
  }
}

async function addCaptcha(infos) {
  onelogs.msg('verbose', 'kingpin / addCaptcha');

  if (
    infos.name === undefined ||
    infos.tileCoord.x === undefined ||
    infos.tileCoord.y === undefined ||
    infos.tileMatrix === undefined ||
    infos.mode === undefined
  ) {
    onelogs.msg('error', 'addCaptcha called with unavailable parameters');
    return false;
  }

  const name = infos.name;
  const x = parseInt(infos.tileCoord.x);
  const y = parseInt(infos.tileCoord.y);
  const tileMatrix = parseInt(infos.tileMatrix);
  const mode = infos.mode;

  let backendImage = null;
  let frontendImage = null;
  try {
    const images = await mkBaseImage([x, y], tileMatrix, mode);

    if (Array.isArray(images) && images.length == 2) {
      [backendImage, frontendImage] = images;
    }
    else {
      onelogs.msg('error', 'empty image buffers from mkBaseImage');
      return false;
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    return false;
  }

  onelogs.msg('debug', 'mkBaseImage succedeed');

  infos.backendId = `${name}-backend.png`;
  infos.frontendId = `${name}-frontend.png`;

  // store kingpin images
  try {
    await s3GW.putObject(infos.backendId, backendImage);
    await s3GW.putObject(infos.frontendId, frontendImage);
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }

  // store kingpin kingpin
  try {
    const doc = await mdb.putObject('kingpin', infos);
    if (doc === null) {
      return null;
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }

  onelogs.msg('debug', `kingpin.addCaptcha document: ${util.inspect(infos)}`);
  return true;
}
