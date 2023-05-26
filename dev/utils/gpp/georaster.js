"use strict";

const process = require('process');
require('dotenv').config({ path: '../dev/.env' });
const util = require('util');
const wmts = require('./wmts.js');
const recherche = require('./recherche.js');
const proj4 = require('proj4');
const fs = require('fs');

const fromProjection = 'EPSG:4326';
const toProjection   = 'EPSG:3857';



let GeoRaster = class {
    
    constructor() {
        this.toponyme = null;
        this.coord = { X : null, Y: null }; // EPSG:3857 à prendre par défaut
        this.ids = [null, null, null, null];
       
    }
    
    
    geocodeETcache(toponyme, cache) {
        this.toponyme = toponyme;
        this.cache = cache;
        let mkcoordsBinded = mkcoords.bind(this);
        recherche.geocode(toponyme, mkcoordsBinded);

    }
    
    init(document) {
        console.log(util.inspect(document, {showHidden: false, depth: null, colors: true}));
        
        try {
            this.toponyme = document.toponyme;
            this.coord.X  = document.coord.X;
            this.coord.Y  = document.coord.Y;
            this.ids      = document.ids;
            
            console.log('objet créé');
            console.log(util.inspect(this, {showHidden: false, depth: null, colors: true}));
            
        }
        catch (err) {
            console.log(err);
            
        }
        
    }
    
    
    print() {
        console.log(util.inspect(this, {showHidden: false, depth: null, colors: true}));
        
    }
    
    
    async save() {
        try {
            //fs.writeFileSync(`${process.env.BASE_PATH}/admin/data/png/${this.toponyme}.png`, this.raster.data());
            
            // TODO récupérer le lien vers le cache (file ou S3)
            //this.cache = `file:///png/${this.toponyme}.png`;
            
            // TODO sauvegarder l'objet dans un défi sur MongoDB
            // les objets sont préenregistrés dans MongoDB pour le moment
            
            console.log(`sauvegarde objet ${this.toponyme} : OK`);
            console.log(util.inspect(this, {showHidden: false, depth: null, colors: true}));
        
        }
        catch (err) {
            console.log(err);
        }
                
    }

};


function mkcoords(err, data) {
        if ( err ) {
            console.log(err);
        }
        else {
            //console.log(util.inspect(data.features[0], {showHidden: false, depth: null, colors: true}));
            let coordTmp = proj4(fromProjection, toProjection, data.features[0].geometry.coordinates);
            this.coord = { X: coordTmp[0], Y: coordTmp[1] };
            
            this.tilerefs = [];
            this.tilerefs.push(wmts.get_tile_reference(this.coord));
            this.tilerefs.push({ tileColID: this.tilerefs[0].tileColID + 1, tileRowID: this.tilerefs[0].tileRowID     }); 
            this.tilerefs.push({ tileColID: this.tilerefs[0].tileColID    , tileRowID: this.tilerefs[0].tileRowID + 1 });
            this.tilerefs.push({ tileColID: this.tilerefs[0].tileColID + 1, tileRowID: this.tilerefs[0].tileRowID + 1 });
            
            let mkcacheBinded = mkcache.bind(this);
            wmts.set_cache(`${this.toponyme}-01`, this.tilerefs[0], mkcacheBinded);
            wmts.set_cache(`${this.toponyme}-02`, this.tilerefs[1], mkcacheBinded);
            wmts.set_cache(`${this.toponyme}-03`, this.tilerefs[2], mkcacheBinded);
            wmts.set_cache(`${this.toponyme}-04`, this.tilerefs[3], mkcacheBinded);
            
            console.log(`lancement des 4 geocodes pour ${this.toponyme} : OK`);
        }
    }


// data.id => ID
// data.buffer => buffer de l'image...
function mkcache(err,data) {
        if ( err ) {
            console.log(err);
            this.cache = null;
        }
        else {
            //console.log(util.inspect(data, {showHidden: false, depth: null, colors: true}));
            this.cache.saveImage(data.id, data.buffer, (err, id) => {
                if ( err ) { console.log(err); }
                else {
                    console.log(`recherche de cache pour ${data.id} : OK`);        
                }
            }); 
            
            //this.save(); // écriture / modification dans MongoDB / challenges
        }
    }

    

module.exports = { GeoRaster };

