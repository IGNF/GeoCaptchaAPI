import express from 'express';
import onelogs from '../utils/onelogs.js';
import asyncMiddleware from '../utils/async-wrapper.js';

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
*/
health.get('/', asyncMiddleware(async (req, res) => {
  onelogs.msg('verbose', 'health.get');
  const status = 200;
  const result = { health: 'OK' };

  res.status(status).send(result);
  return true;
}));

export default health;
