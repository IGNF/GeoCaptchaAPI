import validator from 'validator';
import onelogs from '../utils/onelogs.js';
import mdb from '../backend/mdb-gw.js';
import oneglobals from '../utils/oneglobals.js';

// reseting sessions
// arguments :
// full == true => all sessionss are reseted
// full == false => sessions between [begin, end] date-times are reseted
async function reset_sessions(full, begin, end) {
  onelogs.msg('verbose', 'Jobs / Sessions / Reset');

  let deletedSessions = 0;
  let date1 = null;
  let date2 = null;

  if (
    !full &&
    (!validator.isISO8601(begin, { strict: true, strictSeparator: true }) ||
      !validator.isISO8601(end, { strict: true, strictSeparator: true }))
  ) {
    onelogs.msg('error', `time arguments error : [${begin}, ${end}]`);
    return null;
  }
  else {
    date1 = new Date(begin);
    date2 = new Date(end);
    if (date1.getTime() >= date2.getTime()) {
      onelogs.msg(
        'error',
        `arguments [begin,end], timestamps error : [${begin}, ${end}]`,
      );
      return null;
    }
  }

  // reseting sessions...
  try {
    if (full) {
      deletedSessions = await mdb.deleteAllObjects(
        oneglobals.get('COLLECTION_SESSIONS'),
      );
    }
    else {
      deletedSessions = await mdb.deleteObjectsInInterval(
        oneglobals.get('COLLECTION_SESSIONS'),
        date1,
        date2,
      );
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }

  return { deletedSessions };
}

export default { reset_sessions };
