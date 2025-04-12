import { exit } from 'process';
import fs from 'fs';
import util from 'util';
import path from 'path';
import onelogs from '../utils/onelogs.js';
//import oneglobals from './oneglobals.js';

export class Challenge {
  static challenges = [];
  static challenge_lock = false;

  constructor() {
    if (new.target === Challenge) {
      throw new Error(
        "La classe 'Challenge' est abstraite et ne peut pas être instanciée directement.",
      );
    }

    const methods = [
      'getMongoModel',
      'getMongoOption',
      'makeChallenge',
      'testChallenge',
      'getChallengeType',
      'getRessource',
      'getRessourceType',
      'getRouter',
    ];

    for (const method of methods) {
      if (this[method] === undefined || typeof this[method] !== 'function') {
        throw new Error(
          `La méthode "${method}" doit être implémentée dans la classe ${this.constructor.name}.`,
        );
      }
    }
  }

  static async getChallenges() {
    if (Challenge.challenges.length == 0 && !Challenge.challenge_lock) {
      Challenge.challenge_lock = true;
      onelogs.msg('debug', 'Chargement des tyles de challenges');
      /* Chargement des types de captchas */
      const challenges_files = fs
        .readdirSync('./src/captchas/types')
        .filter((file) => file.endsWith('.js'));

      for (const challenge_file of challenges_files) {
        const chemin = path.join('./types', challenge_file);
        onelogs.msg('debug', `Chargement du fichier ${chemin}`);

        const module = await import('./' + chemin);

        onelogs.msg(
          'debug',
          `description du module :  ${util.inspect(module)}`,
        );
        // on récupère dynamiquement la classe exportée (on suppose une seule par challenge_file)
        const ClassExportee = Object.values(module)[0];
        const captchaType = new ClassExportee();

        if (!(captchaType instanceof Challenge)) {
          onelogs.msg(
            'error',
            `${challenge_file} n'étend pas correctement la classe Challenge.`,
          );
          exit(1);
        }
        else {
          onelogs.msg('info', `${challenge_file} Correctement chargé.`);
          Challenge.challenges.push(captchaType);
        }
      }
    }

    return Challenge.challenges;
  }

  static getChallengesTypes() {
    const types = [];
    Challenge.getChallenges().then((c) => {
      c.forEach((e) => {
        types.push(e.getChallengeType());
      });
    });
    return types;
  }

  static async newChallenge(type) {
    // Assure-toi que les challenges sont bien chargés
    const challenges = await Challenge.getChallenges();

    // Cherche un challenge qui correspond au type demandé
    const challenge = challenges.find((c) => c.getChallengeType() === type);

    // Si trouvé, appelle makeChallenge(), sinon retourne null
    if (challenge) {
      return await challenge.makeChallenge();
    }
    else {
      onelogs.msg('warn', `Challenge type "${type}" non trouvé.`);
      return null;
    }
  }
}
