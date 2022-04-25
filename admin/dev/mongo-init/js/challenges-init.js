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
    { toponyme: "Nantes",         coord: { X: -172950.41367606155, Y: 5977792.870146633  }, cache: "file:///png/Nantes.png"         },
    { toponyme: "Maubeuge",       coord: { X:  441653.8458308285,  Y: 6494949.448305941  }, cache: "file:///png/Maubeuge.png"       },
    { toponyme: "Lamballe",       coord: { X: -280225.33341034316, Y: 6185180.5157170035 }, cache: "file:///png/Lamballe.png"       },
    { toponyme: "Nancy",          coord: { X:  688445.5946958106,  Y: 6222765.974281053  }, cache: "file:///png/Nancy.png"          },
    { toponyme: "Combs-la-ville", coord: { X:  284743.1236246973,  Y: 6218336.146230913  }, cache: "file:///png/Combs-la-ville.png" }
]);

print('insert items');


print('END #################################################################');
