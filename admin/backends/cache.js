"use strict";

const fs = require('fs');



class Cache {
    constructor() {
        this.backend = null;
    }
    
    getBackend() {
        return this.backend;
    }
    
    // buffer == png
    // return URI
    saveImage(id, buffer, callback) {
        console.log('Appel de Cache.saveImage sur classe virtuelle');
        callback(null);
    }
    
    // URI de l'image
    // renvoie le buffer
    getImage(uri, callback) {
        console.log('Appel de Cache.getImage sur classe virtuelle');
        callback(null);
    }
    
}


class CacheFS extends Cache {
    constructor(directory, extension) {
        super('FS');
        this.directory = directory; // "/data/images/"
        this.extension = extension; // "png"
        
    }
    
    getURI(id) {
        return `${this.directory}${id}.${this.extension}`; 
    }


    saveImage(id, buffer, callback) {
        console.log('Appel de Cache.saveImage sur classe CacheFS');
        
        fs.writeFile(this.getURI(id), buffer, (err) => {
            callback(err, id);
        });
        
    }

    
    getImage(id, callback) {
        console.log('Appel de Cache.getImage sur classe CacheFS');
        
        fs.readFile(this.getURI(id), (err, data) => {
            callback(err, data);
        });
        
    }
    
}


module.exports = {
  Cache  : Cache,
  CacheFS : CacheFS
};


