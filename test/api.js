import request from 'supertest-with-proxy';
import { exit } from 'process';

import app from '../src/app.js';
import onelogs from '../src/utils/onelogs.js';
import oneglobals from '../src/utils/oneglobals.js';

const currentLogLevel = onelogs.getLogLevel();
onelogs.setLogLevel('debug');
onelogs.msg('debug', 'TEST SUITE : initialization');

let internal_tests = false;
let endpoint = null;
if (oneglobals('TEST_API') === 'expressjs') {
  onelogs.msg(
    'debug',
    'TEST SUITE : local Endpoint (ExpressJS is instancied && all tests passed && backends stubbed',
  );
  endpoint = request(app);
  internal_tests = true;
}
else if (oneglobals('TEST_API') === 'remote') {
  const TEST_URL = `${oneglobals('TEST_ENDPOINT')}`;
  onelogs.msg(
    'debug',
    `TEST SUITE : remote Endpoint (${TEST_URL}) used && no internal tests && backends integrad`,
  );
  endpoint = request(TEST_URL);
}
else {
  onelogs.msg('error', 'error, no TEST_API env available');
  exit(1);
}

let base_path = '';
if (oneglobals('TEST_BASE_URL') !== '') {
  onelogs.msg(
    'debug',
    `TEST SUITE : base path (${oneglobals('TEST_BASE_URL')})`,
  );
  base_path = oneglobals('TEST_BASE_URL');
}
else onelogs.msg('debug', 'TEST SUITE : no base path');

let proxy = undefined;
if (oneglobals('TEST_PROXY') === 'true') {
  onelogs.msg('debug', `TEST SUITE : proxy ${oneglobals('TEST_PROXY_URL')}`);
  proxy = oneglobals('TEST_PROXY_URL');
}
else if (oneglobals('TEST_PROXY') === 'false') {
  onelogs.msg('debug', 'TEST SUITE : no proxy');
}
else {
  onelogs.msg('error', 'error, no TEST_PROXY env available');
  exit(1);
}

function is_internal_tests() {
  return internal_tests;
}

onelogs.setLogLevel(currentLogLevel);

export default { endpoint, base_path, proxy, is_internal_tests };
