// MongoDB init Shell script

print('Start #################################################################');

db = db.getSiblingDB('challengesDB');
// create and move to your new database

db.createUser(
    {
        user: 'challenger',
        pwd: 'touTvApouRlEmieuX',
        roles: [
            {
                role: 'readWrite',
                db: 'challengesDB'
            }
        ]
    }
);

print('user created');

db.createCollection('challenges');
// add new collection

db.challenges.insert([
    { "toponyme": "Nantes",           "X": 47.216595, "Y": -1.553642 },
    { "toponyme": "Maubeuge",         "X": 50.276752, "Y":  3.971500 },
    { "toponyme": "Lamballe",         "X": 48.465730, "Y": -2.510816 },
    { "toponyme": "Nancy",            "X": 48.690564, "Y":  6.186575 },
    { "toponyme": "Combs-la-ville",   "X": 48.664125, "Y":  2.565672 }
]);

print('insert items');


print('END #################################################################');
