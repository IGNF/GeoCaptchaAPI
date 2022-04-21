"use strict";

const mongoose = require('mongoose');
const process = require('process');
require('dotenv').config({ path: '../dev/.env' })


main().catch(err => console.log(err));

async function main() {

    try {

        await mongoose.connect(process.env.MDB_URI);

        let schema = new mongoose.Schema({
            toponyme: String,
            X: Number,
            Y: Number
            /*img:
            {
                data: Buffer,
                contentType: String
            }*/
        });
      
     
        let Challenges = mongoose.model('challenges', schema);
        
        await Challenges.find({ });

        /*
        let obj = new Challenge({
            toponme: "Maubeuge",
            X: 1.13,
            Y: 45343.32
        });

        await obj.save();
        */
        
        
    }
    catch (err) {
        console.log(err);
        process.exit(1);
    }    
    
}
