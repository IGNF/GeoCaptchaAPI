import request from 'supertest';
import { exit } from 'process';

import app from '../src/app.js';
import onelogs from '../src/utils/onelogs.js';
import oneglobals from '../src/utils/oneglobals.js';

const currentLogLevel = onelogs.getLogLevel();
onelogs.setLogLevel('debug');
onelogs.msg('debug', 'TEST SUITE : initialization');

let mock = false;
if (oneglobals('TEST_MOCK') === 'true') {
  onelogs.msg('debug', 'TEST SUITE : backends will be stubbed');
  mock = true;
}

let endpoint = null;
if (oneglobals('TEST_API') === 'expressjs') {
  onelogs.msg('debug', 'TEST SUITE : local Endpoint (ExpressJS is instancied)');
  endpoint = request(app);
  internal_tests = true;
}
else if (oneglobals('TEST_API') === 'remote') {
  const TEST_URL = `${oneglobals('TEST_ENDPOINT')}`;
  onelogs.msg('debug', `TEST SUITE : remote Endpoint (${TEST_URL}) used`);
  endpoint = request(TEST_URL);
}
else {
  onelogs.msg('error', 'error, no TEST_API env available');
  exit(1);
}

let base_path = '';
if (process.env.TEST_BASE_URL !== '') {
  onelogs.msg('debug', `TEST SUITE : base path (${process.env.TEST_BASE_URL})`);
  base_path = process.env.TEST_BASE_URL;
}
else onelogs.msg('debug', 'TEST SUITE : no base path');

let base_path = '';
if (oneglobals('TEST_BASE_URL') !== '') {
  onelogs.msg(
    'debug',
    `TEST SUITE : base path (${oneglobals('TEST_BASE_URL')})`,
  );
  base_path = oneglobals('TEST_BASE_URL');
}
else onelogs.msg('debug', 'TEST SUITE : no base path');

let proxy = '';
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

function is_backends_mocked() {
  return mock;
}

onelogs.setLogLevel(currentLogLevel);

export default { endpoint, base_path, proxy, is_backends_mocked };
