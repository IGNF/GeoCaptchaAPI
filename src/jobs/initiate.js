/*
This file create the global api admin with mandatory ENVVARS : 
- ADMIN_API_ID
- ADMIN_API_KEY
- ADMIN_API_MAIL

to use in production in place of populates jobs
*/
import process from 'process';
import mdb from '../backend/mdb-gw.js';
import onelogs from '../utils/onelogs.js';
import oneglobals from '../utils/oneglobals.js';
import tokens from '../utils/tokens.js';
import { Schema } from 'mongoose';

function globalsInit() {
  /* Gestion des variables globales */

  oneglobals.setConfigFromEnv('LOG_LEVEL', 'log_level', 'optional', 'debug');

  oneglobals.setConfigFromEnv('MDB_DATABASE_SERVER', 'endpoint', 'optional', '127.0.0.1');
  oneglobals.setConfigFromEnv('MDB_DATABASE_PORT', 'port', 'optional', 27017);
  oneglobals.setConfigFromEnv('MDB_DATABASE_NAME', 'alphanumeric', 'optional', 'challenges');
  oneglobals.setConfigFromEnv('MDB_DATABASE_USER', 'alphanumeric', 'optional', 'geocaptcha');
  oneglobals.setConfigFromEnv('MDB_DATABASE_PASSWORD', 'alphanumeric', 'mandatory');
  oneglobals.setConfigFromEnv('MDB_CLUSTER_CONNECTION', 'boolean', 'optional', false);
  oneglobals.setConfigGlobals('COLLECTION_CUSERS', 'cusers');

  oneglobals.setConfigFromEnv('ADMIN_API_ID', 'alphanumeric', 'mandatory');
  oneglobals.setConfigFromEnv('ADMIN_API_KEY', 'base64', 'mandatory');
  oneglobals.setConfigFromEnv('ADMIN_API_MAIL', 'email', 'mandatory');
  oneglobals.setConfigFromEnv('PASSWORD_SALT', 'salt', 'optional', 10);
}

async function mongoModelInit() {
  /* Initialisation des modèles communs MongoDB */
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
}

async function init() {
  onelogs.setLogLevel('debug');
  globalsInit();
  await mongoModelInit();

  try {
    onelogs.msg('info', { msg: 'create global API admin' });

    const appId = oneglobals.get('ADMIN_API_ID');
    const email = oneglobals.get('ADMIN_API_MAIL');
    const apiKey = oneglobals.get('ADMIN_API_KEY');
    const hashedKey = await tokens.generateHash(apiKey);

    let elem = {
      appId,
      apiKey: hashedKey,
      role: 'admin',
      email,
      referer: ['127.0.0.1'],
    };

    const id = await mdb.createObject(oneglobals.get('COLLECTION_CUSERS'), elem);
    if (id == null) {
      onelogs.msg('info', { msg: `API admin has no id or already exists` });
      process.exit(0);
    }
    onelogs.msg('info', { msg: `API admin id: ${id}` });
  }
  catch (err) {
    onelogs.msg('error', err);
    process.exit(1);
  }
  process.exit(0);
}

onelogs.msg('info', { msg: "=== Initialisation de l'API ===" });
init();
