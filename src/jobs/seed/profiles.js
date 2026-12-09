/*
 * Paramètres du générateur du seeder : profils de visiteurs, répartition des captchas et
 * surcharges par scénario. Toutes les valeurs sont des valeurs par défaut, surchargeables.
 *
 * Profils (un visiteur = une session) :
 *   - weight          : poids relatif (entier quelconque, la somme n'a pas à valoir 100) : la part
 *                       d'un profil est son poids divisé par la somme des poids des profils
 *   - successRate     : probabilité que la réponse à une tentative soit correcte
 *   - abandonRate     : probabilité que le visiteur n'envoie aucune réponse (session abandonnée)
 *   - honeypotRate    : probabilité que le champ honeypot soit rempli (rend l'échec certain)
 *   - extraAttempts   : { probability, max } tentatives supplémentaires après la première
 *
 * Les scénarios sont des surcharges partielles de ces paramètres (par profil, ou globales).
 */

export const DEFAULT_CONFIG = {
  // fenêtre de temps (jours avant la date de fin) sur laquelle les sessions sont réparties
  windowDays: 30,
  // part de sessions kingpin (le reste est quiz)
  kingpinShare: 0.8,
  profiles: {
    // visiteur légitime
    human: {
      weight: 90,
      successRate: 0.85,
      abandonRate: 0.05,
      honeypotRate: 0,
      extraAttempts: { probability: 0.1, max: 2 },
    },
    // bot simple : réponses au hasard, remplit les champs cachés
    bot: {
      weight: 8,
      successRate: 0.02,
      abandonRate: 0.05,
      honeypotRate: 0.8,
      extraAttempts: { probability: 0.3, max: 5 },
    },
    // bot évolué : ignore le honeypot et résout une partie des défis
    smartBot: {
      weight: 2,
      successRate: 0.4,
      abandonRate: 0.02,
      honeypotRate: 0.1,
      extraAttempts: { probability: 0.2, max: 3 },
    },
  },
  scenarios: {
    nominal: {},
    empty: { sessions: 0 },
    under_attack: {
      profiles: {
        human: { weight: 20 },
        bot: { weight: 60, honeypotRate: 0.95, extraAttempts: { probability: 0.7, max: 8 } },
        smartBot: { weight: 20 },
      },
    },
  },
};

/**
 * Fusionne récursivement des surcharges dans une configuration (sans modifier les entrées).
 *
 * @param {Object} base
 * @param {Object} [override]
 * @returns {Object}
 */
export function mergeConfig(base, override = {}) {
  const result = { ...base };
  for (const [key, value] of Object.entries(override)) {
    const isObject = value && typeof value === 'object' && !Array.isArray(value);
    result[key] = isObject ? mergeConfig(base[key] ?? {}, value) : value;
  }
  return result;
}
