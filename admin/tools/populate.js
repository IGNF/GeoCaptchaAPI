// recherche des adresses et des images
// enregistrements dans /data, en attendant les accès S3 et MDB


//const fs = require('fs');
//const readline = require('readline');
const recherche = require('../gpp/recherche.js');

let toponymes = [ "Nantes", "Lamballe", "Maubeuge", "Nancy", "Combs-la-Ville"];
toponymes.forEach(geocode);


function geocode(value, index, array) {
    recherche(value, mkcoords);
}


function mkcoords(err, data) {
    if ( err ) {
        console.log(err);
    }
    else {
        console.log([ data.features[0].city, data.features[0].geometry.coordinates]);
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
