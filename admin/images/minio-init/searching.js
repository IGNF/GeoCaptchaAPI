"use strict";

// tiles
const tile_matrix = {
  tilematrixID: 15,
  topleft: {
    x: -20037508.3427892476320267,
    y: 20037508.3427892476320267
  },
  dimpixel: 4.7773142678,
  dimtuile: 256
};

// context
const context_matrix = {
  tilematrixID: 14,
  topleft: {
    x: -20037508.3427892476320267,
    y: 20037508.3427892476320267
  },
  dimpixel: 9.5546285356,
  dimtuile: 256
};

// WMTS service
const hostname = "wxs.ign.fr";
const path = `https://${hostname}/decouverte/geoportail/wmts`;



// jeux tests (coordinates == EPSG:3857)
const toponymes = [
    { "toponyme": "Nantes",         coord: {"x": -172797.54, "y":  5977640    }},
    { "toponyme": "Maubeuge",       coord: {"x":  441668.18, "y":  6494939.89 }},
    { "toponyme": "Lamballe",       coord: {"x": -280220.56, "y":  6185180.52 }},
    { "toponyme": "Nancy",          coord: {"x":  688330.94, "y":  6222536.66 }},
    { "toponyme": "Combs-la-ville", coord: {"x":  284747.90, "y":  6218312.26 }}
];


toponymes.forEach(setTiles);


function setTiles(value, index, array) {
  //console.log('Traitement de ' + value.toponyme);  
  let tile_position    = get_tile_reference(value.coord, tile_matrix);
  //console.log(JSON.stringify(tile_position));
  let context_position = get_tile_reference(value.coord, context_matrix);
  //console.log(JSON.stringify(context_position));
  
  
  console.log(mk_curl(`${value.toponyme}-01.png`, tile_position, tile_matrix));
  console.log(mk_curl(`${value.toponyme}-02.png`, { tileColID: tile_position.tileColID + 1, tileRowID: tile_position.tileRowID     }, tile_matrix)); 
  console.log(mk_curl(`${value.toponyme}-03.png`, { tileColID: tile_position.tileColID    , tileRowID: tile_position.tileRowID + 1 }, tile_matrix));
  console.log(mk_curl(`${value.toponyme}-04.png`, { tileColID: tile_position.tileColID + 1, tileRowID: tile_position.tileRowID + 1 }, tile_matrix));
  
  console.log(mk_curl(`${value.toponyme}-context.png`, context_position, context_matrix));
  
}



function get_tile_reference(coord, matrix) {
    let tileColID = Math.trunc( ( coord.x   - matrix.topleft.x ) / ( matrix.dimtuile * matrix.dimpixel ) );
    let tileRowID = Math.trunc( ( matrix.topleft.y -   coord.y ) / ( matrix.dimtuile * matrix.dimpixel ) );
  
    return { tileColID: tileColID, tileRowID: tileRowID };
}


function mk_curl(filename, position, matrix) {

  let basePathUrl  = path;
      basePathUrl += `?layer=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2`;
      basePathUrl += '&style=normal';
      basePathUrl += '&tilematrixset=PM';
      basePathUrl += '&Service=WMTS';
      basePathUrl += '&Request=GetTile';
      basePathUrl += '&Version=1.0.0';
      basePathUrl += '&Format=image/png';
      basePathUrl += `&TileMatrix=${matrix.tilematrixID}`;
      basePathUrl += `&TileCol=${position.tileColID}`;
      basePathUrl += `&TileRow=${position.tileRowID}`;

  let curl_command = `curl -o ${filename} \
       '${basePathUrl}' \
       --compressed`;


  return curl_command;

}
