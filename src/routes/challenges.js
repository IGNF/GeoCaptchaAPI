import express from 'express';
import onelogs from '../utils/onelogs.js';
import asyncMiddleware from '../utils/async-wrapper.js';

const challenges = express.Router();

challenges.use((req, res, next) => {
  onelogs.msg('debug', onelogs.fmtRequest(req));

  next();
});

challenges.get('/', asyncMiddleware(async (req, res) => {
  onelogs.msg('verbose', 'challenges.get');
  const result = 'get a challenge';
  const status = 200;
  res.status(status).send(result);
}));

challenges.put('/', asyncMiddleware(async (req, res) => {
  onelogs.msg('verbose', 'challenges.put');
  const status = 200;
  const result = 'test a challenge';

  res.status(status).json(result);
}));

export default challenges;
