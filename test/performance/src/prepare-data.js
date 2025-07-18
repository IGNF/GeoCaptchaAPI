import fs from 'fs';
import crypto from 'crypto';
import fetch, { Headers } from 'node-fetch';
import https from 'https';
import { HttpsProxyAgent } from 'https-proxy-agent';
import http from 'http';
import util from 'util';

import oneglobals from '../../../src/utils/oneglobals.js';
import onelogs from '../../../src/utils/onelogs.js';
import { exit } from 'process';

async function init() {
  onelogs.msg('info', { function: 'jeu-test / init' });
  oneglobals.setConfigFromEnv('LOG_LEVEL', 'log_level', 'optional', 'debug');
  onelogs.setLogLevel(oneglobals.get('LOG_LEVEL'));
  oneglobals.setConfigFromEnv('API_ENDPOINT', 'url', 'optional', 'http://127.0.0.1:3000');
  oneglobals.setConfigFromEnv('API_STATIC_ENDPOINT', 'url', 'optional', 'http://127.0.0.1:3000/api/v1');
  oneglobals.setConfigFromEnv('NODE_PORT', 'port', 'optional', 3000);
  oneglobals.setConfigFromEnv('API_BASE_URL', 'path', 'optional', '/api/v1');
  oneglobals.setConfigFromEnv('ADMIN_API_ID', 'alphanumeric', 'mandatory');
  oneglobals.setConfigFromEnv('ADMIN_API_KEY', 'base64', 'mandatory');
  oneglobals.setConfigFromEnv('NB_CUSERS', 'int', 'optional', 5);
  oneglobals.setConfigFromEnv('HTTPS_PROXY', 'url', 'optional', '');

  const headersInfo = {
    'Content-Type': 'application/json',
    'x-app-id': oneglobals.get('ADMIN_API_ID'),
    'x-api-key': oneglobals.get('ADMIN_API_KEY'),
  };
  const headers = new Headers(headersInfo);
  let agent = null;
  if (oneglobals.get('API_ENDPOINT') == 'http://api:3000') {
    onelogs.msg('debug', { msg: 'transport HTTP direct' });
    agent = new http.Agent({ keepAlive: true });
  }
  else if (oneglobals.get('HTTPS_PROXY') != '') {
    onelogs.msg('debug', { msg: 'transport proxy HTTPS' });
    agent = new HttpsProxyAgent(oneglobals.get('HTTPS_PROXY'));
  }
  else if (oneglobals.get('API_ENDPOINT').startsWith('https')) {
    onelogs.msg('debug', { msg: 'transport HTTPS' });
    agent = new https.Agent({ keepAlive: true });
  }
  else {
    onelogs.msg('debug', { msg: 'transport HTTP' });
    agent = new http.Agent({ keepAlive: true });
  }

  const cusers = [];
  for (let c = 1; c < oneglobals.get('NB_CUSERS'); c++) {
    onelogs.msg('debug', { msg: `generate cuser #${c}` });
    const url = `${oneglobals.get('API_ENDPOINT')}${oneglobals.get('API_BASE_URL')}/admin/cuser`;
    const hash = crypto.randomBytes(20).toString('hex');
    const cuser = {
      appId: `app-client-${hash}`,
      referer: `https://application-client-${hash}.eu/`,
      email: `support@application-client-${hash}.eu`,
      role: 'private',
    };
    onelogs.msg('debug', { url, cuser, headersInfo });
    const response = await fetch(url, {
      method: 'post',
      body: JSON.stringify(cuser),
      headers,
      agent: agent,
    });
    onelogs.msg('debug', { msg: util.inspect(response) });
    if (!response.ok) {
      onelogs.msg('info', { msg: `response error: ${response.statusText}` });
      exit(1);
    }
    else {
      const body = await response.json();
      onelogs.msg('debug', { ...body.cuser });
      cusers.push(body.cuser);
    }
  }

  try {
    fs.writeFileSync('test/performance/resources/cusers.json', JSON.stringify(cusers));
  }
  catch (e) {
    onelogs.msg('debug', util.inspect(e));
    onelogs.msg('error', 'Error when writing credentials to file');
  }
}

init();
