// Appel Look4
"use strict";

// EX :
// https://wxs.ign.fr/calcul/look4/user/search?indices=locating&method=fuzzy&match[fulltext]=73%20av%20de%20paris%20saint-mand%C3%A9
//

const querystring = require('querystring');
const https_requests = require("../backends/http/https_requests.js");

const hostname = "wxs.ign.fr";
const path = "/calcul/look4/user/search";


function geocode(searchString, callback) {
    //const search = '73 avenue de Paris Saint-Mandé';
    const encodedSearch = querystring.escape(searchString);

    let basePathUrl = path;
        basePathUrl    += '?indices=locating&method=fuzzy';
        basePathUrl    += `&match[fulltext]=${encodedSearch}`;

    //GET
    let getrecherche = new https_requests.GetHttps(hostname, basePathUrl);
    getrecherche.getJSON(callback);
}

module.exports = { geocode } ;
