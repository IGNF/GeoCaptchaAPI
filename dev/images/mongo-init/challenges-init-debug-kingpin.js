// MongoDB init Shell script

// Include process module
const process = require('process');

console.log(
  'Start #################################################################',
);

const db = db.getSiblingDB(process.env.MDB_DATABASE_NAME);
// create and move to your new database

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

db.createCollection('locations');
// add new collection

db.locations.deleteMany({});
// on ne sait jamais

db.locations.insertMany([
  {
    name: 'Test-kingpin',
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
      extract: 'test-extract.png',
    },
  },
]);
// les localisations sont prêtes

console.log('locations inserted');

console.log(
  'END #################################################################',
);
