// MongoDB init Shell script

// Include process module
const process = require('process');

console.log('Start #################################################################');

const data = [
  { hash: '702fbe1c78718a37b8815287c6f4488f2817473fd945069f5d32b1cd483a505b', png: 'Combs-la-ville-01.png' },
  { hash: '8017f692a19fee7c12be5b7e5aac9c5ffa49dbce093cd8d0d6aac45ee0f8bc41', png: 'Combs-la-ville-02.png' },
  { hash: 'ff66d52e105790ecabe22268460c53bcc82c3df2724650430f3855a2fd89ed75', png: 'Combs-la-ville-03.png' },
  { hash: 'c76aed46b6f8263d1694d4008bf8aa9e0cc2c3a0b1d5fdc5bdbf63fd6d4839ac', png: 'Combs-la-ville-04.png' },
  { hash: '792e71faf73a3b391bd390d87ad01440a4de59784f48d8d4d32533b07bda03be', png: 'Combs-la-ville-context.png' },
  { hash: '2b8f2886d26737fbee3848bbe99d597ee189fbb840ff4d4ae2f6660695fc72a8', png: 'Lamballe-01.png' },
  { hash: 'e3bc48e13014f3118b1271f4af9477141ae0f9bfaed2dbda45e9b63fb8726d0a', png: 'Lamballe-02.png' },
  { hash: 'e52f971369ca8d31a7daae4971ae02bdb11d0ee118dd673d46f849e6a65bc298', png: 'Lamballe-03.png' },
  { hash: '12c88d5741d677f340e7bb67c54a5e5984c4e36577e80dc576ad80275e0ceae7', png: 'Lamballe-04.png' },
  { hash: '805a45a9a21a1f9eea683c1ae572929345da4a2e77ef8b5b803b2fdf52724cd6', png: 'Lamballe-context.png' },
  { hash: '8aa58173ff08e20c93f9e876fbb5fb155b4ae278d710b46194ca857175762f98', png: 'Maubeuge-01.png' },
  { hash: 'f64e4fffe2632a1b19ad033d49129f60d48455e5a29d9fec47591c6be2402715', png: 'Maubeuge-02.png' },
  { hash: 'd51aaceb8c90413eb2ae92c88a2701d1fb2bd00c4fb36fc0760c53b1d39587f5', png: 'Maubeuge-03.png' },
  { hash: 'a41436ad9eb26736c80edb50a77d3b91245bf2acbd27a48d9c0384609b390d97', png: 'Maubeuge-04.png' },
  { hash: '649f90f01cfcd45040ce8d8aa445b2158b3eee80aa33303674db4858fcb4cf3c', png: 'Maubeuge-context.png' },
  { hash: 'fd2aad0bcba89c06321e716bbc90224ceca915ec7e1b88334b03fdd3279bfd8d', png: 'Nancy-01.png' },
  { hash: '8ad54c99401438b4a6b5fb881172a5529af7b560bc339ca2265865c5c942b41c', png: 'Nancy-02.png' },
  { hash: '6c644e797504e84d8174792ada2c772af63e7b29a7768cd20779b5501c1942c7', png: 'Nancy-03.png' },
  { hash: '00618c554417cc78ad47cac3d8c014073ee48bfb6cd6e4da594c2c9b7977ed29', png: 'Nancy-04.png' },
  { hash: '87974e22227b67346d798d568871d2f3b97c6cf9f4145fd8bd99197cc97d3d63', png: 'Nancy-context.png' },
  { hash: '97176773ad2a473fd25b90b8005ca4bb823c1c2068259fab1105993ac835776f', png: 'Nantes-01.png' },
  { hash: '09c1e1407f02342b41f00a9d80327f009abc9c3a320cf3d67a14f7504c2f1c7d', png: 'Nantes-02.png' },
  { hash: 'd94654bc44f09780c9934bbe78ac23850893482a6e85de5ed390dd8cd20e2b12', png: 'Nantes-03.png' },
  { hash: '8a0c5e5b3c08b7804aa0914b57cf7f486a6468ba2e34c6c7a51d278484eafc6a', png: 'Nantes-04.png' },
  { hash: '93174172ba7a92a8db0f0ac2a147de555b1ecd23370cf216ac6717e5a6cb9e05', png: 'Nantes-context.png' },
];

db = db.getSiblingDB(process.env.MDB_DATABASE_NAME);
// db = db.getSiblingDB('challengesDB');
// create and move to your new database

db.createUser(
  {
    user: process.env.MDB_DATABASE_USER,
    pwd: process.env.MDB_DATABASE_PASSWORD,
    roles: [
      {
        role: 'readWrite',
        db: process.env.MDB_DATABASE_NAME,
      },
    ],
  },
);

console.log('user created');

db.createCollection('locations');
// add new collection

db.locations.deleteMany({});
// on ne sait jamais

db.locations.insertMany([
  {
    name: 'Nantes',
    x: 47.216595,
    y: -1.553642,
    ids: ['Nantes-01.png', 'Nantes-02.png', 'Nantes-03.png', 'Nantes-04.png'],
    hashes: ['97176773ad2a473fd25b90b8005ca4bb823c1c2068259fab1105993ac835776f',
      '09c1e1407f02342b41f00a9d80327f009abc9c3a320cf3d67a14f7504c2f1c7d',
      'd94654bc44f09780c9934bbe78ac23850893482a6e85de5ed390dd8cd20e2b12',
      '8a0c5e5b3c08b7804aa0914b57cf7f486a6468ba2e34c6c7a51d278484eafc6a'],
    hashReference: '688bcfb0a12a6a3b58f7c2a7432cc89e5f0ed5b4ffd33d86310366100203f9cf',
    context: 'Nantes-context.png',
    hashContext: '93174172ba7a92a8db0f0ac2a147de555b1ecd23370cf216ac6717e5a6cb9e05',
  },
  {
    name: 'Maubeuge',
    x: 50.276752,
    y: 3.971500,
    ids: ['Maubeuge-01.png', 'Maubeuge-02.png', 'Maubeuge-03.png', 'Maubeuge-04.png'],
    hashes: ['8aa58173ff08e20c93f9e876fbb5fb155b4ae278d710b46194ca857175762f98',
      'f64e4fffe2632a1b19ad033d49129f60d48455e5a29d9fec47591c6be2402715',
      'd51aaceb8c90413eb2ae92c88a2701d1fb2bd00c4fb36fc0760c53b1d39587f5',
      'a41436ad9eb26736c80edb50a77d3b91245bf2acbd27a48d9c0384609b390d97'],
    hashReference: '5b69e372965de86d3e774f78b8f7fb5883dde921cd461643434309abf3fa5c5f',
    context: 'Maubeuge-context.png',
    hashContext: '649f90f01cfcd45040ce8d8aa445b2158b3eee80aa33303674db4858fcb4cf3c',
  },
  {
    name: 'Lamballe',
    x: 48.465730,
    y: -2.510816,
    ids: ['Lamballe-01.png', 'Lamballe-02.png', 'Lamballe-03.png', 'Lamballe-04.png'],
    hashes: ['2b8f2886d26737fbee3848bbe99d597ee189fbb840ff4d4ae2f6660695fc72a8',
      'e3bc48e13014f3118b1271f4af9477141ae0f9bfaed2dbda45e9b63fb8726d0a',
      'e52f971369ca8d31a7daae4971ae02bdb11d0ee118dd673d46f849e6a65bc298',
      '12c88d5741d677f340e7bb67c54a5e5984c4e36577e80dc576ad80275e0ceae7'],
    hashReference: '0bc113504689734c03d89444197fcf14e38ba5149845bf651871d9040c5a4f0a',
    context: 'Lamballe-context.png',
    hashContext: '805a45a9a21a1f9eea683c1ae572929345da4a2e77ef8b5b803b2fdf52724cd6',
  },
  {
    name: 'Nancy',
    x: 48.690564,
    y: 6.186575,
    ids: ['Nancy-01.png', 'Nancy-02.png', 'Nancy-03.png', 'Nancy-04.png'],
    hashes: ['fd2aad0bcba89c06321e716bbc90224ceca915ec7e1b88334b03fdd3279bfd8d',
      '8ad54c99401438b4a6b5fb881172a5529af7b560bc339ca2265865c5c942b41c',
      '6c644e797504e84d8174792ada2c772af63e7b29a7768cd20779b5501c1942c7',
      '00618c554417cc78ad47cac3d8c014073ee48bfb6cd6e4da594c2c9b7977ed29'],
    hashReference: '5f55c49c7da243004e6588bcbc7d0ae5756adea662bb9c986cba70018ac8d090',
    context: 'Nancy-context.png',
    hashContext: '87974e22227b67346d798d568871d2f3b97c6cf9f4145fd8bd99197cc97d3d63',
  },
  {
    name: 'Combs-la-ville',
    x: 48.664125,
    y: 2.565672,
    ids: ['Combs-la-ville-01.png', 'Combs-la-ville-02.png', 'Combs-la-ville-03.png', 'Combs-la-ville-04.png'],
    hashes: ['702fbe1c78718a37b8815287c6f4488f2817473fd945069f5d32b1cd483a505b',
      '8017f692a19fee7c12be5b7e5aac9c5ffa49dbce093cd8d0d6aac45ee0f8bc41',
      'ff66d52e105790ecabe22268460c53bcc82c3df2724650430f3855a2fd89ed75',
      'c76aed46b6f8263d1694d4008bf8aa9e0cc2c3a0b1d5fdc5bdbf63fd6d4839ac'],
    hashReference: '80c3b1c47841abfc38af9604e3b441eee94f760e74a48679d60b3846a7627225',
    context: 'Combs-la-ville-context.png',
    hashContext: '792e71faf73a3b391bd390d87ad01440a4de59784f48d8d4d32533b07bda03be',
  },
]);
// les localisations sont prêtes

console.log('locations inserted');

console.log('END #################################################################');
