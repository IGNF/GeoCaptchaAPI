import sharp from 'sharp';
import util from 'util';
import express from 'express';
import { validationResult, checkSchema, matchedData } from 'express-validator';
import path from 'path';

import oneglobals from '../../utils/oneglobals.js';
import wmts from '../../geopf/wmts.js';
import onelogs from '../../utils/onelogs.js';
import mdb from '../../backend/mdb-gw.js';
import s3GW from '../../backend/s3-gw.js';
import { findPage, pagingSchema } from '../../middlewares/paging.js';
import { readFile } from 'fs/promises';

import { Challenge } from '../Challenge.js';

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

const kingpinPagingSchema = {
  ...pagingSchema,
  fields: {
    in: ['query'],
    optional: true,
    toArray: true,
    escape: true,
    isIn: {
      options: [['name', 'tileCoord', 'tileMatrix', 'backendId', 'frontendId', 'inactive', 'createdAt', 'updatedAt']],
    },
    isArray: { min: 1 },
  },
};

export class Kingpin extends Challenge {
  /**
   * Returns the MongoDB schema definition for Kingpin challenges.
   *
   * @returns {object} Mongoose schema definition used to store Kingpin challenges.
   */
  getMongoModel() {
    return {
      name: { type: String, required: true, index: true, unique: true },
      tileCoord: {
        x: Number,
        y: Number,
      },
      tileMatrix: Number,
      mode: {
        type: { type: String, enum: ['scan', 'ortho'] },
      },
      backendId: { type: String },
      frontendId: { type: String },
      inactive: { type: Boolean, default: false },
    };
  }

  /**
   * Returns the MongoDB configuration options for Kingpin challenges.
   *
   * @returns {{typeKey: string, timestamps: boolean}} MongoBD model options.
   */
  getMongoOption() {
    return { typeKey: 'type', timestamps: true };
  }

  /**
   * Creates a new Kingpin challenge.
   *
   * In fallback mode, selects a configured fallback Kingpin captcha. Otherwise, selects a random
   * active Kingpin from MongoDB and assigns it to a random rotation angle between 20 and 340
   * degrees.
   *
   * @async
   * @returns {Promise<object>|null} The generated Kingpin challenge, or `null` if no challenge can
   * be created.
   */
  async makeChallenge() {
    onelogs.msg('info', { function: 'kingpin / mkChallenge' });
    let challenge = null;

    if (oneglobals.getFallbackMode()) {
      let captchas = Object.entries(oneglobals.getFallbackModeConfig().captchas).filter(
        // eslint-disable-next-line no-unused-vars
        ([_, obj]) => obj.type === 'kingpin',
      );
      const [id, captcha] = captchas[Math.floor(Math.random() * captchas.length)];

      onelogs.msg('debug', { msg: `Captcha ${id} : ${captcha}` });

      challenge = {
        name: 'kingpinFallback',
        id: id,
        //angle: captcha.value,
      };
      onelogs.msg('debug', {
        msg: `New kingpinFallback challenge created`,
      });
      return challenge;
    }
    try {
      const objs = await mdb.getRandomObjects('kingpin', 1);
      if (!Array.isArray(objs) || objs.length !== 1) {
        onelogs.msg('error', { msg: 'No kingpin available' });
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

  /**
   * Tests a submitted angle with the expected challenge angle. The challenge is considered
   * successful when the absolute difference between the two angles is at most 2 degrees.
   * @param {object} challenge - Kingpin challenge containing the expected angle.
   * @param {object} infos - Submitted challenge information containing the answer angle.
   * @returns {Promise<boolean>} `true` if the submitted angle is within the accepted tolerance,
   * otherwise `false`.
   */
  async testChallenge(challenge, infos) {
    onelogs.msg('info', { function: 'kingpin / testChallenge' });
    let angle = null;
    if ('angle' in infos && Number.isInteger(infos.angle)) {
      angle = infos.angle;
    }
    else {
      onelogs.msg('error', { msg: 'no angle available in infos' });
      return false;
    }

    onelogs.msg('debug', { msg: `angle = ${angle}` });
    angle %= 360;
    const ecart = Math.abs(angle - challenge.angle);

    if (ecart <= 2) {
      onelogs.msg('stat', { type: 'kingpin', name: challenge.name, resultat: 'reussite', ecart });
      return true;
    }
    else {
      onelogs.msg('stat', { type: 'kingpin', name: challenge.name, resultat: 'echec', ecart });
    }
    return false;
  }

  /**
   * Returns a Kingpin challenge from the fallback configuration.
   *
   * Uses the session identifier to retrieve the configured fallback captcha and constructs a
   * challenge from its backend image, frontend image, and rotation value.
   *
   * @async
   * @param {string} sessionId - Identifier of the fallback captcha configuration.
   * @returns {Promise<object>} The configured fallback Kingpin challenge.
   */
  async getFallbackChallenge(sessionId) {
    return {
      name: 'fallback',
      backendId: oneglobals.getFallbackModeConfig().captchas[sessionId].back,
      frontendId: oneglobals.getFallbackModeConfig().captchas[sessionId].front,
      angle: oneglobals.getFallbackModeConfig().captchas[sessionId].value * 1,
    };
  }

  /**
   * Generates the WebP image for a Kingpin challenge.
   *
   * Retrieves the backend and frontend images from either the fallback image directory or s3,
   * rotates and resizes the frontend image according to the challenge angle, then composites it
   * over the backend image.
   *
   * @async
   * @param {object} challenge - Kingpin challenge containing image identifiers and angle.
   * @returns {Promise<Buffer<ArrayBufferLike>|null>} The generated WebP image buffer, or `null` if
   * the source images cannot be retrieved or image processing fails.
   */
  async getRessource(challenge) {
    onelogs.msg('info', { function: 'kingpin / getResource' });

    const { name, frontendId, backendId, angle } = challenge;

    // clockwise angle
    const deg = (360 - parseInt(angle)) % 360;

    onelogs.msg('debug', {
      msg: `type: kingpin,name: ${name} images: [${frontendId}, ${backendId}], angle (clockwise): ${deg}`,
    });

    let backendBuffer = null;
    let frontendBuffer = null;

    if (name == 'fallback') {
      //TODO : parse buffer from files
      const backendImagePath = path.join(oneglobals.get('FALLBACKMODE_IMAGE_PATH'), backendId);
      backendBuffer = await readFile(backendImagePath);
      const frontendImagePath = path.join(oneglobals.get('FALLBACKMODE_IMAGE_PATH'), frontendId);
      frontendBuffer = await readFile(frontendImagePath);
      onelogs.msg('debug', { msg: 'images extracted from fallback files' });
    }
    else {
      try {
        const backendPromise = s3GW.getObject(backendId);
        const frontendPromise = s3GW.getObject(frontendId);

        const asyncs = await Promise.allSettled([backendPromise, frontendPromise]);
        onelogs.msg('debug', { msg: 'Promise.allSettled passed' });

        {
          const backendResult = asyncs[0];
          if (backendResult.status === 'fulfilled') {
            backendBuffer = backendResult.value;
          }
          else {
            onelogs.msg('error', { msg: `no backend : ${backendResult.reason}` });
            return null;
          }
        }
        {
          const frontendResult = asyncs[1];
          if (frontendResult.status === 'fulfilled') {
            frontendBuffer = frontendResult.value;
          }
          else {
            onelogs.msg('error', { msg: `no frontend : ${frontendResult.reason}` });
            return null;
          }
        }
      }
      catch (err) {
        onelogs.msg('error', { msg: `retrieving images error: ${err}` });
        return null;
      }
      onelogs.msg('debug', { msg: 'images extracted from S3' });
    }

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

      onelogs.msg('debug', { msg: `Rotating is ok, image size is ${wr}/${hr}` });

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

      onelogs.msg('debug', { msg: 'Foreground buffer is ready' });

      // composing sprite
      // and returns webp
      const buffer = await sharp(backendBuffer)
        .composite([
          {
            input: frontBuffer,
            blend: 'atop',
            left: (oneglobals.get('KINGPIN_WIDTH') - frontSize) / 2,
            top: 0,
          },
        ])
        .webp({ quality: 75 })
        .toBuffer();

      onelogs.msg('debug', { msg: 'Background and Foreground are merged' });

      return buffer;
    }
    catch (error) {
      onelogs.msg('error', { msg: `buffer parsing error: ${error}` });
      return null;
    }
  }

  /**
   * Returns the type identifier of this challenge implementation.
   *
   * @returns {string} The challenge type, `kingpin`.
   */
  getChallengeType() {
    return 'kingpin';
  }

  /**
   * Returns the MIME type of the generated Kingpin challenge resource.
   *
   * @returns {string} The resource MIME type, `image/webp`.
   */
  getRessourceType() {
    return 'image/webp';
  }

  /**
   * Creates the Express router for the Kingpin challenge API.
   *
   * Registers routes for listing, creating/updating, retrieving, deleting and deactivating Kingpin
   * challenges. Request parameters are validated using `express-validator`.
   *
   * @returns {Router} Configured Express router for Kingpin endpoints.
   */
  getRouter() {
    const kingpinRoute = express.Router();

    kingpinRoute.use((req, res, next) => {
      onelogs.msg('debug', req);
      next();
    });

    kingpinRoute.get('/', checkSchema(kingpinPagingSchema), async (req, res) => {
      onelogs.msg('info', { function: 'kingpin.get' });
      let status;
      let result = {};

      onelogs.msg('debug', req);

      const validate = validationResult(req);

      if (!validate.isEmpty()) {
        onelogs.msg('error', { msg: validate.array() });
        status = 400;
        result.msg = validate.array()[0].msg;
        res.status(status).send(result);
        return true;
      }

      let collection = oneglobals.get('COLLECTION_KINGPINS');

      let { paginated, cursor, order, fields, nbObjects } = matchedData(req, {
        locations: ['query'],
      });

      if (fields === undefined) {
        fields = kingpinPagingSchema.fields.isIn.options[0];
        onelogs.msg('debug', `fields undefined forcing to kingpin / ${fields}`);
      }

      try {
        result = await findPage('kingpin', collection, paginated, cursor, order, fields, nbObjects);
        status = 200;
      }
      catch (err) {
        status = 500;
        onelogs.msg('error', err);
        result.msg = 'internal server error';
        res.status(status).send(result);
        return true;
      }

      onelogs.msg('debug', { msg: 'result kingpin.get', result });
      res.status(status).send(result);
      return true;
    });

    kingpinRoute.post('/', checkSchema(kingpinPostSchema), async (req, res) => {
      onelogs.msg('info', { function: 'kingpin/kingpin POST' });
      let status = 500;
      const result = {};
      const infos = {};

      onelogs.msg('debug', req);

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
        onelogs.msg('debug', { msg: 'validated kingpin' });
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
      onelogs.msg('debug', { msg: `captcha returned : ${captcha}` });

      if (captcha) {
        onelogs.msg('debug', { msg: `kingpin.post document: ${util.inspect(infos)}` });
        status = 201;
        result.msg = 'kingpin added or updated';
        res.status(status).json(result);
        return true;
      }
      else {
        onelogs.msg('debug', { msg: `kingpin.post error: ${util.inspect(infos)}` });
        status = 500;
        result.msg = 'kingpin not added or updated';
        res.status(status).json(result);
        return true;
      }
    });

    kingpinRoute.get('/:kingpinId', checkSchema(kingpinSchemaName), async (req, res) => {
      onelogs.msg('info', { function: 'kingpin.get name' });
      let status;
      const result = {};

      onelogs.msg('debug', req);

      const validate = validationResult(req);

      if (!validate.isEmpty()) {
        onelogs.msg('error', validate.array());
        status = 400;
        result.msg = validate.array()[0].msg;
        res.status(status).send(result);
        return true;
      }

      const { kingpinId } = matchedData(req, { locations: ['params'] });

      onelogs.msg('debug', { msg: `id : ${kingpinId}` });

      try {
        const doc = await mdb.findObjectByName(oneglobals.get('COLLECTION_KINGPINS'), kingpinId);
        onelogs.msg('debug', { msg: `findObjectByName result: ${util.inspect(doc)}` });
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

      onelogs.msg('debug', { msg: `result kingpin.get id : ${util.inspect(result)}` });
      res.status(status).send(result);
      return true;
    });

    kingpinRoute.delete('/:kingpinId', checkSchema(kingpinSchemaName), async (req, res) => {
      onelogs.msg('info', { function: 'kingpin.delete name' });
      let status;
      const result = {};

      onelogs.msg('debug', onelogs.req);

      const validate = validationResult(req);
      if (!validate.isEmpty()) {
        onelogs.msg('error', validate.array());
        status = 400;
        result.msg = validate.array()[0].msg;
        res.status(status).send(result);
        return true;
      }

      const { kingpinId } = matchedData(req, { locations: ['params'] });

      onelogs.msg('debug', { msg: `id : ${kingpinId}` });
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

    kingpinRoute.post('/:kingpinId/deactivate', checkSchema(kingpinSchemaName), async (req, res) => {
      onelogs.msg('info', { function: 'kingpin.deactivate name' });
      let status;
      const result = {};

      onelogs.msg('debug', req);

      const validate = validationResult(req);
      if (!validate.isEmpty()) {
        onelogs.msg('error', validate.array());
        status = 400;
        result.msg = validate.array()[0].msg;
        res.status(status).send(result);
        return true;
      }

      const { kingpinId } = matchedData(req, { locations: ['params'] });

      onelogs.msg('debug', { msg: `id for deactivation: ${kingpinId}` });
      result.kingpinId = kingpinId;

      try {
        const b = await mdb.deactivate(oneglobals.get('COLLECTION_KINGPINS'), kingpinId);

        if (b === null) {
          status = 500;
          result.msg = 'server error';
        }
        else if (b === false) {
          status = 400;
          result.msg = 'no kingpin available';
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

  /**
   * Initializes global configuration values required by the Kingpin challenge.
   *
   * Configures the MongoDB collection, WMTS imagery layers, tile size, and dimensions of generated
   * Kingpin images.
   *
   * @returns {void}
   */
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

/**
 * Creates the base backend and frontend images for a Kingpin challenge.
 *
 * Retrieves the required WMTS tiles according to the requested tile coordinates, title matrix, and
 * display mode. The three backend titles are combined and cropped to the configured Kingpin
 * dimensions, while the frontend tile is cropped enlarged, sharpened, and masked into a circular image.
 *
 * @async
 * @param {Array<number|string>} tileCoord - Title coordinates as `[x, y]`.
 * @param {number|string} tileMatrix - WTMS tile matrix identifier.
 * @param {string} mode - Imagery mode determining the backend and frontend layers.
 * @returns {Promise<[Buffer, Buffer]|null>} A tuple containing the backend and frontend image
 * buffers, or `null` if images retrieval or composition fails.
 */
async function mkBaseImage(tileCoord, tileMatrix, mode) {
  onelogs.msg('info', { function: 'kingpin / mkBaseImage' });

  if (!Array.isArray(tileCoord) || tileCoord.length !== 2) {
    onelogs.msg('error', { msg: 'captcha generation error' });
    onelogs.msg('error', { msg: `type kingpin / Coordinates: ${tileCoord}` });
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
      onelogs.msg('error', { msg: `error parsing mode : ${mode} not in ['scan', 'ortho','plan|scan','plan|ortho']` });
      return null;
  }

  const tiles = [];
  try {
    const tileCol = Number(tileCoord[0]);
    const tileRow = Number(tileCoord[1]);

    onelogs.msg('debug', { msg: `extract tiles at [col ${tileCol}, row ${tileRow}]` });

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
    onelogs.msg('debug', { msg: 'WMTS step passed' });

    asyncs.forEach((tileResult) => {
      if (tileResult.status === 'fulfilled') {
        if (tileResult.value === null) {
          onelogs.msg('error', { msg: 'WMTS tile missing...' });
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
      onelogs.msg('error', { msg: 'WMTS error...' });
      onelogs.msg('error', { msg: `type kingpin / Coordinates: ${tileCoord}` });
      return null;
    }
  }
  catch (err) {
    onelogs.msg('error', { msg: `type kingpin / Coordinates: ${tileCoord}` });
    onelogs.msg('error', { msg: `WMTS error: ${err}` });
    return null;
  }

  onelogs.msg('debug', { msg: '4 image tiles available' });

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

    onelogs.msg('debug', { msg: 'backend composed and created' });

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

    onelogs.msg('debug', { msg: 'frontend composed and created' });

    return [backendBuffer, frontendBuffer];
  }
  catch (err) {
    onelogs.msg('error', { msg: `type kingpin / Coordinates: ${tileCoord}` });
    onelogs.msg('error', { msg: `Composition image error: ${err}` });
    return null;
  }
}

/**
 * Generates and stores a Kingpin captcha.
 *
 * Creates the backend and frontend images from the supplied tile information, stores both images
 * in S3, and stores the corresponding Kingpin document in MongoDB.
 *
 * @async
 * @param {object} infos - Kingpin information used to generate and store the captcha.
 * @param {string} infos.name - Unique name of the Kingpin captcha.
 * @param {{x: number|string, y: number|string}} infos.tileCoord - Tile coordinates.
 * @param {number|string} infos.tileMatrix - WMTS tile matrix identifier.
 * @param {string} infos.mode - Imagery mode used to generate the captcha.
 * @returns {Promise<null|boolean>} `true` when the captcha is successfully stored, `false` when
 * tje input or image generation is invalid, or `null` when storing the images or database document
 * fails.
 */
async function addCaptcha(infos) {
  onelogs.msg('info', { function: 'kingpin / addCaptcha' });

  if (
    infos.name === undefined ||
    infos.tileCoord.x === undefined ||
    infos.tileCoord.y === undefined ||
    infos.tileMatrix === undefined ||
    infos.mode === undefined
  ) {
    onelogs.msg('error', { msg: 'addCaptcha called with unavailable parameters' });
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
      onelogs.msg('error', { msg: 'empty image buffers from mkBaseImage' });
      return false;
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    return false;
  }

  onelogs.msg('debug', { msg: 'mkBaseImage succedeed' });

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

  // store kingpin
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

  onelogs.msg('debug', { msg: `kingpin.addCaptcha document: ${util.inspect(infos)}` });
  return true;
}
