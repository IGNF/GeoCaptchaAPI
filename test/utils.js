import onelogs from '../src/utils/onelogs.js';
import mdb from '../src/backend/mdb-gw.js';
import process from 'process';

async function create_user(user) {
  try {
    await mdb.createObject('cusers', user);
  }
  catch(err) {
    onelogs.msg('error', err);
    process.exit(1);
  }
}

async function delete_user(user) {
  try {
    await mdb.deleteObject('cusers', user.appid);
  }
  catch(err) {
    onelogs.msg('error', err);
    process.exit(1);
  }
}

export default { create_user, delete_user };
