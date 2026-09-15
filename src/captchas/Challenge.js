import { exit } from 'process';
import fs from 'fs';
import util from 'util';
import path from 'path';
import onelogs from '../utils/onelogs.js';

export class Challenge {
  static challenges = [];
  static challenge_lock = false;

  constructor() {
    if (new.target === Challenge) {
      throw new Error("La classe 'Challenge' est abstraite et ne peut pas être instanciée directement.");
    }
    const methods = [
      'getMongoModel',
      'getMongoOption',
      'makeChallenge',
      'testChallenge',
      'getChallengeType',
      'getFallbackChallenge',
      'getRessource',
      'getRessourceType',
      'getRouter',
      'initGlobals',
    ];
    for (const method of methods) {
      if (this[method] === undefined || typeof this[method] !== 'function') {
        throw new Error(`La méthode "${method}" doit être implémentée dans la classe ${this.constructor.name}.`);
      }
    }
  }
  static async getChallenges() {
    // Si les challenges sont déjà chargés, on retourne direct
    if (Challenge.challenges.length > 0) {
      return Challenge.challenges;
    }

    // Si un chargement est déjà en cours, on attend qu'il soit terminé
    if (Challenge._challengeLoadingPromise) {
      return Challenge._challengeLoadingPromise;
    }

    // Sinon, on lance le chargement et on le mémorise
    Challenge._challengeLoadingPromise = (async () => {
      try {
        onelogs.msg('debug', { msg: 'Chargement des types de challenges' });

        const challenges_files = fs.readdirSync('./src/captchas/types').filter((file) => file.endsWith('.js'));
        const loaded = [];

        for (const challenge_file of challenges_files) {
          const chemin = path.join('./types', challenge_file);
          onelogs.msg('debug', { msg: `Chargement du fichier ${chemin}` });

          const module = await import('./' + chemin);
          onelogs.msg('debug', { msg: `description du module :  ${util.inspect(module)}` });

          const ClassExportee = Object.values(module)[0];
          const captchaType = new ClassExportee();

          if (!(captchaType instanceof Challenge)) {
            onelogs.msg('error', { msg: `${challenge_file} n'étend pas correctement la classe Challenge.` });
            exit(1);
          }
          else {
            onelogs.msg('info', { msg: `${challenge_file} correctement chargé.` });
            loaded.push(captchaType);
          }
        }

        Challenge.challenges = loaded;
        onelogs.msg('info', { msg: `Liste des challenges chargée.` });

        return Challenge.challenges;
      }
      catch (e) {
        onelogs.msg('error', { msg: e });
        Challenge._challengeLoadingPromise = null;
        throw e;
      }
    })();

    // On retourne la promesse de chargement
    return Challenge._challengeLoadingPromise;
  }
  static async getChallengesTypes() {
    let types = [];
    const challenges = await Challenge.getChallenges();
    for (const challenge of challenges) {
      types.push(challenge.getChallengeType());
    }
    return types;
  }

  static async makeChallenge(type) {
    const challenges = await Challenge.getChallenges();
    const challenge = challenges.find((c) => c.getChallengeType() === type);
    if (challenge) {
      return await challenge.makeChallenge();
    }
    else {
      onelogs.msg('warn', { msg: `Challenge type "${type}" non trouvé.` });
      return null;
    }
  }

  static async getFallbackChallenge(type, sessionId) {
    const challenges = await Challenge.getChallenges();
    const challenge = challenges.find((c) => c.getChallengeType() === type);
    if (challenge) {
      return await challenge.getFallbackChallenge(sessionId);
    }
    else {
      onelogs.msg('warn', { msg: `Challenge type "${type}" non trouvé.` });
      return null;
    }
  }

  static async getRessource(type, challenge_data) {
    const challenges = await Challenge.getChallenges();
    const challenge = challenges.find((c) => c.getChallengeType() === type);
    if (challenge) {
      return await challenge.getRessource(challenge_data);
    }
    else {
      onelogs.msg('warn', { msg: `Challenge type "${type}" non trouvé.` });
      return null;
    }
  }
  static async getRessourceType(type) {
    const challenges = await Challenge.getChallenges();
    const challenge = challenges.find((c) => c.getChallengeType() === type);
    if (challenge) {
      return await challenge.getRessourceType();
    }
    else {
      onelogs.msg('warn', { msg: `Challenge type "${type}" non trouvé.` });
      return null;
    }
  }
  static async testChallenge(type, challenge_data, info) {
    const challenges = await Challenge.getChallenges();
    const challenge = challenges.find((c) => c.getChallengeType() === type);
    if (challenge) {
      return await challenge.testChallenge(challenge_data, info);
    }
    else {
      onelogs.msg('warn', { msg: `Challenge type "${type}" non trouvé.` });
      return null;
    }
  }
  static async initGlobals() {
    const challenges = await Challenge.getChallenges();

    for (const challenge of challenges) {
      challenge.initGlobals();
    }
  }
}
