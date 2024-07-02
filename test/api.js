import process from 'process';
import request from 'supertest-with-proxy';

import app from '../src/app.js';
import onelogs from '../src/utils/onelogs.js';

let endpoint = null;
if (process.env.TEST_API === 'expressjs') {
  endpoint = request(app);
}
else if (process.env.TEST_API === 'remote') {
  const TEST_URL = `${process.env.TEST_ENDPOINT}${process.env.TEST_BASE_URL}`;
  endpoint = request(TEST_URL);
}
else {
  onelogs.setLogLevel('debug');
  onelogs.msg('error', 'error, no TEST_API env available');
  process.exit(1);
}

let proxy = undefined;
if (process.env.TEST_PROXY === 'true') {
  proxy = process.env.TEST_PROXY_URL;
}

export default { endpoint, proxy };
