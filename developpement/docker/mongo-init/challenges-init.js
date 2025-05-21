// MongoDB init Shell script
// Include process module
const process = require('process');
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
