import fs from 'fs/promises';
import process from 'process';

import onelogs from '../src/utils/onelogs.js';
import oneglobals from '../src/utils/oneglobals.js';
import mdb from '../src/backend/mdb-gw.js';
import s3GW from '../src/backend/s3-gw.js';

async function create_user(user) {
  try {
    await mdb.createObject(oneglobals('COLLECTION_CUSERS'), user);
  }
  catch (err) {
    onelogs.msg('error', err);
    process.exit(1);
  }
}

async function delete_user(user) {
  try {
    await mdb.deleteObject(oneglobals('COLLECTION_CUSERS'), user.appid);
  }
  catch (err) {
    onelogs.msg('error', err);
    process.exit(1);
  }
}

async function create_kingpin(kingpin) {
  try {
    await mdb.createObject(oneglobals('COLLECTION_KINGPINS'), kingpin);
  }
  catch (err) {
    onelogs.msg('error', err);
    process.exit(1);
  }
}

async function upload_s3(filename, id) {
  try {
    const buffer = await fs.readFile(filename);
    await s3GW.putObject(id, buffer);
  }
  catch (err) {
    onelogs.msg('error', err);
    process.exit(1);
  }
}

export default {
  create_user,
  delete_user,
  create_kingpin,
  upload_s3,
};
