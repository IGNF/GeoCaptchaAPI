"use strict";

const { Mdb } = require("../backends/mongodb/mdb.js");
const util = require('util');
const process = require('process');
require('dotenv').config({ path: '../../dev/.env' });


main().catch(err => console.log(err));


async function main() {
    try {
        let db = new Mdb(process.env.MDB_URI);
        
        if ( !db.connected ) {
            console.log("pas connecté");
            process.exit(1);
        }

         /*
        let geor = db.getOne('challenges');
        if ( !geor ) {
            console.log('error querying, exiting...');
            process.exit(1);
        }
        
        geor.print();
        */
        
        db.printChallenges(print_challenges);
        
        console.log("fin du programme");
    }
    catch (err) {
        console.log(err);
        process.exit(1);
    }   
}



function print_challenges(err, challenges) {
    if (err) {
        console.log(err);
    }
    else {
        console.log("Liste des challenges: ");
        console.log(util.inspect(this, {showHidden: false, depth: null, colors: true}));
    }
    
} 
