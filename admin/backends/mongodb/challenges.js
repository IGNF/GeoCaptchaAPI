"use strict";

const mongoose = require('mongoose');
const process = require('process');
require('dotenv').config({ path: '../../dev/.env' });
const fs = require('fs');

mongoose.connect()
let mdata = fs.readFileSync(`${process.env.base_path}/admin/data/${process.env.challenges_schema}`, 'utf8');
mdata = JSON.parse(mdata);

let schema = new mongoose.Schema(mdata);

module.exports = mongoose.model(process.env.collection_name, schema);

