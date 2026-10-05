import express from 'express';
import onelogs from '../utils/onelogs.js';
import oneglobals from '../utils/oneglobals.js';
import mdb from '../backend/mdb-gw.js';
import s3Gw from '../backend/s3-gw.js';

const health = express.Router();

health.use((req, res, next) => {
  onelogs.msg('debug', req);
  next();
});

/**
 * Checks the health of te service and its external dependencies.
 *
 * Returns the basic service health and, when not running in documentation container mode, checks
 * connectivity to the MongoDB sessions collection and availability of the configured S3 tiles
 * bucket.
 *
 * The route always responds with HTTP 200; dependency failures are reported through the `db` and
 * `objects` fields of the response.
 *
 * @route GET /
 * @async
 * @param {import('express').Request} req - Express request used to perform the health check.
 * @param {import('express').Response} res - Express response used to return the service health
 * status.
 * @returns {Promise<boolean>} Resolves to `true` after the HTTP response has been sent.
 */
health.get('/', async (req, res) => {
  onelogs.msg('info', { function: 'health.get' });
  let status = 200;
  const result = { health: 'OK' };

  if (oneglobals.get('CONTAINER_MODE') == 'doc') {
    onelogs.msg('debug', result);
    res.status(status).send(result);
    return true;
  }
  // test connection
  try {
    const nb = await mdb.count(oneglobals.get('COLLECTION_SESSIONS'));
    onelogs.msg('debug', { 'nb sessions': nb });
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
    const b = await s3Gw.isBucket(oneglobals.get('S3_TILES_BUCKET'));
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

  onelogs.msg('debug', result);
  res.status(status).send(result);
  return true;
});

export default health;
