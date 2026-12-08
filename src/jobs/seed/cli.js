/*
 * Ligne de commande du seeder : `npm run seed -- [options]`
 *
 * Options :
 *   --scenario  nominal | empty | under_attack (défaut : nominal)
 *   --sessions  nombre de sessions à générer (défaut : 100)
 *   --cusers    nombre de cusers à générer (défaut : 10)
 *   --seed      graine du générateur pseudo-aléatoire (défaut : 42)
 *   --collections  liste séparée par des virgules (défaut : sessions,cusers)
 *   --yes, -y   supprime la confirmation (mais jamais les refus)
 */

import process from 'node:process';
import readline from 'node:readline/promises';
import { parseArgs } from 'node:util';

import { checkTarget, isConfirmed, resolveCollections } from './guards.js';

export const SCENARIOS = ['nominal', 'empty', 'under_attack'];
const DEFAULTS = { sessions: 100, cusers: 10, seed: 42 };

const OPTIONS = {
  scenario: { type: 'string', default: 'nominal' },
  sessions: { type: 'string' },
  cusers: { type: 'string' },
  seed: { type: 'string' },
  collections: { type: 'string' },
  yes: { type: 'boolean', short: 'y', default: false },
};

function toCount(name, value, fallback) {
  if (value === undefined) {
    return fallback;
  }
  if (!/^\d+$/.test(value)) {
    throw new Error(`--${name} doit être un entier positif ou nul`);
  }
  const count = Number(value);
  if (!Number.isSafeInteger(count)) {
    throw new Error(`--${name} doit être un entier inférieur ou égal à ${Number.MAX_SAFE_INTEGER}`);
  }
  return count;
}

/**
 * Analyse et valide les arguments.
 *
 * @param {string[]} argv
 * @returns {{scenario: string, sessions: number, cusers: number, seed: number,
 * collections: string[], yes: boolean}}
 */
export function parseCli(argv) {
  const { values } = parseArgs({ args: argv, options: OPTIONS, strict: true });
  if (!SCENARIOS.includes(values.scenario)) {
    throw new Error(`scénario inconnu "${values.scenario}" (${SCENARIOS.join(', ')})`);
  }
  return {
    scenario: values.scenario,
    sessions: toCount('sessions', values.sessions, DEFAULTS.sessions),
    cusers: toCount('cusers', values.cusers, DEFAULTS.cusers),
    seed: toCount('seed', values.seed, DEFAULTS.seed),
    collections: resolveCollections(values.collections),
    yes: values.yes,
  };
}

function formatPlan(target, plan) {
  return [
    'Cible :',
    `  hôte : ${target.host}`,
    `  base : ${target.database}`,
    'Plan :',
    `  collections : ${plan.collections.join(', ')}`,
    `  volumes     : ${plan.cusers} cusers, ${plan.sessions} sessions`,
    `  scénario    : ${plan.scenario}`,
    `  graine      : ${plan.seed}`,
  ].join('\n');
}

async function defaultConfirm(question, { input, output }) {
  const rl = readline.createInterface({ input, output });
  try {
    const answer = new Promise((resolve) => {
      rl.once('line', resolve);
      rl.once('close', () => resolve(''));
    });
    rl.setPrompt(question);
    rl.prompt();
    return await answer;
  }
  finally {
    rl.close();
  }
}

/**
 * Point d'entrée testable. Retourne le code de sortie, sans jamais appeler process.exit.
 * Les refus (cible, arguments) sont évalués avant toute confirmation et tout accès en écriture.
 *
 * @param {Object} [deps]
 * @param {string[]} [deps.argv]
 * @param {Object} [deps.env]
 * @param {Function} [deps.confirm] - (question) => Promise<string>
 * @param {Function} [deps.run] - (plan, target) => Promise<void> : exécute l'injection.
 * @param {Object} [deps.stdout]
 * @param {Object} [deps.stderr]
 * @returns {Promise<number>}
 */
export async function main({
  argv = process.argv.slice(2),
  env = process.env,
  confirm,
  run = async () => {
    throw new Error('noyau du seeder non disponible');
  },
  stdout = process.stdout,
  stderr = process.stderr,
} = {}) {
  let plan;
  try {
    plan = parseCli(argv);
  }
  catch (err) {
    stderr.write(`Erreur : ${err.message}\n`);
    return 2;
  }

  const target = checkTarget(env);
  if (!target.ok) {
    stderr.write(`Refus : cible non autorisée\n${target.reasons.map((r) => `  - ${r}`).join('\n')}\n`);
    return 1;
  }

  stdout.write(`${formatPlan(target, plan)}\n`);

  if (!plan.yes) {
    const ask = confirm || ((q) => defaultConfirm(q, { input: process.stdin, output: stdout }));
    const answer = await ask("Confirmer l'écriture ? (oui/non) ");
    if (!isConfirmed(answer)) {
      stdout.write("Annulé : rien n'a été écrit.\n");
      return 1;
    }
  }

  try {
    await run(plan, target);
  }
  catch (err) {
    stderr.write(`Erreur : ${err.message}\n`);
    return 1;
  }
  return 0;
}
