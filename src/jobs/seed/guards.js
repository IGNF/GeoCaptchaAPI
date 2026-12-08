/*
 * Garde-fous du seeder : refus des cibles dangereuses et choix des collections.
 * Fonctions pures (aucun accès réseau ni base) pour être testables unitairement.
 */

export const ALLOWED_HOSTS = ['127.0.0.1', 'localhost', 'mongo', 'toxiproxy'];
export const DEFAULT_COLLECTIONS = ['sessions', 'cusers'];
export const KNOWN_COLLECTIONS = ['sessions', 'cusers', 'kingpin', 'quiz'];

/**
 * Vérifie que la cible est autorisée. Chaque refus est listé, avant tout accès en écriture.
 *
 * @param {Object} env - Variables d'environnement (typiquement process.env).
 * @returns {{ok: boolean, reasons: string[], host: string, database: string}}
 */
export function checkTarget(env = {}) {
  const host = env.MDB_DATABASE_SERVER || '127.0.0.1';
  const database = env.MDB_DATABASE_NAME || 'challenges';
  const reasons = [];

  if (env.NODE_ENV === 'production') {
    reasons.push('NODE_ENV=production');
  }
  if (String(env.MDB_CLUSTER_CONNECTION).toLowerCase() === 'true') {
    reasons.push('MDB_CLUSTER_CONNECTION=true (cluster distant)');
  }
  if (!ALLOWED_HOSTS.includes(host)) {
    reasons.push(`hôte "${host}" absent de la liste autorisée (${ALLOWED_HOSTS.join(', ')})`);
  }

  return { ok: reasons.length === 0, reasons, host, database };
}

/**
 * Résout la liste des collections à modifier : `sessions` et `cusers` par défaut,
 * toute autre collection doit être choisie explicitement.
 *
 * @param {string} [value] - Liste séparée par des virgules (option --collections).
 * @returns {string[]}
 * @throws {Error} si une collection est inconnue.
 */
export function resolveCollections(value) {
  if (value === undefined || value === '') return [...DEFAULT_COLLECTIONS];
  const list = [
    ...new Set(
      value
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
    ),
  ];
  const unknown = list.filter((c) => !KNOWN_COLLECTIONS.includes(c));
  if (unknown.length || list.length === 0) {
    throw new Error(
      `collection(s) inconnue(s) : ${unknown.join(', ') || value} ` + `(autorisées : ${KNOWN_COLLECTIONS.join(', ')})`,
    );
  }
  return list;
}

/**
 * Une réponse n'est positive que si elle vaut exactement "oui" (casse et espaces ignorés).
 *
 * @param {string} answer
 * @returns {boolean}
 */
export function isConfirmed(answer) {
  return (
    String(answer ?? '')
      .trim()
      .toLowerCase() === 'oui'
  );
}
