import express from 'express';
import util from 'util';
import onelogs from '../utils/onelogs.js';
import oneglobals from '../utils/oneglobals.js';
import asyncMiddleware from '../utils/async-wrapper.js';
import mdb from '../backend/mdb-gw.js';
import s3Gw from '../backend/s3-gw.js';

const health = express.Router();

health.use((req, res, next) => {
  onelogs.msg('debug', onelogs.fmtRequest(req));

  next();
});

/**
 * @swagger
 * components:
 *   schemas:
 *     Health:
 *       type: object
 *       description: Endpoint API status
 *       required:
 *         - health
 *         - db
 *         - objects
 *       properties:
 *         health:
 *           type: string
 *           enum:
 *             - "OK"
 *             - "KO"
 *           description: service status
 *         db:
 *           type: string
 *           enum:
 *             - "OK"
 *             - "KO"
 *           description: database status
 *         objects:
 *           type: string
 *           enum:
 *             - "OK"
 *             - "KO"
 *           description: Objects storage status
 *       example:
 *         health: OK
 *         db: OK
 *         objects: OK
 */

/**
 * @swagger
 *  /health:
 *   get:
 *     tags:
 *       - STATUS API
 *     summary: application status
 *     description: "application status: Endpoint, database and objects storage"
 *     responses:
 *       200:
 *         description: Endpoint availability
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/Health"
 *       500:
 *         $ref: "#/components/responses/500"
 */
health.get(
  '/',
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'health.get');
    let status = 200;
    const result = { health: 'OK' };

    // test connection
    try {
      const nb = await mdb.count(oneglobals('COLLECTION_SESSIONS'));
      onelogs.msg(`locations / count : ${util.inspect(nb)}`);
      if (Number.isInteger(nb) && nb >= 0) {
        result.db = 'OK';
      }
      else {
        result.db = 'KO';
      }
    }
    catch (err) {
      onelogs.msg('error', err);
      result.db = 'KO';
    }

    // list of buckets
    try {
      const b = await s3Gw.isBucket(oneglobals('S3_TILES_BUCKET'));
      if (b === null || b == false) {
        result.objects = 'KO';
      }
      else {
        result.objects = 'OK';
      }
    }
    catch (err) {
      onelogs.msg('error', err);
      result.objects = 'KO';
    }

    onelogs.msg('debug', `health: ${util.inspect(result)}`);
    res.status(status).send(result);
    return true;
  }),
);

export default health;
