"use strict";

const process = require('process');
require('dotenv').config({ path: '../dev/.env' });
const { Cache, CacheFS } = require('../backends/cache.js');


main();


function main() {

    let cachefs = new CacheFS(`${process.env.BASE_PATH}/admin/data/png/`, 'png');
    cachefs.getImage('Nantes', cbRead);
    
    console.log('programme terminé');

}


function cbRead(err, data) {
    if (err) throw err;

    console.log('buffer récupéré');
        
    let cachefs = new CacheFS(`${process.env.BASE_PATH}/admin/data/png/`, 'png');
    cachefs.saveImage('Nantes2', data, cbWrite);
        
}


function cbWrite(err, id) {
    if (err) throw err;

    console.log(`${id} écrit`);
     
}

