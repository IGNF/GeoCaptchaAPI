import express from 'express';
import { Buffer } from 'buffer';
import { validationResult, checkSchema, matchedData } from 'express-validator';

import onelogs from '../utils/onelogs.js';
import wmts from '../geopf/wmts.js';

const proxyRoute = express.Router();

const proxyTileValuesSchema = {
  layer: {
    escape: true,
    notEmpty: {
      errorMessage: 'no layer parameter',
    },
    isIn: {
      options: [['scan', 'plan', 'ortho']],
      errorMessage: 'layer must be : scan, plan or ortho',
    },
    errorMessage: 'error parsing layer parameter',
  },
  tileMatrix: {
    escape: true,
    notEmpty: {
      errorMessage: 'no tileMatrix parameter',
    },
    isInt: {
      min: 15,
      max: 17,
    },
    errorMessage: 'error parsing tileMatrix parameter',
  },
  col: {
    escape: true,
    notEmpty: {
      errorMessage: 'no column parameter',
    },
    isInt: {
      min: 10000,
      max: 20000,
    },
    errorMessage: 'error parsing col parameter',
  },
  row: {
    escape: true,
    notEmpty: {
      errorMessage: 'no row parameter',
    },
    isInt: {
      min: 10000,
      max: 20000,
    },
    errorMessage: 'error parsing row parameter',
  },
};

proxyRoute.use((req, res, next) => {
  onelogs.msg('debug', onelogs.fmtRequest(req));

  next();
});

/**
 * @swagger
 * /admin/proxy/tile:
 *   get:
 *     tags:
 *       - ADMIN API
 *     summary: get a Géoplateforme tile
 *     description: get a Géoplateforme tile
 *     security:
 *       - apiKey: []
 *         appId: []
 *     parameters:
 *       - in: query
 *         name: layer
 *         description: Geoplateforme WMTS layer name
 *         required: true
 *         schema:
 *           type: string
 *           enum: [plan, ortho, scan]
 *       - in: query
 *         name: tileMatrix
 *         description: tileMatrix
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 15
 *           maximum: 17
 *       - in: query
 *         name: col
 *         description: tile column number
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 10000
 *           maximum: 20000
 *       - in: query
 *         name: row
 *         description: tile row number
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 10000
 *           maximum: 20000
 *     responses:
 *       200:
 *         description: Buffer of PNG image
 *         content:
 *           image/png:
 *             schema:
 *               type: string
 *               format: binary
 *               example: buffer of PNG sprite
 *       400:
 *         $ref: "#/components/responses/400"
 *       403:
 *         $ref: "#/components/responses/403"
 *       404:
 *         $ref: "#/components/responses/404"
 *       500:
 *         $ref: "#/components/responses/500"
 */
proxyRoute.get(
  '/tile',
  checkSchema(proxyTileValuesSchema),
  async (req, res) => {
    onelogs.msg('verbose', 'proxy / tile');
    let status = 500;
    const result = {};
    let buffer = null;

    const validate = validationResult(req);

    if (!validate.isEmpty()) {
      onelogs.msg('error', validate.array());
      status = 400;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }

    const { layer, tileMatrix, col, row } = matchedData(req, {
      locations: ['query'],
    });

    onelogs.msg(
      'debug',
      `${layer} on level ${tileMatrix}, coordinates: [${col}, ${row}]`,
    );

    let layerName = null;
    if (layer == 'ortho') {
      layerName = 'ORTHOIMAGERY.ORTHOPHOTOS';
    }
    else if (layer == 'plan') {
      layerName = 'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2';
    }
    else if (layer == 'scan') {
      layerName = 'GEOGRAPHICALGRIDSYSTEMS.MAPS.SCAN25TOUR';
    }
    else {
      status = 400;
      result.msg = 'bad layer name, only plan, ortho or scan is authorized';
      res.status(status).send(result);
      return true;
    }

    try {
      buffer = await wmts.tile(layerName, tileMatrix, col, row);
      if (buffer == null) {
        status = 404;
        result.msg = 'no data';
      }
      else if (!Buffer.isBuffer(buffer)) {
        result.msg = 'unknown error';
        status = 500;
      }
      else {
        res.type('image/png');
        status = 200;
        return res.status(status).send(buffer);
      }
    }
    catch (error) {
      result.msg = error;
      status = 500;
    }

    return res.status(status).send(result);
  },
);

export default proxyRoute;
