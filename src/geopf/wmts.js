// appels Géoportail / WMTS

// Reference :
// https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0
// &LAYER={Couche} => GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2
// &STYLE=normal
// &FORMAT=image/png
// &TILEMATRIXSET=PM
// &TILEMATRIX={TileMatrix} => 17
// &TILEROW={TileRow}
// &TILECOL={TileCol}

//  Nantes :
//  - latitude: 47.218304
//  - longitude: -1.554308

//  transformations:
//            EPSG 4326 (WGS84) <=> EPSG:2154 (RGF93 v1 / Lambert 93)
//  [-1.554329723,47.218402166] <=> [-173024.77509591146,5977779.922329506]

//            EPSG 4326 (WGS84) <=> EPSG:3857 WGS 84 / Pseudo-Mercator
//  [-1.554329723,47.218402166] <=> [355522.68235231173,6689726.526291472]
import fetch from 'node-fetch';
import util from 'util';
import { HttpsProxyAgent } from 'https-proxy-agent';
import onelogs from '../utils/onelogs.js';
import Coordinates from './coordinates.js';
import oneglobals from '../utils/oneglobals.js';
import sharp from 'sharp';

const refTileMatrix = [
  {
    id: 15,
    resolution: 4.7773142678,
    x0: -20037508.3427891992032528,
    y0: 20037508.3427891992032528,
  },
  {
    id: 16,
    resolution: 2.3886571339,
    x0: -20037508.3427891992032528,
    y0: 20037508.3427891992032528,
  },
  {
    id: 17,
    resolution: 1.194328567,
    x0: -20037508.3427891992032528,
    y0: 20037508.3427891992032528,
  },
  {
    id: 18,
    resolution: 0.5971642835,
    x0: -20037508.3427891992032528,
    y0: 20037508.3427891992032528,
  },
];

const refImageFormat = {
  'ORTHOIMAGERY.ORTHOPHOTOS':'image/jpeg',
  'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2': 'image/png',
  'GEOGRAPHICALGRIDSYSTEMS.MAPS.SCAN25TOUR': 'image/jpeg',
};

const refBaseUrl = {
  'ORTHOIMAGERY.ORTHOPHOTOS':'https://data.geopf.fr/wmts',
  'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2': 'https://data.geopf.fr/wmts',
  'GEOGRAPHICALGRIDSYSTEMS.MAPS.SCAN25TOUR': 'https://data.geopf.fr/private/wmts',
};

const refKeyParam = {
  'ORTHOIMAGERY.ORTHOPHOTOS':'',
  'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2': '',
  'GEOGRAPHICALGRIDSYSTEMS.MAPS.SCAN25TOUR': 'apikey=ign_scan_ws&',
};

const basePath =
  'SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&STYLE=normal&TILEMATRIXSET=PM';
  'SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&STYLE=normal&TILEMATRIXSET=PM';

function getCR(tileMatrix, coord) {
  onelogs.msg('debug', 'function WMTS / getCR (coord Lon/Lat => tile Col/Row)');

  if ([15, 16, 17, 18].includes(tileMatrix) && coord instanceof Coordinates) {
    onelogs.msg('debug', `FROM : Coord: [${coord.get()}]`);
    let infos = null;
    for (let i = 0; i < refTileMatrix.length; i += 1) {
      const l = refTileMatrix[i];
      onelogs.msg('debug', l);
      if (l.id === tileMatrix) {
        infos = l;
        onelogs.msg('debug', `tileMatrix founded : ${util.inspect(infos)}`);
        break;
      }
    }
    if (infos !== null) {
      const c = coord.transformFromEPSG4326ToEPSG3857();
      const tileCol = Math.round(
        (c.get()[0] - infos.x0) / (256 * infos.resolution),
      );
      const tileRow = Math.round(
        (infos.y0 - c.get()[1]) / (256 * infos.resolution),
      );
      onelogs.msg('debug', `TO Tile: [${tileCol}, ${tileRow}]`);
      return [tileCol, tileRow];
    }
  }

  onelogs.msg(
    'error',
    `Coord error: tileMatrix: ${tileMatrix} / coord: ${util.inspect(coord)}]`,
  );
  return null;
}

async function tile(layer, tileMatrix, tileCol, tileRow) {
  onelogs.msg('debug', 'function: wmts / tile');

  const url = `${refBaseUrl[layer]}?${basePath}&${refKeyParam[layer]}LAYER=${layer}&FORMAT=${refImageFormat[layer]}&TILEMATRIX=${tileMatrix}&TILEROW=${tileRow}&TILECOL=${tileCol}`;
  onelogs.msg('debug', `map url : ${url}`);

  try {
    let response = null;
    if (oneglobals('HTTPS_PROXY') === 'true') {
      response = await fetch(url, {
        agent: new HttpsProxyAgent(oneglobals('HTTPS_PROXY_URL')),
      });
    }
    else {
      response = await fetch(url);
    }

    if (response.status === 200) {
    if (response.status === 200) {
      const data = await response.arrayBuffer();
      return await sharp(data).png({ palette: true }).toBuffer();
    }
    else if (response.status === 404) {
      onelogs.msg('debug', 'no tile available, WMTS responds HTTP code 404');
      return await sharp({
        create: {
          width: oneglobals('TILE_PIXEL_SIZE'),
          height: oneglobals('TILE_PIXEL_SIZE'),
          channels: 4,
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        },
      })
        .png({ palette: true })
        .toBuffer();
    }
    else {
      onelogs.msg('error', `WMTS responds : ${util.inspect(response)}`);
      return null;
    }
    else {
      onelogs.msg('error', `WMTS responds : ${util.inspect(response)}`);
      return null;
    }
  }
  catch (error) {
    onelogs.msg('error', error);
    return null;
  }
}

export default {
  getCR,
  tile,
};
