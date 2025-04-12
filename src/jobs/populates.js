import fs from 'fs';
import fetch, { Headers } from 'node-fetch';
import { HttpsProxyAgent } from 'https-proxy-agent';
import https from 'https';
import http from 'http';
import util from 'util';
import { exit } from 'process';
import { setTimeout } from 'node:timers/promises';

import oneglobals from '../utils/oneglobals.js';
import mdb from '../backend/mdb-gw.js';
import onelogs from '../utils/onelogs.js';

async function init() {
  let bOk = true;

  // wait for Mongo
  while (true) {
    if (mdb.isReady()) break;
    //wait 2s
    await new Promise((r) => setTimeout(r, 2000));
  }

  // TODO : Better try/catch
  // DB users
  onelogs.msg('verbose', 'deleting existing cusers...');
  await mdb.deleteAllObjects(oneglobals.get('COLLECTION_CUSERS'));

  onelogs.msg('verbose', 'import cusers...');
  let appId = null;
  let apiKey = null;

  const cusersDataString = fs.readFileSync(
    oneglobals.get('POPULATES_CUSERS_PATH'),
  );
  const cusersData = JSON.parse(cusersDataString);
  onelogs.msg('verbose', `number of cusers found : ${cusersData.users.length}`);
  for (const elem of cusersData.users) {
    onelogs.msg('debug', `importing: ${util.inspect(elem)}`);
    // recherche d'un compte admin pour utiliser les fonctions admin de l'API par la suite
    if (!appId && elem.role === 'admin') {
      appId = elem.appId;
      apiKey = elem.apiKey;
    }
    const id = await mdb.createObject(
      oneglobals.get('COLLECTION_CUSERS'),
      elem,
    );
    onelogs.msg('debug', `id: ${id}`);
  }
  onelogs.msg('verbose', 'cusers imported');

  if (!appId) {
    onelogs.msg('error', 'no admin user found, no captchas inserted');
    bOk = false;
  }
  else {
    // kingpins
    onelogs.msg('verbose', 'deleting existing kingpins captchas...');
    await mdb.deleteAllObjects(oneglobals.get('COLLECTION_KINGPINS'));

    onelogs.msg('verbose', 'import kingpins...');
    const kingpinsDataString = fs.readFileSync(
      oneglobals.get('POPULATES_KINGPINS_PATH'),
    );
    const kingpinsData = JSON.parse(kingpinsDataString);
    onelogs.msg(
      'verbose',
      `number of captchas found : ${kingpinsData.captchas.length}`,
    );

    const headersInfo = {
      'Content-Type': 'application/json',
      'x-app-id': appId,
      'x-api-key': apiKey,
    };
    const headers = new Headers(headersInfo);

    let agent = null;
    if (oneglobals.get('POPULATES_PROXY') != '') {
      onelogs.msg('debug', 'transport proxy HTTPS');
      agent = new HttpsProxyAgent(oneglobals.get('POPULATES_PROXY'));
    }
    else if (oneglobals.get('API_USE_SSL') === 'true') {
      onelogs.msg('debug', 'transport HTTPS');
      agent = new https.Agent({ keepAlive: true });
    }
    else {
      onelogs.msg('debug', 'transport HTTP');
      agent = new http.Agent({ keepAlive: true });
    }

    //wait for API
    while (true) {
      try {
        const url = `${oneglobals.get('API_ENDPOINT')}${oneglobals.get('API_BASE_URL')}/health`;
        const response = await fetch(url, {
          method: 'get',
          headers: headers,
          agent: agent,
        });

        if (response.status == 200) {
          onelogs.msg(
            'verbose',
            `API is responding on ${url} : ${response.statusText}`,
          );
          break;
        }
        else {
          onelogs.msg(
            'verbose',
            `API not ready on ${url} : ${response.statusText}`,
          );
        }
      }
      catch (err) {
        onelogs.msg('error', `API not ready : ${err.message} `);
      }
      //wait 2s
      await new Promise((r) => setTimeout(r, 2000));
    }

    try {
      for (const elem of kingpinsData.captchas) {
        onelogs.msg('debug', `importing ${util.inspect(elem)}`);
        const url = `${oneglobals.get('API_ENDPOINT')}${oneglobals.get('API_BASE_URL')}/admin/kingpin`;
        const response = await fetch(url, {
          method: 'post',
          body: JSON.stringify(elem),
          headers: headers,
          agent: agent,
        });

        if (!response.ok) {
          onelogs.msg(
            'verbose',
            `response error on ${elem.name}: ${response.statusText}`,
          );
          bOk = false;
        }
        else {
          onelogs.msg('verbose', `${elem.id} imported`);
        }
      }
    }
    catch (err) {
      onelogs.msg('error', err.message);
      bOk = false;
    }
  }

  if (bOk) {
    exit(0);
  }
  else {
    exit(1);
  }
}

init();
