"use strict";

const mongoose = require('mongoose');
const process = require('process');
require('dotenv').config({ path: '../../dev/.env' });
const fs = require('fs');
const { GeoRaster } = require('../../gpp/georaster.js');


class Challenges {
    
    constructor() {
        // Connection URI
        //const uri = "mongodb://username:password@hostname:port/database?authMechanism=DEFAULT";
        this.connectionString = process.env.MDB_URI;
        mongoose.connect(this.connectionString);
        let mdata = fs.readFileSync(`${process.env.BASE_PATH}/admin/data/${process.env.CHALLENGES_SCHEMA}`, 'utf8');
        mdata = JSON.parse(mdata);
        let schema = new mongoose.Schema(mdata);
        this.model = mongoose.model(process.env.COLLECTION_NAME, schema);
        
    }
    
   
    print(callback) {
        this.model.find(callback);
        
    }
    
    
    async getOne() {
        try {
            const count = await this.model.estimatedDocumentCount();
            const random = Math.floor(Math.random() * count);
            const doc = await this.model.findOne().skip(random);
            let geor = new GeoRaster();
            geor.init(doc);

            return geor;
            
        }
        catch (err) {
            console.log(err);
            return null;
            
        }
        
    }
    
}

module.exports = { Challenges };


