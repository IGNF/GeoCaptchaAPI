import dotenv from 'dotenv';
import process from 'process';
import fs from 'fs';
import fetch from 'node-fetch';
import { HttpsProxyAgent } from 'https-proxy-agent';
import util from 'util';

import mdb from '../../src/backend/mdb-gw.js';
import onelogs from '../../src/utils/onelogs.js';

dotenv.config();
onelogs.msg('debug', util.inspect(process.env));

async function init() {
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
      for (const elem of captchasData.captchas) {
        onelogs.msg('debug', `importing ${util.inspect(elem)}`);
        const url = `${process.env.API_ENDPOINT}/${process.env.API_BASE_URL}/admin/captcha`;
        const headers = {
          'Content-Type': 'application/json',
          'X-APP-ID': appId,
          'X-API-KEY': appKey,
        };

        let response = null;
        if (process.env.HTTPS_PROXY === 'true') {
          response = await fetch(url, {
            method: 'post',
            body: JSON.stringify(elem),
            headers: headers,
            agent: new HttpsProxyAgent(process.env.HTTPS_PROXY_URL),
          });
        }
        else {
          response = await fetch(url, {
            method: 'post',
            body: JSON.stringify(elem),
            headers: headers,
          });
        }

        if (!response.ok) {
          onelogs.msg(
            'verbose',
            `response error on ${elem.name}: ${response.statusText}`,
          );
        }
        else {
          onelogs.msg('verbose', `${elem.name} imported`);
        }
      }
    }
  }
  catch (err) {
    onelogs.msg('error', err.message);
  }
}

init();
