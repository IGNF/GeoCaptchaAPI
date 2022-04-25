// MongoDB backend
"use strict";

const util = require('util');
const mongoose = require('mongoose');
const { GeoRaster } = require('../../gpp/georaster.js');
const challenges = require('./challenges.js');


let Mdb = class {
    
    constructor(connectionString) {
        // Connection URI
        //const uri = "mongodb://username:password@hostname:port/database?authMechanism=DEFAULT";
        this.connectionString = connectionString;
        
    }
    
    async connect() {
        await mongoose.connect(this.connectionString, {useNewUrlParser: true, useUnifiedTopology: true});
    }
        
    printChallenges(callback) {
        challenges.find(callback);
    }
    
    
    async getOne(collectionName) {
        try {
            const schema = new mongoose.Schema({
                toponyme:  String,
                coord: { X: Number, Y: Number },
                cache: String
            });
            
            const obj = mongoose.model(collectionName, schema);
            const doc = obj.findOne().exec();
            
            let geor = new GeoRaster();
            geor.init(doc);
            
            return geor;
        
        }
        catch (err) {
            console.log(err);
            return null;
        }

    }
    
};


module.exports = { Mdb };





