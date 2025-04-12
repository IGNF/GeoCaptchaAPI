import express from 'express';
import onelogs from '../utils/onelogs.js';

import { Challenge } from '../captchas/Challenge.js';

const adminRouter = express.Router();

async function setupDynamicChallengeRoutes() {
  const challenges = await Challenge.getChallenges();

  for (const challenge of challenges) {
    const type = challenge.getChallengeType(); // e.g. "kingpin"
    const router = challenge.getRouter();

    if (router && typeof router === 'function') {
      onelogs.msg('debug', `Montage de /admin/${type}...`);
      adminRouter.use(`/${type}`, router()); // Si getRouter retourne une fonction qui renvoie un Router
    }
    else if (router && typeof router.use === 'function') {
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

await setupDynamicChallengeRoutes();

export default adminRouter;
