// Appel Geocodage
// Reference : https://data.geopf.fr/geocodage/search?q=Mairie%20de%20Fontainebleau&index=poi&limit=10&returntruegeometry=false'
//

/*
  response :
  {
    "type": "FeatureCollection",
    "features": [
      {
        "type": "Feature",
        "geometry": {
          "type": "Point",
          "coordinates": [
            2.701636,
            48.404713
          ]
        },
        "properties": {
          "name": [
            "Mairie de Fontainebleau"
          ],
          "toponym": "Mairie de Fontainebleau",
          "category": [
            "mairie",
            "zone d'activité ou d'intérêt"
          ],
          "postcode": [
            "77300"
          ],
          "citycode": [
            "77186",
            "77"
          ],
          "city": [
            "Fontainebleau"
          ],
          "extrafields": {
            "cleabs": "SURFACTI0000000001730019"
          },
          "classification": 9,
          "territory": "METROPOLE",
          "score": 0.8363636363636363,
          "_type": "poi"
        }
      }
    ]
  }
*/
/*import fetch from 'node-fetch';
import util from 'util';

import onelogs from '../utils/onelogs.js';
import oneglobals from '../utils/oneglobals.js';
import Coordinates from './coordinates.js';
import { HttpsProxyAgent } from 'https-proxy-agent';

const baseUrl = 'https://data.geopf.fr/geocodage/search';
const basePath = 'index=poi&limit=10&returntruegeometry=false';

async function search(name) {
  onelogs.msg('debug', `geocoding => ${name}`);
  const url = `${baseUrl}?${basePath}&q=${name}`;
  onelogs.msg('debug', url);

  try {
    let response = null;
    if (oneglobals.get('HTTPS_PROXY_USED') === 'true') {
      response = await fetch(url, {
        agent: new HttpsProxyAgent(oneglobals.get('HTTPS_PROXY_URL')),
      });
    }
    else {
      response = await fetch(url);
    }

    if (response.ok) {
      const data = await response.json();
      if (
        data.type === 'FeatureCollection' &&
        data.features.length > 0 &&
        data.features[0].geometry.type === 'Point'
      ) {
        onelogs.msg(
          'debug',
          `Coordinates founded => ${util.inspect(data.features[0].geometry)}`,
        );
        const coord = data.features[0].geometry.coordinates;
        if (Array.isArray(coord) && coord.length === 2) {
          return new Coordinates(coord[0], coord[1]);
        }
      }
    }

    onelogs.msg('error', 'no return from geocoding service');
    onelogs.msg('error', response.status);
    return null;
  }
  catch (error) {
    onelogs.msg('error', error);
    return null;
  }
}

export default { search };*/
