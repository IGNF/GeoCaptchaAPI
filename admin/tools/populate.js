// recherche des adresses et des images
// enregistrements dans /data, en attendant les accès S3 et MDB

const util = require('util');
//const fs = require('fs');
//const readline = require('readline');


const georaster = require('../gpp/georaster.js');


let toponymes = [ "Nantes", "Lamballe", "Maubeuge", "Nancy", "Combs-la-Ville"];
populate(toponymes);


function populate(toponymes) {
    for ( const toponyme of toponymes ) {
        console.log(`traitement de ${toponyme}`);
        geo = new georaster.GeoRaster();
        geo.geocodeETcache(toponyme);
        
    }
    
}



/*
const rl = readline.createInterface({
    input: fs.createReadStream('../data/libelles_sample.csv'),
    crlfDelay: Infinity,
    //output: process.stdout,
    terminal: false
});


rl.on('line', (line) => {
    console.log(`traitement de ${line}`);
    '29 Rue Pierre Brossolette Combs-la-Ville'
    setTimeout(()=>{recherche(line, mkcoords)}, 3000);
});
*/
