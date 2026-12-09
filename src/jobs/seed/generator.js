/*
 * Générateur déterministe de visites pour le seeder.
 *
 * Aucun accès à la base ni à mongoose : la sortie est un JSON pur, entièrement déterminé par les
 * entrées (graine, scénario, volumes, kingpins, date de fin) et la configuration.
 */

import { createRng } from './prng.js';
import { DEFAULT_CONFIG, mergeConfig } from './profiles.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const MIN_ANGLE = 20;
const MAX_ANGLE = 340;
const KINGPIN_TOLERANCE = 2;
const QUIZ_MAX = 99;

/**
 * Modèle de réussite kingpin : entier à 2° maximum de l'angle attendu.
 *
 * @param {number} target
 * @param {number} answer
 * @returns {boolean}
 */
export function isKingpinSuccess(target, answer) {
  return Number.isInteger(answer) && Math.abs(answer - target) <= KINGPIN_TOLERANCE;
}

/**
 * Modèle de réussite quiz : égalité exacte sur un entier.
 *
 * @param {number} expected
 * @param {number} answer
 * @returns {boolean}
 */
export function isQuizSuccess(expected, answer) {
  return Number.isInteger(answer) && answer === expected;
}

// réponse kingpin correcte (dans la tolérance) ou fausse (hors tolérance, dans [0, 359])
function kingpinAnswer(rng, target, correct) {
  if (correct) {
    return target + rng.int(-KINGPIN_TOLERANCE, KINGPIN_TOLERANCE);
  }
  const slot = rng.int(0, 359 - (2 * KINGPIN_TOLERANCE + 1));
  return slot < target - KINGPIN_TOLERANCE ? slot : slot + 2 * KINGPIN_TOLERANCE + 1;
}

// réponse quiz correcte ou fausse (entier différent de l'attendu)
function quizAnswer(rng, expected, correct) {
  if (correct) {
    return expected;
  }
  const slot = rng.int(0, QUIZ_MAX - 1);
  return slot < expected ? slot : slot + 1;
}

function buildChallenge(rng, type, kingpins) {
  if (type === 'kingpin') {
    const kingpin = rng.pick(kingpins);
    return {
      name: kingpin.name,
      backendId: kingpin.backendId,
      frontendId: kingpin.frontendId,
      angle: rng.int(MIN_ANGLE, MAX_ANGLE),
    };
  }
  return { response: rng.int(2, QUIZ_MAX - 1) };
}

function buildAttempt(rng, type, challenge, profile, honeypotFilled) {
  const correct = rng.chance(profile.successRate);
  const answer =
    type === 'kingpin' ? kingpinAnswer(rng, challenge.angle, correct) : quizAnswer(rng, challenge.response, correct);
  return { answer, honeypotFilled, correct };
}

function buildVisit(rng, index, config, kingpins, endDate) {
  const profileName = rng.weighted(
    Object.entries(config.profiles).map(([name, params]) => ({ name, weight: params.weight })),
  ).name;
  const profile = config.profiles[profileName];
  const type = rng.chance(config.kingpinShare) ? 'kingpin' : 'quiz';
  const challenge = buildChallenge(rng, type, kingpins);
  const begin = endDate - rng.int(0, config.windowDays * DAY_MS);

  const visit = { index, profile: profileName, type, challenge, begin, attempts: [] };
  if (rng.chance(profile.abandonRate)) {
    return { ...visit, abandoned: true, success: false };
  }

  const honeypotFilled = rng.chance(profile.honeypotRate);
  const extra = rng.chance(profile.extraAttempts.probability) ? rng.int(1, profile.extraAttempts.max) : 0;
  for (let i = 0; i <= extra; i += 1) {
    visit.attempts.push(buildAttempt(rng, type, challenge, profile, honeypotFilled));
  }

  // seule la première tentative est évaluée, et un honeypot rempli la fait échouer
  const [first] = visit.attempts;
  return { ...visit, abandoned: false, success: first.correct && !first.honeypotFilled };
}

/**
 * Génère les visites (une visite = une future session), triées par date de début croissante.
 *
 * @param {Object} params
 * @param {number} params.seed - Graine du PRNG.
 * @param {string} [params.scenario] - Clé de `config.scenarios` (défaut : nominal).
 * @param {Object} params.volumes - { sessions: nombre de visites }.
 * @param {Array<{name: string, backendId: string, frontendId: string}>} params.kingpins
 * @param {Date|number} params.endDate - Fin de la fenêtre temporelle (jamais Date.now implicite).
 * @param {Object} [params.config] - Surcharges de DEFAULT_CONFIG.
 * @returns {Object[]}
 */
export function generate({ seed, scenario = 'nominal', volumes, kingpins = [], endDate, config = {} }) {
  const base = mergeConfig(DEFAULT_CONFIG, config);
  if (!Object.prototype.hasOwnProperty.call(base.scenarios, scenario)) {
    throw new Error(`scénario inconnu "${scenario}" (${Object.keys(base.scenarios).join(', ')})`);
  }
  const { sessions: scenarioSessions, ...overrides } = base.scenarios[scenario];
  const effective = mergeConfig(base, overrides);

  if (endDate === undefined) {
    throw new Error("endDate est obligatoire (la date courante n'est jamais implicite)");
  }
  const end = new Date(endDate).getTime();
  if (!Number.isFinite(end)) {
    throw new Error('endDate doit être une date valide');
  }
  const count = scenarioSessions ?? volumes.sessions;
  if (count > 0 && effective.kingpinShare > 0 && kingpins.length === 0) {
    throw new Error('aucun kingpin fourni alors que des sessions kingpin sont demandées');
  }

  const rng = createRng(seed);
  const visits = [];
  for (let i = 0; i < count; i += 1) {
    visits.push(buildVisit(rng, i, effective, kingpins, end));
  }
  return visits.sort((a, b) => a.begin - b.begin).map((visit, index) => ({ ...visit, index }));
}
