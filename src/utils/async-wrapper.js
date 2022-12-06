import onelogs from './onelogs.js';

const asyncMiddleware = (fn) => (req, res, next) => {
  // onelogs.msg('debug', `passage de ${fn}`);
  Promise
    .resolve(fn(req, res, next))
    .catch(next);
};

export default asyncMiddleware;
