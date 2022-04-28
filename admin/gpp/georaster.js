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
        this.cache = null;
        
    }
    
    
    geocodeETcache(toponyme) {
        this.toponyme = toponyme;
        let mkcoordsBinded = mkcoords.bind(this);
        recherche.geocode(toponyme, mkcoordsBinded);

    }
    
    init(document) {
        console.log(util.inspect(document, {showHidden: false, depth: null, colors: true}));
        
        try {
            this.toponyme = document.toponyme;
            this.coord.X  = document.coord.X;
            this.coord.Y  = document.coord.Y;
            this.cache    = document.cache;
            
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
                        
            let mkcacheBinded = mkcache.bind(this);
            let filename = `${this.toponyme}.png`;
            wmts.set_cache(filename, this.coord, mkcacheBinded);
            
            console.log(`lancement de geocode pour ${this.toponyme} : OK`);
        }
    }


function mkcache(err,data) {
        if ( err ) {
            console.log(err);
            this.cache = null;
        }
        else {
            //console.log(util.inspect(data, {showHidden: false, depth: null, colors: true}));
            this.cache = data; // URI du cache construite à partir du toponyme et du backend utilisé (file ou S3)
            console.log(`recherche de cache pour ${this.toponyme} : OK`);
            
            this.save(); // écriture / modification dans MongoDB / challenges
        }
    }

    

module.exports = { GeoRaster };

