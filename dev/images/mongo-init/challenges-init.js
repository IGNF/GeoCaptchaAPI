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

console.log(
  'END #################################################################',
);
