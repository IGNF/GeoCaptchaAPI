import process from 'process';
import request from 'supertest-with-proxy';

import app from '../src/app.js';
import onelogs from '../src/utils/onelogs.js';

const currentLogLevel = onelogs.getLogLevel();
onelogs.setLogLevel('debug');
onelogs.msg('debug', 'TEST SUITE : initialization');

let internal_tests = false;
let endpoint = null;
if (process.env.TEST_API === 'expressjs') {
  onelogs.msg(
    'debug',
    'TEST SUITE : local Endpoint (ExpressJS is instancied && all tests passed',
  );
  endpoint = request(app);
  internal_tests = true;
}
else if (process.env.TEST_API === 'remote') {
  const TEST_URL = `${process.env.TEST_ENDPOINT}`;
  onelogs.msg(
    'debug',
    `TEST SUITE : remote Endpoint (${TEST_URL}) used && no internal tests`,
  );
  endpoint = request(TEST_URL);
}
else {
  onelogs.msg('error', 'error, no TEST_API env available');
  process.exit(1);
}

let base_path = '';
if (process.env.TEST_BASE_URL !== '') {
  onelogs.msg('debug', `TEST SUITE : base path (${process.env.TEST_BASE_URL})`);
  base_path = process.env.TEST_BASE_URL;
}
else onelogs.msg('debug', 'TEST SUITE : no base path');

let proxy = undefined;
if (process.env.TEST_PROXY === 'true') {
  onelogs.msg('debug', `TEST SUITE : proxy ${process.env.TEST_PROXY_URL}`);
  proxy = process.env.TEST_PROXY_URL;
}
else if (process.env.TEST_PROXY === 'false') {
  onelogs.msg('debug', 'TEST SUITE : no proxy');
}
else {
  onelogs.msg('error', 'error, no TEST_PROXY env available');
  process.exit(1);
}

function is_internal_tests() {
  return internal_tests;
}

onelogs.setLogLevel(currentLogLevel);

export default { endpoint, base_path, proxy, is_internal_tests };
