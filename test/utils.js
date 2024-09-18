import fs from 'fs/promises';
import process from 'process';
import onelogs from '../src/utils/onelogs.js';
import mdb from '../src/backend/mdb-gw.js';
import s3GW from '../src/backend/s3-gw.js';

async function create_user(user) {
  try {
    await mdb.createObject('cusers', user);
  }
  catch (err) {
    onelogs.msg('error', err);
    process.exit(1);
  }
}

async function delete_user(user) {
  try {
    await mdb.deleteObject('cusers', user.appid);
  }
  catch (err) {
    onelogs.msg('error', err);
    process.exit(1);
  }
}

async function create_location(location) {
  try {
    await mdb.createObject('locations', location);
  }
  catch (err) {
    onelogs.msg('error', err);
    process.exit(1);
  }
}

async function create_kingpin(kingpin) {
  try {
    await mdb.createObject('kingpins', kingpin);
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
  create_location,
  create_kingpin,
  upload_s3,
};
