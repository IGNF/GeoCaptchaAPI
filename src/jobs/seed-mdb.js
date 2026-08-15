/*
 * Script d'injection de données en base MongoDB.
 *
 * Injecte des cusers, des challenges (kingpin, quiz) et des sessions
 * à partir d'un fichier JSON de seed.
 *
 * Variables d'environnement (voir seed.env) :
 *   MDB_DATABASE_*    : paramètres de connexion MongoDB
 *   SEED_DATA_PATH    : chemin vers le fichier JSON de seed (défaut : developpement/docker/data/seed.json)
 *   SEED_CLEAR        : si "true", vide chaque collection avant insertion (défaut : false)
 *   PASSWORD_SALT     : nombre de tours bcrypt pour le hash des API keys (défaut : 10)
 *
 * Usage :
 *   node src/jobs/seed.js
 *   SEED_CLEAR=true node src/jobs/seed.js
 */

import process from 'process';
import { readFileSync } from 'fs';
import { Schema } from 'mongoose';

import mdb from '../backend/mdb-gw.js';
import onelogs from '../utils/onelogs.js';
import oneglobals from '../utils/oneglobals.js';
import tokens from '../utils/tokens.js';

// ─── Variables globales ────────────────────────────────────────────────────────

function globalsInit() {
  oneglobals.setConfigFromEnv('LOG_LEVEL', 'log_level', 'optional', 'info');
  onelogs.setLogLevel(oneglobals.get('LOG_LEVEL'));

  oneglobals.setConfigFromEnv('MDB_DATABASE_SERVER', 'endpoint', 'optional', '127.0.0.1');
  oneglobals.setConfigFromEnv('MDB_DATABASE_PORT', 'port', 'optional', 27017);
  oneglobals.setConfigFromEnv('MDB_DATABASE_NAME', 'alphanumeric', 'optional', 'challenges');
  oneglobals.setConfigFromEnv('MDB_DATABASE_USER', 'alphanumeric', 'optional', 'geocaptcha');
  oneglobals.setConfigFromEnv('MDB_DATABASE_PASSWORD', 'password', 'mandatory');
  oneglobals.setConfigFromEnv('MDB_CLUSTER_CONNECTION', 'boolean', 'optional', false);
  oneglobals.setConfigFromEnv('PASSWORD_SALT', 'salt', 'optional', 10);

  // Chemin du fichier de seed
  const seedPath = process.env.SEED_DATA_PATH || 'developpement/docker/data/seed.json';
  oneglobals.setConfigGlobals('SEED_DATA_PATH', seedPath);

  // Mode clear : vide les collections avant insertion
  const clearFlag = process.env.SEED_CLEAR === 'true' || process.argv.includes('--clear');
  oneglobals.setConfigGlobals('SEED_CLEAR', clearFlag);

  // Noms des collections
  oneglobals.setConfigGlobals('COLLECTION_CUSERS', 'cusers');
  oneglobals.setConfigGlobals('COLLECTION_SESSIONS', 'sessions');
  oneglobals.setConfigGlobals('COLLECTION_KINGPIN', 'kingpin');
  oneglobals.setConfigGlobals('COLLECTION_QUIZ', 'quiz');
}

// ─── Chargement des modèles Mongoose ──────────────────────────────────────────

async function modelsInit() {
  await mdb.start();

  mdb.loadModel(
    oneglobals.get('COLLECTION_CUSERS'),
    {
      appId: { type: String, index: true, unique: true, required: true },
      apiKey: { type: String },
      role: { type: String, required: true },
      referer: { type: Schema.Types.Mixed },
      email: { type: String, index: true, unique: true, required: true },
    },
    { typeKey: 'type', timestamps: true },
  );

  mdb.loadModel(
    oneglobals.get('COLLECTION_SESSIONS'),
    {
      captcha: {
        type: { type: String, enum: ['kingpin', 'quiz'] },
        challenge: Schema.Types.Mixed,
      },
      ip: String,
      success: { type: Boolean, default: false },
      attempts: { type: Number, default: 0 },
      available: { type: Boolean, default: true },
      begin: { type: Date, default: Date.now },
      end: { type: Date, default: null },
      referer: { type: String },
      visited: { type: Boolean, default: false },
      challengeId: { type: String, default: '' },
      response: { type: Object },
    },
    { typeKey: 'type', timestamps: true },
  );

  mdb.loadModel(
    oneglobals.get('COLLECTION_KINGPIN'),
    {
      name: { type: String, required: true, index: true, unique: true },
      tileCoord: {
        x: Number,
        y: Number,
      },
      tileMatrix: Number,
      mode: {
        type: { type: String, enum: ['scan', 'ortho'] },
      },
      backendId: { type: String },
      frontendId: { type: String },
      inactive: { type: Boolean, default: false },
    },
    { typeKey: 'type', timestamps: true },
  );

  mdb.loadModel(
    oneglobals.get('COLLECTION_QUIZ'),
    {
      name: { type: String, index: true, unique: true },
      question: String,
      response: String,
    },
    { typeKey: 'type', timestamps: true },
  );
}

// ─── Injection par collection ──────────────────────────────────────────────────

async function clearCollection(collection) {
  onelogs.msg('info', { msg: `Vidage de la collection "${collection}"...` });
  const count = await mdb.deleteAllObjects(collection);
  onelogs.msg('info', { msg: `${count} document(s) supprimé(s) dans "${collection}"` });
}

async function seedCusers(cusers) {
  if (!Array.isArray(cusers) || cusers.length === 0) {
    onelogs.msg('info', { msg: 'Aucun cuser à injecter.' });
    return;
  }

  const collection = oneglobals.get('COLLECTION_CUSERS');

  if (oneglobals.get('SEED_CLEAR')) {
    await clearCollection(collection);
    return;
  }

  let inserted = 0;
  let skipped = 0;

  for (const cuser of cusers) {
    const { appId, apiKey, role, email, referer } = cuser;

    if (!appId || !apiKey || !role || !email) {
      onelogs.msg('warn', { msg: `cuser ignoré (champs manquants) : ${JSON.stringify(cuser)}` });
      skipped++;
      continue;
    }

    const hashedKey = await tokens.generateHash(apiKey);
    const doc = await mdb.createObject(collection, { appId, apiKey: hashedKey, role, email, referer: referer || [] });

    if (doc !== null) {
      onelogs.msg('info', { msg: `cuser inséré : ${appId} (${role})` });
      inserted++;
    }
    else {
      onelogs.msg('warn', { msg: `cuser non inséré (doublon ?) : ${appId}` });
      skipped++;
    }
  }

  onelogs.msg('info', { msg: `cusers : ${inserted} insérés, ${skipped} ignorés` });
}

async function seedKingpins(kingpins) {
  if (!Array.isArray(kingpins) || kingpins.length === 0) {
    onelogs.msg('info', { msg: 'Aucun kingpin à injecter.' });
    return;
  }

  const collection = oneglobals.get('COLLECTION_KINGPIN');

  if (oneglobals.get('SEED_CLEAR')) {
    await clearCollection(collection);
    return;
  }

  let inserted = 0;
  let skipped = 0;

  for (const kingpin of kingpins) {
    const doc = await mdb.createObject(collection, kingpin);
    if (doc !== null) {
      onelogs.msg('info', { msg: `kingpin inséré : ${kingpin.name}` });
      inserted++;
    }
    else {
      onelogs.msg('warn', { msg: `kingpin non inséré (doublon ?) : ${kingpin.name}` });
      skipped++;
    }
  }

  onelogs.msg('info', { msg: `kingpins : ${inserted} insérés, ${skipped} ignorés` });
}

async function seedQuizzes(quizzes) {
  if (!Array.isArray(quizzes) || quizzes.length === 0) {
    onelogs.msg('info', { msg: 'Aucun quiz à injecter.' });
    return;
  }

  const collection = oneglobals.get('COLLECTION_QUIZ');

  if (oneglobals.get('SEED_CLEAR')) {
    await clearCollection(collection);
    return;
  }

  let inserted = 0;
  let skipped = 0;

  for (const quiz of quizzes) {
    const doc = await mdb.createObject(collection, quiz);
    if (doc !== null) {
      onelogs.msg('info', { msg: `quiz inséré : ${quiz.name}` });
      inserted++;
    }
    else {
      onelogs.msg('warn', { msg: `quiz non inséré (doublon ?) : ${quiz.name}` });
      skipped++;
    }
  }

  onelogs.msg('info', { msg: `quizzes : ${inserted} insérés, ${skipped} ignorés` });
}

async function seedSessions(sessions) {
  if (!Array.isArray(sessions) || sessions.length === 0) {
    onelogs.msg('info', { msg: 'Aucune session à injecter.' });
    return;
  }

  const collection = oneglobals.get('COLLECTION_SESSIONS');

  if (oneglobals.get('SEED_CLEAR')) {
    await clearCollection(collection);
    return;
  }

  let inserted = 0;
  let skipped = 0;

  for (const session of sessions) {
    const doc = await mdb.createObject(collection, session);
    if (doc !== null) {
      onelogs.msg('info', { msg: `session insérée : ${doc._id}` });
      inserted++;
    }
    else {
      onelogs.msg('warn', { msg: `session non insérée` });
      skipped++;
    }
  }

  onelogs.msg('info', { msg: `sessions : ${inserted} insérées, ${skipped} ignorées` });
}

// ─── Point d'entrée ────────────────────────────────────────────────────────────

async function run() {
  globalsInit();
  await modelsInit();

  const seedPath = oneglobals.get('SEED_DATA_PATH');
  onelogs.msg('info', { msg: `Lecture du fichier de seed : ${seedPath}` });

  let seedData;
  try {
    seedData = JSON.parse(readFileSync(seedPath, 'utf-8'));
  }
  catch (err) {
    onelogs.msg('error', { msg: `Impossible de lire le fichier de seed : ${err.message}` });
    process.exit(1);
  }

  const clearMode = oneglobals.get('SEED_CLEAR');
  onelogs.msg('info', { msg: `Mode SEED_CLEAR : ${clearMode}` });

  await seedCusers(seedData.cusers || []);
  await seedKingpins(seedData.kingpin || []);
  await seedQuizzes(seedData.quiz || []);
  await seedSessions(seedData.sessions || []);

  onelogs.msg('info', { msg: '=== Seed terminé ===' });
  process.exit(0);
}

onelogs.msg('info', { msg: '=== Démarrage du seed ===' });
run().catch((err) => {
  onelogs.msg('error', err);
  process.exit(1);
});
