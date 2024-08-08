import oneglobals from '../../src/utils/oneglobals.js';

async function start() {
  return true;
}

async function count_sessions_zero(collection) {
  if (collection === oneglobals('COLLECTION_SESSIONS')) {
    return 0;
  }
  else {
    throw new Error(
      `bad collection name: ${collection} instead of ${oneglobals('COLLECTION_SESSIONS')}`,
    );
  }
}

async function count_sessions_error(collection) {
  if (collection === oneglobals('COLLECTION_SESSIONS')) {
    return null;
    //throw new Error(`no count available for ${collection}`);
  }
  else {
    throw new Error(
      `bad collection name: ${collection} instead of ${oneglobals('COLLECTION_SESSIONS')}`,
    );
  }
}

export default {
  start,
  count_sessions_zero,
  count_sessions_error,
};
