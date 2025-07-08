import fs from 'fs';
import fetch, { Headers } from 'node-fetch';
import { HttpsProxyAgent } from 'https-proxy-agent';
import https from 'https';
import http from 'http';
import util from 'util';

import oneglobals from '../utils/oneglobals.js';
import onelogs from '../utils/onelogs.js';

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
  oneglobals.setConfigFromEnv('ADMIN_API_MAIL', 'email', 'mandatory');
  oneglobals.setConfigFromEnv('HTTPS_PROXY', 'url', 'optional', '');
  oneglobals.setConfigFromEnv('CUSERS_PATH', 'path', 'optional', '/home/node/app/cusers.json');
  oneglobals.setConfigFromEnv('KINGPINS_PATH', 'path', 'optional', '/home/node/app/kingpins.json');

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

  onelogs.msg('info', { msg: `import cusers  from ${oneglobals.get('CUSERS_PATH')}` });
  const cusersDataString = fs.readFileSync(oneglobals.get('CUSERS_PATH'));
  const cusersData = JSON.parse(cusersDataString);
  onelogs.msg('info', { msg: `number of cusers to import : ${cusersData.users.length}` });

  for (const elem of cusersData.users) {
    onelogs.msg('debug', { msg: `importing ${util.inspect(elem)}` });
    const url = `${oneglobals.get('API_ENDPOINT')}${oneglobals.get('API_BASE_URL')}/admin/cuser`;
    onelogs.msg('debug', { msg: `importing ${util.inspect(url)}` });
    const response = await fetch(url, {
      method: 'post',
      body: JSON.stringify(elem),
      headers: headers,
      agent: agent,
    });
    onelogs.msg('debug', { msg: util.inspect(response) });
    if (!response.ok) {
      onelogs.msg('info', { msg: `response error on ${elem.id}: ${response.statusText}` });
    }
    else {
      //write credential in a file
      const responseData = await response.json();
      onelogs.msg('info', { msg: util.inspect(responseData.cuser) });
      try {
        await fs.appendFileSync('/tmp/credentials.json', JSON.stringify(responseData.cuser) + '\n');
      }
      catch (e) {
        onelogs.msg('debug', util.inspect(e));
        onelogs.msg('error', 'Error when writing credentials to file');
      }
    }
  }

  onelogs.msg('info', { msg: `import kingpins... from ${oneglobals.get('KINGPINS_PATH')}` });
  const kingpinsDataString = fs.readFileSync(oneglobals.get('KINGPINS_PATH'));
  const kingpinsData = JSON.parse(kingpinsDataString);
  onelogs.msg('info', { msg: `number of captchas to import : ${kingpinsData.captchas.length}` });

  for (const elem of kingpinsData.captchas) {
    onelogs.msg('debug', { msg: `importing ${util.inspect(elem)}` });
    const url = `${oneglobals.get('API_ENDPOINT')}${oneglobals.get('API_BASE_URL')}/admin/kingpin`;
    onelogs.msg('debug', { msg: `importing ${util.inspect(url)}` });
    const response = await fetch(url, {
      method: 'post',
      body: JSON.stringify(elem),
      headers: headers,
      agent: agent,
    });
    onelogs.msg('debug', { msg: util.inspect(response) });
    if (!response.ok) {
      onelogs.msg('info', { msg: `response error on ${elem.id}: ${response.statusText}` });
    }
    else {
      onelogs.msg('info', { msg: `${elem.id} imported` });
    }
  }
}

init();
