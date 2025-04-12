import express from 'express';
import onelogs from '../utils/onelogs.js';
import { Challenge } from '../captchas/Challenge.js';
import sessionRoute from './sessionRoute.js';
import cuserRoute from './cuserRoute.js';

const adminRouter = express.Router();

adminRouter.use('/session', sessionRoute);
adminRouter.use('/cuser', cuserRoute);

async function setupAdminChallengesRoutes() {
  const challenges = await Challenge.getChallenges();

  onelogs.msg(
    'debug',
    `Nombre de types de challenges à charger : ${challenges.length}...`,
  );
  for (const challenge of challenges) {
    const type = challenge.getChallengeType(); // e.g. "kingpin"
    const router = challenge.getRouter();

    if (router && typeof router.use === 'function') {
      onelogs.msg('debug', `Montage de /admin/${type}...`);
      adminRouter.use(`/${type}`, router); // Si getRouter retourne directement un Router
    }
    else {
      onelogs.msg(
        'warn',
        `Challenge ${type} ne fournit pas de routeur valide.`,
      );
    }
  }
}

export { adminRouter, setupAdminChallengesRoutes };
