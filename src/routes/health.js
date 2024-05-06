/**
 * @openapi
 * components:
 *   schemas:
 *     Status:
 *       type: object
 *       description: Endpoint API status
 *       required:
 *         - health
 *         - nb_tiles
 *         - nb_locations
 *       properties:
 *         health:
 *           type: string
 *           enum: OK
 *           description: service status
 *         nb_tiles:
 *           type: integer
 *           format: int64
 *           description: service status
 *         nb_locations:
 *           type: integer
 *           format: int64
 *           description: service status
 *       example :
 *         health: OK
 *         db: "connection : OK"
 *         objects: "connection : OK"
 */
import express from 'express';
import process from 'process';
import util from 'util';
import onelogs from '../utils/onelogs.js';
import asyncMiddleware from '../utils/async-wrapper.js';
import mdb from '../backend/mdb-gw.js';
import s3Gw from '../backend/s3-gw.js';

const health = express.Router();

health.use((req, res, next) => {
  onelogs.msg('debug', onelogs.fmtRequest(req));

  next();
});

/**
 * @openapi
 * /health:
 *   get :
 *     summary: API Endpoint status
 *     description: API Endpoint status
 *     tags:
 *       - 'CLIENT API'
 *     security:
 *       - appKey: []
 *         appId:  []
 *     responses:
 *       200:
 *         description: Endpoint OK
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Status'
 *       500:
 *         description: Endpoint Error
 *       404:
 *         description: Not Found
 *         example: 'Error: Not Found'
 */
health.get(
  '/',
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'health.get');
    let status = 200;
    const result = { health: 'OK' };

    // count of locations
    try {
      const nb = await mdb.count('locations');
      onelogs.msg(`locations / count : ${util.inspect(nb)}`);
      if (nb === null) {
        result.db = 'connection : KO';
        status = 500;
      }
      else {
        result.db = 'connection : OK';
      }
    }
    catch (err) {
      onelogs.msg('error', err);
      result.db = 'connection : KO';
      status = 500;
    }

    // list of buckets
    try {
      const b = await s3Gw.isBucket(process.env.S3_TILES_BUCKET);
      if (b === null) {
        result.objects = 'connection : KO';
        status = 500;
      }
      else {
        result.objects = 'connection : OK';
      }
    }
    catch (err) {
      onelogs.msg('error', err);
      result.db = 'connection : KO';
      status = 500;
    }

    res.status(status).send(result);
    return true;
  }),
);

export default health;
