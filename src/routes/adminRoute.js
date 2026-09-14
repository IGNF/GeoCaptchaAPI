import express from 'express';
import onelogs from '../utils/onelogs.js';
import { Challenge } from '../captchas/Challenge.js';
import sessionRoute from './sessionRoute.js';
import cuserRoute from './cuserRoute.js';
//import oneglobals from '../utils/oneglobals.js';

const adminRouter = express.Router();

adminRouter.use('/session', sessionRoute);
adminRouter.use('/cuser', cuserRoute);

/**
 * Sets up the administrative routes provided by all registered challenges.
 *
 * Loads all available challenge implementation and mounts each challenge's router under its
 * corresponding challenge type. Challenges that do not provide a valid Express router are skipped
 * and logged as warnings.
 *
 * @async
 * @returns {Promise<void>} Resolves when all available challenge routers have been mounted.
 */
async function setupAdminChallengesRoutes() {
  const challenges = await Challenge.getChallenges();

  onelogs.msg('debug', { msg: `Nombre de types de challenges à charger : ${challenges.length}...` });
  for (const challenge of challenges) {
    const type = challenge.getChallengeType(); // e.g. "kingpin"
    const router = challenge.getRouter();

    if (router && typeof router.use === 'function') {
      onelogs.msg('debug', { msg: `Montage de /admin/${type}...` });
      adminRouter.use(`/${type}`, router); // Si getRouter retourne directement un Router
    }
    else {
      onelogs.msg('warn', { msg: `Challenge ${type} ne fournit pas de routeur valide.` });
    }
  }
}

export { adminRouter, setupAdminChallengesRoutes };
