// recherche des adresses et des images
// enregistrements dans /data, en attendant les accès S3 et MDB

const util = require('util');


const georaster = require('../gpp/georaster.js');


//let toponymes = [ "Nantes", "Lamballe", "Maubeuge", "Nancy", "Combs-la-Ville"];
let toponymes = [ "Lamballe" ];
populate(toponymes);


function populate(toponymes) {
    for ( const toponyme of toponymes ) {
        console.log(`traitement de ${toponyme}`);
        geo = new georaster.GeoRaster();
        geo.geocodeETcache(toponyme);
        
    }
    
}
