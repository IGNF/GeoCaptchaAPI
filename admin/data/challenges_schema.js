
"use strict";

let mongoose = require('mongoose');
  
let challengeSchema = new mongoose.Schema({
    toponyme: String,
    X: Number,
    Y: Number,
    img:
    {
        data: Buffer,
        contentType: String
    }
});
  
 
module.exports = new mongoose.model('Challenge', challengeSchema);
