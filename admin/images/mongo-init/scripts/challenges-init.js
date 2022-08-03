// MongoDB init Shell script

db = db.getSiblingDB('MONGO_CHALLENGE_DB');
// create and move to your new database

db.createUser(
    {
        user: 'MONGO_CHALLENGER_USER_RW',
        pwd: 'MONGO_CHALLENGER_PWD_RW',
        roles: [
            {
                role: 'readWrite',
                db: 'challengesDB'
            }
        ]
    }
);

db.createUser(
    {
        user: 'MONGO_CHALLENGER_USER_RO',
        pwd: 'MONGO_CHALLENGER_PWD_RO',
        roles: [
            {
                role: 'read',
                db: 'challengesDB'
            }
        ]
    }
);



print('users created');

db.createCollection('locations');
// add new collection

db.locations.deleteMany({});
// on ne sait jamais

db.locations.insertMany([
  {
    toponyme: "Nantes",
    coord : {"x": -172797.54, "y":  5977640},
    tiles:
    [
      "Nantes-01.png",
      "Nantes-02.png",
      "Nantes-03.png",
      "Nantes-04.png"
    ],
    context: "Nantes-context.png",
    hash: "341277bec82c5401adb022ce7c7d21ca3473d1a6fb3ff7f063d3b2d982c0384b77f669694f8bf81b7f43dc71df08282a2fab0aad8732ee95c7a1d9a39865b3a1",
    contextHash: "7ca5dccf2028871fb1a8e0bddd0dcd68"
  },

  {
    toponyme: "Maubeuge",
    coord: {"x":  441668.18, "y":  6494939.89 },
    tiles:
    [
      "Maubeuge-01.png",
      "Maubeuge-02.png",
      "Maubeuge-03.png",
      "Maubeuge-04.png"
    ],
    context: "Maubeuge-context.png",
    hash: "075f37eb64d7090b8b1b86fba766ac995631953eb335a38ff0f1289860c690540be22b18ee219b0c92a379e2d04d9a96c7d0f229f490078e76062ed3f88cdc75",
    contextHash: "ce921607bfbf77e5df656855580572fc"
  },

  {
    toponyme: "Lamballe",
    coord: {"x": -280220.56, "y":  6185180.52 },
    tiles:
    [
      "Lamballe-01.png",
      "Lamballe-02.png",
      "Lamballe-03.png",
      "Lamballe-04.png"
    ],
    context: "Lamballe-context.png",
    hash: "e4f6948e4dd958fadb281c6367e675932ab64096547ca747fe8ed97bbe4d174e4467d5a2a2c059324dfa228b1d34ea377757087b8c4b673a2587bfbd3f1d4dd0",
    contextHash: "dc4986bd9002ab27e16b125c000a51fe"
  },

  {
    toponyme: "Nancy",
    coord: {"x":  688330.94, "y":  6222536.66 },
    tiles:
    [
      "Nancy-01.png",
      "Nancy-02.png",
      "Nancy-03.png",
      "Nancy-04.png"
    ],
    context: "Nancy-context.png",
    hash: "0fbdf47b250d9c6ba2c5d607b132a3bf050aee0f0f2d73ffd8106d38f559d9448fcc226e705ab89e411895ab3a4455706eab868d0552e595bee74bdbf281397e",
    contextHash: "84fbbd80c895e09528bda91e52a1cd39"
  },

  {
    toponyme: "Combs-la-ville",
    coord: {"x":  284747.90, "y":  6218312.26 },
    tiles:
    [
      "Combs-la-ville-01.png",
      "Combs-la-ville-02.png",
      "Combs-la-ville-03.png",
      "Combs-la-ville-04.png"
    ],
    context: "Combs-la-ville-context.png",
    hash: "a553f3c8bf467f5aac76a910e12095726cc39ffcb30b5dc8f0ddbd4f3eb92485c9e6f77d8771ceaeab545b87da91c33d2e1559416965bfc41e5a1ba7d8b058e4",
    contextHash: "e1d992c6044bb0fbad01f2b12c614345"
  }
]);
// les challenges sont prêts

print('locations inserted');
