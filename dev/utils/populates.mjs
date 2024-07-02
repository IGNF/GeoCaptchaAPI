import dotenv from 'dotenv';
import process from 'process';
import fs from 'fs';
import fetch, { Headers } from 'node-fetch';
import { HttpsProxyAgent } from 'https-proxy-agent';
import https from 'https';
import http from 'http';
import util from 'util';

import mdb from '../../src/backend/mdb-gw.js';
import onelogs from '../../src/utils/onelogs.js';

dotenv.config();
onelogs.msg('debug', util.inspect(process.env));

async function init() {
  let bOk = true;

  try {
    // DB users
    onelogs.msg('verbose', 'deleting existing cusers...');
    await mdb.deleteAllObjects('cusers');

    onelogs.msg('verbose', 'import cusers...');
    let appId = null;
    let appKey = null;

    const cusersDataString = fs.readFileSync('./dev/utils/.cache/.cusers.json');
    const cusersData = JSON.parse(cusersDataString);
    onelogs.msg(
      'verbose',
      `number of cusers found : ${cusersData.users.length}`,
    );
    for (const elem of cusersData.users) {
      onelogs.msg('debug', `importing: ${util.inspect(elem)}`);
      // recherche d'un compte admin pour utiliser les fonctions admin de l'API par la suite
      if (!appId && elem.role === 'admin') {
        appId = elem.appId;
        appKey = elem.appKey;
      }
      const id = await mdb.createObject('cusers', elem);
      onelogs.msg('debug', `id: ${id}`);
    }
    onelogs.msg('verbose', 'cusers imported');

    if (!appId) {
      onelogs.msg('error', 'no admin user found, no captchas inserted');
      bOk = false;
    }
    else {
      // captchas
      onelogs.msg('verbose', 'deleting existing captchas...');
      await mdb.deleteAllObjects('locations');

      onelogs.msg('verbose', 'import captchas...');
      const captchasDataString = fs.readFileSync(
        './dev/utils/.cache/.captchas.json',
      );
      const captchasData = JSON.parse(captchasDataString);
      onelogs.msg(
        'verbose',
        `number of captchas found : ${captchasData.captchas.length}`,
      );

      const headersInfo = {
        'Content-Type': 'application/json',
        'x-app-id': appId,
        'x-api-key': appKey,
      };
      const headers = new Headers(headersInfo);

      let agent = null;
      if (process.env.HTTPS_PROXY === 'true') {
        onelogs.msg('debug', 'transport proxy HTTPS');
        agent = new HttpsProxyAgent(process.env.HTTPS_PROXY_URL);
      }
      else if (process.env.API_USE_SSL === 'true') {
        onelogs.msg('debug', 'transport HTTPS');
        agent = new https.Agent({ keepAlive: true });
      }
      else {
        onelogs.msg('debug', 'transport HTTP');
        agent = new http.Agent({ keepAlive: true });
      }

      for (const elem of captchasData.captchas) {
        onelogs.msg('debug', `importing ${util.inspect(elem)}`);
        const url = `${process.env.API_ENDPOINT}${process.env.API_BASE_URL}/admin/captcha`;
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
          onelogs.msg('verbose', `${elem.name} imported`);
        }
      }
    }
  }
  catch (err) {
    onelogs.msg('error', err.message);
    bOk = false;
  }

  if (bOk) {
    process.exit(0);
  }
  else {
    process.exit(1);
  }
}

init();
