import request from 'supertest';

import app from '../src/app.js';
import onelogs from '../src/utils/onelogs.js';
import oneglobals from '../src/utils/oneglobals.js';

const currentLogLevel = onelogs.getLogLevel();
onelogs.setLogLevel('debug');
onelogs.msg('debug', { msg: 'TEST SUITE : initialization' });
const endpoint = request(app);
const base_path = oneglobals.get('API_ENDPOINT');
onelogs.setLogLevel(currentLogLevel);

export default { endpoint, base_path };
