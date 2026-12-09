/*
 * PRNG à graine (mulberry32) du seeder. Remplace le générateur natif pour obtenir des données
 * reproductibles : même graine, même suite de tirages.
 */

/**
 * @param {number} seed - Entier (réduit modulo 2^32).
 * @returns {{next: Function, int: Function, chance: Function, pick: Function,
 * weighted: Function}}
 */
export function createRng(seed) {
  let state = seed >>> 0;

  // flottant dans [0, 1[
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // entier dans [min, max], bornes incluses
  const int = (min, max) => min + Math.floor(next() * (max - min + 1));

  const chance = (probability) => next() < probability;

  const pick = (list) => list[int(0, list.length - 1)];

  // items : [{ weight, ...}] ; retourne l'item tiré proportionnellement à son poids
  const weighted = (items) => {
    const total = items.reduce((sum, item) => sum + item.weight, 0);
    let cursor = next() * total;
    for (const item of items) {
      cursor -= item.weight;
      if (cursor < 0) {
        return item;
      }
    }
    return items[items.length - 1];
  };

  return { next, int, chance, pick, weighted };
}
