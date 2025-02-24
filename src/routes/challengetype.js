import express from 'express';
import onelogs from '../utils/onelogs.js';

const challengeType = express.Router();

challengeType.use((req, res, next) => {
  onelogs.msg('debug', onelogs.fmtRequest(req));

  next();
});

challengeType.get('/', async (req, res) => {
  onelogs.msg('verbose', 'challengeType / get');
  let status = 200;
  const result = { challengeTypes: ['kingpin', 'quiz'] };

  res.status(status).send(result);
  return true;
});

export default challengeType;
