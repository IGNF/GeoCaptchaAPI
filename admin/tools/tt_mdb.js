"use strict";

const mongoose = require('mongoose');
const process = require('process');

main().catch(err => console.log(err));

async function main() {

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
  
 
    let Challenge = mongoose.model('Challenge', schema);

    let obj = new Challenge({
        toponme: "Maubeuge",
        X: 1.13,
        Y: 45343.32
    });

    await obj.save();
    
}
