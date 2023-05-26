/*
 * test Mongoose
 */
 
"use strict";

const mongoose = require('mongoose');
const process = require('process');
require('dotenv').config({ path: '../dev/.env' })
const fs = require('fs');


main().catch(err => console.log(err));


async function main() {
    await mongoose.connect(process.env.MDB_URI);

    let mdata = fs.readFileSync(`../data/${process.env.CHALLENGES_SCHEMA}`, 'utf8');
    mdata = JSON.parse(mdata);

    let schema = new mongoose.Schema(mdata);

    let Challenges = mongoose.model(process.env.COLLECTION_NAME, schema);
    
    
    const challenges = await Challenges.find();
    console.log(challenges);       


    console.log("on en prend un...");
    let challenge = await Challenges.findOne();
    console.log(challenge);

    console.log("programme terminé");
    
    process.exit(0);
    
}
