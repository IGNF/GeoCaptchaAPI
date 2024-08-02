import express from 'express';
import process from 'process';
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
      if (nb === null) {
        result.db = 'KO';
        status = 500;
      }
      else if (Number.isInteger(nb) && nb >= 0) {
        result.db = 'OK';
      }
      else {
        result.db = 'KO';
      }
    }
    catch (err) {
      onelogs.msg('error', err);
      result.db = 'KO';
      status = 500;
    }

    // list of buckets
    try {
      const b = await s3Gw.isBucket(process.env.S3_TILES_BUCKET);
      if (b === null || b == false) {
        result.objects = 'KO';
        status = 500;
      }
      else {
        result.objects = 'OK';
      }
    }
    catch (err) {
      onelogs.msg('error', err);
      result.db = 'KO';
      status = 500;
    }

    res.status(status).send(result);
    return true;
  }),
);

export default health;
