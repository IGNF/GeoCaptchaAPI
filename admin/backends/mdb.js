// MongoDB backend
"use strict";


const mongoose = require('mongoose');
const process = require('process');


let Mdb = class {
    
    constructor() {
        // Connection URI
        //const uri = "mongodb://username:password@hostname:port/database?authMechanism=DEFAULT";
        this._connectionString = process.env.MDB_URI;        
    }
    
    async status() {
        mongoose.connect(this._connectionString)
            .then( () => {
                console.log('Database connection successfu  l')
            })
            .catch(err => {
                console.error('Database connection error')
            })
    }

/*
    async connect() {
        const client = new MongoClient(this._connectionString);
        try {
            // Connect the client to the server
            await client.connect();
        }
        finally {
            // Ensures that the client will close when you finish/error
            await client.close();
        }
        
    };


   
    createCollection(collectionName) {
        const client = new MongoClient(this._connectionString);

        const client = new MongoClient.connect(url, function(err, db) {
            if (err) throw err;
            let dbo = db.db("mydb");
            dbo.createCollection(collectionName, function(err, res) {
                if (err) throw err;
                    console.log("Collection created!");
                db.close();
            });
        }); 
    }
*/
    
};


/*const MongoClient = require('mongodb').MongoClient;
MongoClient.connect('mongodb://localhost:27017/animals', function(err, client){
   if(err) throw err;

   let db = client.db('animals');
   db.collection('mammals').find().toArray(function(err, result){
     if(err) throw err;
     console.log(result);
     client.close();
   });
});
*/

module.exports = {
  Mdb  : Mdb
};





