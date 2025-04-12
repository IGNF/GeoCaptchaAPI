import validator from 'validator';
import mdb from '../backend/mdb-gw.js';
import onelogs from './onelogs.js';
import oneglobals from './oneglobals.js';
import token from './tokens.js';

async function createOrUpdateUser(info) {
  onelogs.msg('verbose', 'cuser / createOrUpdateUser');
  onelogs.msg('debug', info);

  if (info.appId === undefined || !validator.isLength(info.appId, { min: 5 })) {
    onelogs.msg('error', 'no appId avalaible');
    return false;
  }

  if (info.email === undefined || !validator.isEmail(info.email)) {
    onelogs.msg('error', 'no email available');
    return false;
  }

  if (info.referer === undefined || !validator.isURL(info.referer)) {
    onelogs.msg('error', 'no referer available');
    return false;
  }

  if (
    info.role === undefined ||
    !validator.isIn(info.role, [
      oneglobals.get('PRIVATE_ROLE'),
      oneglobals.get('ADMIN_ROLE'),
    ])
  ) {
    onelogs.msg('error', 'no role available');
    return false;
  }

  try {
    let user = await mdb.findUser(info.appId);
    if (user === null) {
      const apiKey = await token.generateKey();
      user = { ...info, apiKey };
    }
    else {
      for (const key in info) {
        user[key] = info[key];
      }
    }
    return await mdb.putObject(oneglobals.get('COLLECTION_CUSERS'), user);
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }
}

export default { createOrUpdateUser };
