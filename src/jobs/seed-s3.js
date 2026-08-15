/*
 * Script d'injection des images dans le bucket S3 (MinIO / Garage / AWS S3...).
 *
 * Lit tous les fichiers d'un répertoire local et les uploade dans le bucket configuré.
 * Crée le bucket s'il n'existe pas.
 *
 * Variables d'environnement (voir seed-s3.env) :
 *   S3_ENDPOINT          : hôte S3 (défaut : 127.0.0.1)
 *   S3_PORT              : port S3 (défaut : 3900)
 *   S3_USESSL            : utiliser SSL (défaut : false)
 *   S3_TILES_KEY_ID      : access key S3
 *   S3_TILES_KEY_SECRET  : secret key S3
 *   S3_TILES_BUCKET      : nom du bucket (défaut : geocaptcha)
 *   S3_REGION            : région S3 (défaut : us-east-1)
 *   SEED_S3_IMAGES_PATH  : répertoire local contenant les images (défaut : developpement/docker/data/images)
 *   SEED_CLEAR           : si "true", vide le bucket avant insertion (défaut : false)
 *
 * Usage :
 *   node src/jobs/seed-s3.js
 *   SEED_CLEAR=true node src/jobs/seed-s3.js
 */

import process from 'process';
import { readdirSync, readFileSync } from 'fs';
import path from 'path';
import * as Minio from 'minio';

import onelogs from '../utils/onelogs.js';
import oneglobals from '../utils/oneglobals.js';

// ─── Variables globales ────────────────────────────────────────────────────────

function globalsInit() {
  oneglobals.setConfigFromEnv('LOG_LEVEL', 'log_level', 'optional', 'info');
  onelogs.setLogLevel(oneglobals.get('LOG_LEVEL'));

  oneglobals.setConfigFromEnv('S3_ENDPOINT', 'endpoint', 'optional', '127.0.0.1');
  oneglobals.setConfigFromEnv('S3_PORT', 'port', 'optional', 3900);
  oneglobals.setConfigFromEnv('S3_USESSL', 'boolean', 'optional', false);
  oneglobals.setConfigFromEnv('S3_TILES_KEY_ID', 'alphanumeric', 'optional', 'geocaptcha');
  oneglobals.setConfigFromEnv('S3_TILES_KEY_SECRET', 'alphanumeric', 'mandatory');
  oneglobals.setConfigFromEnv('S3_TILES_BUCKET', 'alphanumeric', 'optional', 'geocaptcha');
  oneglobals.setConfigFromEnv('S3_REGION', 'alphanumeric', 'optional', 'us-east-1');

  const imagesPath = process.env.SEED_S3_IMAGES_PATH || 'developpement/docker/data/images';
  oneglobals.setConfigGlobals('SEED_S3_IMAGES_PATH', imagesPath);

  // Mode clear : vide le bucket avant insertion
  const clearFlag = process.env.SEED_CLEAR === 'true' || process.argv.includes('--clear');
  oneglobals.setConfigGlobals('SEED_CLEAR', clearFlag);
}

// ─── Client S3 ────────────────────────────────────────────────────────────────

function createClient() {
  return new Minio.Client({
    endPoint: oneglobals.get('S3_ENDPOINT'),
    port: parseInt(oneglobals.get('S3_PORT'), 10),
    useSSL: oneglobals.get('S3_USESSL') === true,
    accessKey: oneglobals.get('S3_TILES_KEY_ID'),
    secretKey: oneglobals.get('S3_TILES_KEY_SECRET'),
    region: oneglobals.get('S3_REGION'),
  });
}

// ─── Création du bucket si besoin ─────────────────────────────────────────────

async function ensureBucket(client, bucket) {
  const exists = await client.bucketExists(bucket);
  if (!exists) {
    onelogs.msg('info', { msg: `Bucket "${bucket}" introuvable, création...` });
    await client.makeBucket(bucket, oneglobals.get('S3_REGION'));
    onelogs.msg('info', { msg: `Bucket "${bucket}" créé.` });
  }
  else {
    onelogs.msg('info', { msg: `Bucket "${bucket}" existant.` });
  }
}

// ─── Vider le bucket ──────────────────────────────────────────────────────────

async function clearBucket(client, bucket) {
  onelogs.msg('info', { msg: `Suppression des objets existants du bucket "${bucket}"...` });

  // Lister tous les objets du bucket
  const objectsList = [];
  const stream = client.listObjects(bucket, '', true);

  await new Promise((resolve, reject) => {
    stream.on('data', (obj) => {
      objectsList.push(obj.name);
    });
    stream.on('end', () => resolve());
    stream.on('error', (err) => reject(err));
  });

  if (objectsList.length === 0) {
    onelogs.msg('info', { msg: `Bucket "${bucket}" déjà vide.` });
    return;
  }

  // Supprimer les objets séquentiellement
  let deleted = 0;
  let failed = 0;

  for (const objName of objectsList) {
    try {
      await client.removeObject(bucket, objName);
      deleted++;
    }
    catch (err) {
      onelogs.msg('error', { msg: `Erreur suppression ${objName} : ${err.message}` });
      failed++;
    }
  }

  onelogs.msg('info', { msg: `${deleted} objet(s) supprimé(s), ${failed} échec(s).` });

  if (failed > 0) {
    throw new Error(`Erreur lors de la suppression de ${failed} objet(s)`);
  }
}

// ─── Upload des images ─────────────────────────────────────────────────────────

async function uploadImages(client, bucket, imagesPath) {
  let files;
  try {
    files = readdirSync(imagesPath).filter((f) => /\.(png|jpg|jpeg|webp|gif)$/i.test(f));
  }
  catch (err) {
    onelogs.msg('error', { msg: `Impossible de lire le répertoire : ${imagesPath} — ${err.message}` });
    process.exit(1);
  }

  if (files.length === 0) {
    onelogs.msg('warn', { msg: `Aucune image trouvée dans ${imagesPath}` });
    return;
  }

  onelogs.msg('info', { msg: `${files.length} image(s) trouvée(s) dans ${imagesPath}` });

  let uploaded = 0;
  let failed = 0;

  for (const file of files) {
    const filePath = path.join(imagesPath, file);
    const buffer = readFileSync(filePath);

    const ext = path.extname(file).toLowerCase();
    const contentTypeMap = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.webp': 'image/webp',
      '.gif': 'image/gif',
    };
    const contentType = contentTypeMap[ext] || 'application/octet-stream';

    try {
      await client.putObject(bucket, file, buffer, buffer.length, { 'Content-Type': contentType });
      onelogs.msg('info', { msg: `Uploadé : ${file}` });
      uploaded++;
    }
    catch (err) {
      onelogs.msg('error', { msg: `Échec upload ${file} : ${err.message}` });
      failed++;
    }
  }

  onelogs.msg('info', { msg: `S3 seed terminé : ${uploaded} uploadé(s), ${failed} échec(s)` });
}

// ─── Point d'entrée ────────────────────────────────────────────────────────────

async function run() {
  globalsInit();

  const bucket = oneglobals.get('S3_TILES_BUCKET');
  const imagesPath = oneglobals.get('SEED_S3_IMAGES_PATH');

  onelogs.msg('info', { msg: `Connexion à S3 : ${oneglobals.get('S3_ENDPOINT')}:${oneglobals.get('S3_PORT')}` });
  onelogs.msg('info', { msg: `Bucket cible : ${bucket}` });
  onelogs.msg('info', { msg: `Répertoire source : ${imagesPath}` });

  const client = createClient();

  await ensureBucket(client, bucket);

  if (oneglobals.get('SEED_CLEAR')) {
    await clearBucket(client, bucket);
    process.exit(0);
  }

  await uploadImages(client, bucket, imagesPath);

  process.exit(0);
}

onelogs.msg('info', { msg: '=== Démarrage du seed S3 ===' });
run().catch((err) => {
  onelogs.msg('error', err);
  process.exit(1);
});
