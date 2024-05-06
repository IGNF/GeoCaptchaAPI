import express from 'express';
import dotenv from 'dotenv';
import { validationResult, checkSchema } from 'express-validator';
import util from 'util';
import Jimp from 'jimp';
import onelogs from '../utils/onelogs.js';
import asyncMiddleware from '../utils/async-wrapper.js';
import geocoding from '../geopf/geocoding.js';
import Coordinates from '../geopf/coordinates.js';
import wmts from '../geopf/wmts.js';

dotenv.config();

const kingpins = express.Router();

const LAYER = 'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2';
const TILE_MATRIX = 17;
const TILE_PIXEL_SIZE = 256;
const KINGPIN_WIDTH = 361; // (256 * sqrt(2))
const KINGPIN_HEIGHT = 361; // (256 * sqrt(2))

kingpins.use((req, res, next) => {
  onelogs.msg('debug', onelogs.fmtRequest(req));

  next();
});

const createKingpinSchema = {
  name: {
    escape: true,
    notEmpty: {
      errorMessage: 'no name parameter',
    },
    errorMessage: 'error parsing name parameter',
  },
};

/**
 * @openapi
 * /kingpins:
 *   post:
 *     summary: Create a Kingpin captcha
 *     description: Create a captcha of type kingpin or modify it (name based id of location used)
 *     tags:
 *       - 'ADMIN API'
 *     security:
 *       - appKey: []
 *         appId:  []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             name:
 *               type: string
 *           example:
 *             name: Nantes
 *     responses:
 *       200:
 *         description: Kingpin captcha created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 msg:
 *                   type: string
 *                   enum: ['Kingpin captcha created']
 *       500:
 *         description: server error
 *       403:
 *         description: request body empty
 *       404:
 *         description: error in request body
 */
kingpins.post(
  '/',
  checkSchema(createKingpinSchema),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'kingpin.post');
    let status;
    let result = {};

    onelogs.msg('debug', onelogs.fmtRequest(req));

    const validate = validationResult(req);

    if (!validate.isEmpty()) {
      onelogs.msg('error', validate.array());
      status = 403;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }

    const { name } = req.body;

    try {
      const coord = await geocoding.search(name);
      if (coord instanceof Coordinates) {
        const tileCoord = wmts.getCR(TILE_MATRIX, coord);
        if (!Array.isArray(tileCoord) || tileCoord.length !== 2) {
          onelogs.msg('error', 'Geocoding error');
          onelogs.msg('debug', `name: ${name} / Coordinates: ${tileCoord}`);
        }
        else {
          const tileCol = tileCoord[0];
          const tileRow = tileCoord[1];
          const tile1Promise = wmts.tile(LAYER, TILE_MATRIX, tileCol, tileRow);
          const tile2Promise = wmts.tile(
            LAYER,
            TILE_MATRIX,
            tileCol + 1,
            tileRow,
          );
          const tile3Promise = wmts.tile(
            LAYER,
            TILE_MATRIX,
            tileCol,
            tileRow + 1,
          );
          const tile4Promise = wmts.tile(
            LAYER,
            TILE_MATRIX,
            tileCol + 1,
            tileRow + 1,
          );
          const asyncs = await Promise.allSettled([
            tile1Promise,
            tile2Promise,
            tile3Promise,
            tile4Promise,
          ]);
          onelogs.msg('debug', 'WMTS passed');

          const baseImage = new Jimp(
            2 * TILE_PIXEL_SIZE,
            2 * TILE_PIXEL_SIZE,
            0x00000000,
          );
          const tiles = [];
          asyncs.forEach((tileResult) => {
            if (tileResult.status === 'fulfilled') {
              tiles.push(tileResult.value);
            }
            else {
              onelogs.msg('error', tileResult.reason);
            }
          });

          if (tiles.length !== 4) {
            onelogs.msg('error', 'WMTS error');
            status = 500;
            result.msg = 'kingpin creation failed';
            onelogs.msg('debug', result.msg);
          }
          else {
            const tile1Img = await Jimp.read(tiles[0]);
            baseImage.composite(tile1Img, 0, 0);
            const tile2Img = await Jimp.read(tiles[1]);
            baseImage.composite(tile2Img, TILE_PIXEL_SIZE, 0);
            const tile3Img = await Jimp.read(tiles[2]);
            baseImage.composite(tile3Img, 0, TILE_PIXEL_SIZE);
            const tile4Img = await Jimp.read(tiles[3]);
            baseImage.composite(tile4Img, TILE_PIXEL_SIZE, TILE_PIXEL_SIZE);

            const x0 = (baseImage.getWidth() - KINGPIN_WIDTH) / 2;
            const y0 = (baseImage.getHeight() - KINGPIN_HEIGHT) / 2;
            baseImage.crop(x0, y0, KINGPIN_WIDTH, KINGPIN_HEIGHT);

            result = await baseImage.getBufferAsync(Jimp.MIME_PNG);
            res.type('image/png');
            status = 200;
          }
        }
      }
      else {
        status = 500;
        result.msg = 'kingpin creation failed';
        onelogs.msg('debug', result.msg);
      }
    }
    catch (err) {
      onelogs.msg('error', err);
      status = 500;
      result.msg = err;
    }

    onelogs.msg('debug', `result ${util.inspect(result)}`);
    res.status(status).send(result);
  }),
);

export default kingpins;
