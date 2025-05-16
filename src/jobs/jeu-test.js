import fs from 'fs';
import fetch, { Headers } from 'node-fetch';
import { HttpsProxyAgent } from 'https-proxy-agent';
import https from 'https';
import http from 'http';
import util from 'util';

import oneglobals from '../utils/oneglobals.js';
import onelogs from '../utils/onelogs.js';

async function init() {
  oneglobals.setConfigFromEnv('LOG_LEVEL', 'log_level', 'optional', 'debug');
  onelogs.setLogLevel(oneglobals.get('LOG_LEVEL'));
  oneglobals.setConfigFromEnv('API_ENDPOINT', 'url', 'optional', 'http://127.0.0.1:3000');
  oneglobals.setConfigFromEnv('API_STATIC_ENDPOINT', 'url', 'optional', 'http://127.0.0.1:3000/api/v1');
  oneglobals.setConfigFromEnv('API_PORT', 'port', 'optional', 3000);
  oneglobals.setConfigFromEnv('API_BASE_URL', 'path', 'optional', '/api/v1');
  oneglobals.setConfigFromEnv('API_USE_SSL', 'boolean', 'optional', 'false');
  oneglobals.setConfigFromEnv('ADMIN_API_ID', 'alphanumeric', 'mandatory');
  oneglobals.setConfigFromEnv('ADMIN_API_KEY', 'base64', 'mandatory');
  oneglobals.setConfigFromEnv('ADMIN_API_MAIL', 'email', 'mandatory');
  oneglobals.setConfigFromEnv('HTTPS_PROXY', 'url', 'optional', '');
  oneglobals.setConfigFromEnv('POPULATES_KINGPINS_PATH', 'path', 'optional', './');

  onelogs.msg('verbose', 'import kingpins...');
  const kingpinsDataString = fs.readFileSync(oneglobals.get('POPULATES_KINGPINS_PATH'));
  const kingpinsData = JSON.parse(kingpinsDataString);
  onelogs.msg('verbose', `number of captchas found : ${kingpinsData.captchas.length}`);

  const headersInfo = {
    'Content-Type': 'application/json',
    'x-app-id': oneglobals.get('ADMIN_API_ID'),
    'x-api-key': oneglobals.get('ADMIN_API_KEY'),
  };
  const headers = new Headers(headersInfo);

  let agent = null;
  if (oneglobals.get('HTTPS_PROXY') != '') {
    onelogs.msg('debug', 'transport proxy HTTPS');
    agent = new HttpsProxyAgent(oneglobals.get('HTTPS_PROXY'));
  }
  else if (oneglobals.get('API_USE_SSL') === 'true') {
    onelogs.msg('debug', 'transport HTTPS');
    agent = new https.Agent({ keepAlive: true });
  }
  else {
    onelogs.msg('debug', 'transport HTTP');
    agent = new http.Agent({ keepAlive: true });
  }

  for (const elem of kingpinsData.captchas) {
    onelogs.msg('debug', `importing ${util.inspect(elem)}`);
    const url = `${oneglobals.get('API_ENDPOINT')}${oneglobals.get('API_BASE_URL')}/admin/kingpin`;
    onelogs.msg('debug', `importing ${util.inspect(url)}`);
    const response = await fetch(url, {
      method: 'post',
      body: JSON.stringify(elem),
      headers: headers,
      agent: agent,
    });
    onelogs.msg('debug', util.inspect(response));
    if (!response.ok) {
      onelogs.msg('verbose', `response error on ${elem.id}: ${response.statusText}`);
    }
    else {
      onelogs.msg('verbose', `${elem.id} imported`);
    }
  }
}

init();
