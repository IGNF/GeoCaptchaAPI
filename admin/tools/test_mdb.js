"use strict";

const mdb = require("../backends/mdb.js");

let db = new mdb.Mdb();
await db.status()
   .then(() => {
     console.log('Status : OK')
   })
   .catch(err => {
     console.error('Status : Error')
   })
   
console.log("fin du chargement");
