"use strict";

class Cache {
    constructor() {
        this.backend = null;
    }
    
    getBackend() {
        return this.backend;
    }
    
    // buffer == png
    // return URI
    saveImage(id, buffer) {
        console.log('Appel de Cache.saveImage sur classe virtuelle');
        return null;
    }
    
    // URI de l'image
    // renvoie le buffer
    getImage(URI) {
        console.log('Appel de Cache.getImage sur classe virtuelle');
        return null;
    }
    
}


class CacheFS extends Cache {
    constructor(directory) {
        super('FS');
        this.directory = directory;
    }

    saveImage(buffer) {
        console.log('Appel de Cache.saveImage sur classe CacheFS');
        return null;
    }
    
    getImage(URI) {
        console.log('Appel de Cache.getImage sur classe CacheFS');
        return null;
    }

    
}
