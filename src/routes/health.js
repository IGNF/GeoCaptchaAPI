/**
 * @openapi
 * tags:
 *   name: Status
 *   description: Endpoint API status
 * components:
 *   schemas:
 *     Status:
 *       type: object
 *       description: Endpoint API status
 *       required:
 *         - health
 *       properties:
 *         health:
 *           type: string
 *           enum: OK
 *           description: service status
 *       example :
 *         health: OK
 */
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
 *     tags: [Status]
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
    const status = 200;
    const result = { health: 'OK' };

    res.status(status).send(result);
    return true;
  }),
);

export default health;
