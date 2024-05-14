// MongoDB init Shell script

// Include process module
const process = require('process');

console.log(
  'Start #################################################################',
);

const db = db.getSiblingDB(process.env.MDB_DATABASE_NAME);
// create and move to your new database

console.log(
  'Create User #################################################################',
);

db.createUser({
  user: process.env.MDB_DATABASE_USER,
  pwd: process.env.MDB_DATABASE_PASSWORD,
  roles: [
    {
      role: 'readWrite',
      db: process.env.MDB_DATABASE_NAME,
    },
  ],
});

console.log('user created');

/*

db.createCollection('locations');
// add new collection

db.locations.deleteMany({});
// on ne sait jamais

db.locations.insertMany([
  {
    name: 'Nantes',
    coordinates: {
      x: 47.216595,
      y: -1.553642,
    },
    puzzle: {
      pieces: [
        'Nantes-01.png',
        'Nantes-02.png',
        'Nantes-03.png',
        'Nantes-04.png',
      ],
      context: 'Nantes-context.png',
    },
    kingpin: {
      extract: 'Nantes-extract.png',
    },
  },
  {
    name: 'Maubeuge',
    coordinates: {
      x: 50.276752,
      y: 3.9715,
    },
    puzzle: {
      pieces: [
        'Maubeuge-01.png',
        'Maubeuge-02.png',
        'Maubeuge-03.png',
        'Maubeuge-04.png',
      ],
      context: 'Maubeuge-context.png',
    },
    kingpin: {
      extract: 'Maubeuge-extract.png',
    },
  },
  {
    name: 'Lamballe',
    coordinates: {
      x: 48.46573,
      y: -2.510816,
    },
    puzzle: {
      pieces: [
        'Lamballe-01.png',
        'Lamballe-02.png',
        'Lamballe-03.png',
        'Lamballe-04.png',
      ],
      context: 'Lamballe-context.png',
    },
    kingpin: {
      extract: 'Lamballe-extract.png',
    },
  },
  {
    name: 'Nancy',
    coordinates: {
      x: 48.690564,
      y: 6.186575,
    },
    puzzle: {
      pieces: ['Nancy-01.png', 'Nancy-02.png', 'Nancy-03.png', 'Nancy-04.png'],
      context: 'Nancy-context.png',
    },
    kingpin: {
      extract: 'Nancy-extract.png',
    },
  },
  {
    name: 'Combs-la-ville',
    coordinates: {
      x: 48.664125,
      y: 2.565672,
    },
    puzzle: {
      pieces: [
        'Combs-la-ville-01.png',
        'Combs-la-ville-02.png',
        'Combs-la-ville-03.png',
        'Combs-la-ville-04.png',
      ],
      context: 'Combs-la-ville-context.png',
    },
    kingpin: {
      extract: 'Combs-la-ville-extract.png',
    },
  },
]);
// les localisations sont prêtes

console.log('locations inserted');

*/

console.log(
  'Create API Users #################################################################',
);

db.createCollection('cusers');
// add new collection

db.cusers.deleteMany({});
// on ne sait jamais

db.cusers.insertMany([
  {
    appId: 'admin',
    appKey: 'admin',
    role: 'admin',
  },
  {
    appId: 'application1',
    appKey: 'pwdApplication1',
    role: 'private',
  },
  {
    appId: 'application2',
    appKey: 'pwdApplication2',
    role: 'private',
  },
]);

console.log('cusers inserted');

console.log(
  'END #################################################################',
);
