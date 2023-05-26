"use strict";

const util = require('util');
const process = require('process');
require('dotenv').config({ path: '../dev/.env' });
const { Challenges } = require('../backends/mongodb/challenges.js');

main().catch(err => console.log(err));


async function main() {
    let ch = new Challenges();
    //await ch.print(print_challenges);
    
    await ch.getOne();
  
    console.log("fin du programme");
    process.exit(0);
}



function print_challenges(err, ch) {
    if (err) {
        console.log(err);
    }
    else {
        console.log("Liste des challenges: ");
        console.log(util.inspect(ch, {showHidden: false, depth: null, colors: true}));
    }
    
} 
