// appels Géoportail / WMTS

"use strict";


let https_requests = require("../backends/http/https_requests.js");


/* ************************************** 
 * requête type sur Lamballe :
 * https://wxs.ign.fr/decouverte/geoportail/wmts?
 *      layer=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2
 *     &style=normal
 *     &tilematrixset=PM
 *     &Service=WMTS
 *     &Request=GetTile
 *     &Version=1.0.0
 *     &Format=image/png
 *     &TileMatrix=15
 *     &TileCol=16152
 *     &TileRow=11327
 * *************************************** */

const layerID = "GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2";
const tilematrixID = 15;
const topleft = { X: -20037508.3427892476320267, Y: 20037508.3427892476320267};
const dimpixel = 4.7773142678;
const dimtuile = 256;
const hostname = "wxs.ign.fr";
const path = "/decouverte/geoportail/wmts";


function get_tile_reference(coord) {
    let tileColID = Math.trunc( ( coord.X   - topleft.X ) / ( dimtuile * dimpixel ) );
    let tileRowID = Math.trunc( ( topleft.Y -   coord.Y ) / ( dimtuile * dimpixel ) );
  
    return { tileColID: tileColID, tileRowID: tileRowID };
    
}



function set_cache(id, tileRef, callback) {
    
    let basePathUrl = path;
        basePathUrl    += `?layer=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2`;
        basePathUrl    += '&style=normal';
        basePathUrl    += '&tilematrixset=PM';
        basePathUrl    += '&Service=WMTS';
        basePathUrl    += '&Request=GetTile';
        basePathUrl    += '&Version=1.0.0';
        basePathUrl    += '&Format=image/png';
        basePathUrl    += `&TileMatrix=${tilematrixID}`;
        basePathUrl    += `&TileCol=${tileRef.tileColID}`;
        basePathUrl    += `&TileRow=${tileRef.tileRowID}`;
        
    let getwmts = new https_requests.GetHttps(hostname, basePathUrl);
    getwmts.getBuffer(id, callback);
    
}

module.exports = { set_cache, get_tile_reference };



