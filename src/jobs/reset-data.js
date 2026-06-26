import fetch, { Headers } from 'node-fetch';
import { HttpsProxyAgent } from 'https-proxy-agent';
import https from 'https';
import http from 'http';
import util from 'util';
import oneglobals from '../utils/oneglobals.js';
import onelogs from '../utils/onelogs.js';

// eslint-disable-next-line no-undef
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function init() {
  oneglobals.setConfigFromEnv('LOG_LEVEL', 'log_level', 'optional', 'debug');
  onelogs.setLogLevel(oneglobals.get('LOG_LEVEL'));
  oneglobals.setConfigFromEnv('API_ENDPOINT', 'url', 'optional', 'http://127.0.0.1:3000');
  oneglobals.setConfigFromEnv('API_BASE_URL', 'path', 'optional', '/api/v1');
  oneglobals.setConfigFromEnv('ADMIN_API_ID', 'alphanumeric', 'mandatory');
  oneglobals.setConfigFromEnv('ADMIN_API_KEY', 'base64', 'mandatory');
  oneglobals.setConfigFromEnv('HTTPS_PROXY', 'url', 'optional', '');
  oneglobals.setConfigFromEnv('CUSERS_PATH', 'path', 'optional', '/home/node/app/cusers.json');
  oneglobals.setConfigFromEnv('KINGPINS_PATH', 'path', 'optional', '/home/node/app/kingpins.json');
  oneglobals.setConfigGlobals('MAX_CONCURRENT', 20);

  const headersInfo = {
    'Content-Type': 'application/json',
    'x-app-id': oneglobals.get('ADMIN_API_ID'),
    'x-api-key': oneglobals.get('ADMIN_API_KEY'),
  };
  const headers = new Headers(headersInfo);
  let agent = null;
  if (oneglobals.get('API_ENDPOINT') == 'http://api:3000') {
    onelogs.msg('debug', 'transport HTTP direct');
    agent = new http.Agent({ keepAlive: true });
  }
  else if (oneglobals.get('HTTPS_PROXY') != '') {
    onelogs.msg('debug', 'transport proxy HTTPS');
    agent = new HttpsProxyAgent(oneglobals.get('HTTPS_PROXY'));
  }
  else if (oneglobals.get('API_ENDPOINT').startsWith('https')) {
    onelogs.msg('debug', 'transport HTTPS');
    agent = new https.Agent({ keepAlive: true });
  }
  else {
    onelogs.msg('debug', 'transport HTTP');
    agent = new http.Agent({ keepAlive: true });
  }

  // reset cusers
  await resetData(headers, agent, '/admin/cuser', 'cusers', 'appId', (user) => user.appId !== 'admin');
  // reset sessions
  await resetData(headers, agent, '/admin/session', 'sessions', '_id');
  // reset kingpins
  await resetData(headers, agent, '/admin/kingpin', 'kingpin', 'name');
  // reset quizzes
  // ???
}

async function resetData(headers, agent, path, type, key, filter) {
  let firstObject = 1;
  let keepGoing = true;

  while (keepGoing) {
    const url = `${oneglobals.get('API_ENDPOINT')}${oneglobals.get('API_BASE_URL')}${path}?firstObject=${firstObject}&nbObjects=${oneglobals.get('MAX_CONCURRENT')}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: headers,
      agent: agent,
    });
    const data = await response.json();

    //fonction de filtrage
    const objectToDelete = filter ? (data[type] || []).filter(filter) : data[type];

    if (objectToDelete.length === 0) {
      onelogs.msg('info', `Aucun Objet de type ${type} à supprimer sur la page à partir de ${firstObject}`);
    }
    else {
      onelogs.msg('info', `Suppression de ${objectToDelete.length} objets ${type} (page à partir de ${firstObject})`);

      await Promise.all(
        objectToDelete.map((object) => {
          let objKey = object[key];
          return fetch(`${oneglobals.get('API_ENDPOINT')}${oneglobals.get('API_BASE_URL')}${path}/${objKey}`, {
            method: 'DELETE',
            headers: headers,
            agent: agent,
          })
            .then((res) => {
              onelogs.msg('debug', util.inspect(res));
              if (!res.ok) {
                throw new Error(`Échec suppression ${object[key]} : ${res.status}`);
              }
              onelogs.msg('info', `Objet ${type} Supprimé : ${object[key]}`);
            })
            .catch((err) => {
              onelogs.msg('error', `Erreur pour ${object[key]} : ${err.message}`);
            });
        }),
      );
    }

    // Attente 200ms avant la prochaine page
    await sleep(200);

    // Fin de pagination si on a reçu moins d'objets que demandé
    // Attention, boucle sans fin si la suppression ne fonctionne pas !!!
    if (data.nbObjects < oneglobals.get('MAX_CONCURRENT')) {
      keepGoing = false;
    }
  }
}

init();
