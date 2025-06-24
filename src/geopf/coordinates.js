/*
  gestion des coordonnées

  ex :

  Nantes :
  - latitude: 47.218304
  - longitude: -1.554308

  BBox de 2 km :
  [latitude - 0,019, longitude - 0,025, latitude + 0,019, longitude + 0,025]

*/
import proj4 from 'proj4';
import util from 'util';
import onelogs from '../utils/onelogs.js';

class Coordinates {
  constructor(x, y) {
    onelogs.msg('debug', { msg: `Coordinates constructor ([${x},${y}]` });
    this.x = parseFloat(x);
    this.y = parseFloat(y);
    onelogs.msg('debug', { msg: `create coord: [${this.x},${this.y}]` });
  }

  get() {
    return [this.x, this.y];
  }

  getRounded(digits) {
    return [parseFloat(this.x.toFixed(digits)), parseFloat(this.y.toFixed(digits))];
  }

  transformFromEPSG4326ToEPSG3857() {
    const fromProjection = 'EPSG:4326';
    const toProjection = 'EPSG:3857';
    const coordIn = this.getRounded(20);
    onelogs.msg('debug', { msg: `transform FROM ${util.inspect(coordIn)}` });
    const coordOut = proj4(fromProjection, toProjection, coordIn);
    onelogs.msg('debug', { msg: `transform TO ${util.inspect(coordOut)}` });
    return new Coordinates(coordOut[0], coordOut[1]);
  }
}

export default Coordinates;
