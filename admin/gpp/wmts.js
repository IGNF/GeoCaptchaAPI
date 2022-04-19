// appels Géoportail / WMTS

"use strict";

let https_requests = require("../tools/https_requests.js");

let layerID = "GEOGRAPHICALGRIDSYSTEMS.MAPS.BDUNI.J1";
let tilematrixID = 16;
let tilecolID = 32310;
let tilerowID = 22655;


const hostname = "wxs.ign.fr";
const path = "/cartes/geoportail/wmts";

//GET
let basePathUrl = path;
    basePathUrl    += '?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0';
    basePathUrl    += `&LAYER=${layerID}`;
    basePathUrl    += `&TILEMATRIXSET=PM`;
    basePathUrl    += `&TILEMATRIX=${tilematrixID}`;
    basePathUrl    += `&TILECOL=${tilecolID}`;
    basePathUrl    += `&TILEROW=${tilerowID}`;
    basePathUrl    += `&STYLE=normal&FORMAT=image/png`;
/*
let getwmts = new https_requests.GetHttps(hostname, basePathUrl);
getwmts.get();
*/

// POST
const postData = JSON.stringify({
    'SERVICE'       : 'WMTS',
    'REQUEST'       : 'GetTile',
    'VERSION'       : '1.0.0',
    'LAYER'         : layerID,
    'TILEMATRIXSET' : 'PM',
    'TILEMATRIX'    : tilematrixID,
    'TILECOL'       : tilecolID,
    'TILEROW'       : tilerowID,
    'STYLE'         : 'normal',
    'FORMAT'        : 'image/png'
});


let postwmts = new https_requests.PostHttps(hostname, path, postData);
postwmts.post();





/*
var Request = require('request');
var Fetch   = require('fetch');

// https://wxs.ign.fr/cartes/geoportail/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.MAPS.BDUNI.J1&TILEMATRIXSET=PM&TILEMATRIX=16&TILECOL=32310&TILEROW=22655&STYLE=normal&FORMAT=image/png
const baseUrl = "https://wxs.ign.fr/cartes/geoportail/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0";

function setUrl(layerID, tilematrixID, tilecolID, tilerowID) {
    let url = baseUrl;
    url    += "&LAYER=${layerID)";
    url    += "&TILEMATRIXSET=PM";
    url    += "&TILEMATRIX=${tilematrixID}";
    url    += "&TILECOL=${tilecolID}";
    url    += "&TILEROW=${tilerowID}";
    url    += "&STYLE=normal&FORMAT=image/png";

    return url;
}

let url = setUrl(layerID, tilematrixID, tilecolID, tilerowID);

var request = new Request(url);

fetch(request)
    .then(function(response) { return response.text();})
    .then(function(text)     { console.log(text.substring(0, 30)); });

*/
