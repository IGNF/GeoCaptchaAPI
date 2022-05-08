#!/bin/bash

mongosh mongodb://ladmin:ToutVaPourLeMieux@127.0.0.1:27017/admin <<EOF
// MongoDB init Shell script

print('Start #################################################################');

db.createUser(
  {
    user: 'challenger',
    pwd: 'touTvApouRlEmieuX',
    roles: [{ role: 'readWrite', db: 'challengesDB' }],
  },
);

print('user challenger created');


db = db.getSiblingDB('challengesDB');
// create and move to your new database

db.challenges.deleteMany({});

db.createCollection('challenges');
// add new collection

db.challenges.insertMany([
    { "toponyme": "Nantes",           "X": 47.216595, "Y": -1.553642, "cachesID": [ "Nantes-01", "Nantes-02", "Nantes-03", "Nantes-04"] },
    { "toponyme": "Maubeuge",         "X": 50.276752, "Y":  3.971500, "cachesID": [ "Maubeuge-01", "Maubeuge-02", "Maubeuge-03", "Maubeuge-04"] },
    { "toponyme": "Lamballe",         "X": 48.465730, "Y": -2.510816, "cachesID": [ "Lamballe-01", "Lamballe-02", "Lamballe-03", "Lamballe-04"] },
    { "toponyme": "Nancy",            "X": 48.690564, "Y":  6.186575, "cachesID": [ "Nancy-01", "Nancy-02", "Nancy-03", "Nancy-04"] },
    { "toponyme": "Combs-la-ville",   "X": 48.664125, "Y":  2.565672, "cachesID": [ "Combs-la-ville-01", "Combs-la-ville-02", "Combs-la-ville-03", "Combs-la-ville-04"] }
]);

print('challenges inserted');


print('END #################################################################');
EOF
