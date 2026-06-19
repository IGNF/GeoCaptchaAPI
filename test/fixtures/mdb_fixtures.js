const listOfDocuments = [
  {
    tileCoord: {
      x: 66857,
      y: 44689,
    },
    name: '570-02000',
    tileMatrix: 17,
    backendId: '10725-37000-backend.png',
    frontendId: '10725-37000-frontend.png',
    inactive: false,
    createdAt: new Date('2024-12-01T10:59:47.951Z'),
    updatedAt: new Date('2024-12-01T10:59:47.951Z'),
  },
  {
    tileCoord: {
      x: 66748,
      y: 46328,
    },
    name: '814-03000',
    tileMatrix: 17,
    backendId: '814-03000-backend.png',
    frontendId: '814-03000-frontend.png',
    inactive: false,
    createdAt: new Date('2024-12-01T10:59:47.951Z'),
    updatedAt: new Date('2024-12-01T10:59:47.951Z'),
  },
  {
    tileCoord: {
      x: 16952,
      y: 11906,
    },
    name: '962-04000',
    tileMatrix: 15,
    backendId: '962-04000-backend.png',
    frontendId: '962-04000-frontend.png',
    inactive: false,
    createdAt: new Date('2024-12-01T10:59:47.951Z'),
    updatedAt: new Date('2024-12-01T10:59:47.951Z'),
  },
];

const orderedKingpinSessions = [
  {
    _id: '5e1a0651741b255ddda996c4',
    // challenge of captcha type
    captcha: {
      type: 'kingpin',
      challenge: {
        backendId: listOfDocuments[0].backendId,
        frontendId: listOfDocuments[0].frontendId,
        angle: 35,
      },
    },
    // source ip (socket or x-forward if behind a reverse proxy)
    ip: '::ffff:127.0.0.1',
    // client has send a good response on first attempt
    success: false,
    // number of attempts
    attempts: 0,
    // waiting for client response
    available: true,
    // creation date of the challenge
    begin: '1723627240488',
    // end of the challenge (on success or failure)
    end: null,
    referer: 'app.net',
    challengeId:
      'eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..bPpIgZOdVEBCfAOzYByI4g.3ptAlCr9aRwUbTRgXljqXkQk4nFQZa_zDV68MVe1XnPgBTszk0JMrl8z18iORdIKur683M6Vn2fPe_jgOWk2ng.8mDVgphTL-945HU4--RqKfR_-UMni65U3FnZ5q7Khgo',
    createdAt: new Date('2024-12-01T10:59:47.951Z'),
    updatedAt: new Date('2024-12-01T10:59:47.951Z'),
  },
  {
    _id: '5e2a0651741b255ddda996c4',
    // challenge of captcha type
    captcha: {
      type: 'kingpin',
      challenge: {
        backendId: listOfDocuments[0].backendId,
        frontendId: listOfDocuments[0].frontendId,
        angle: 35,
      },
    },
    // source ip (socket or x-forward if behind a reverse proxy)
    ip: '::ffff:127.0.0.1',
    // client has send a good response on first attempt
    success: false,
    // number of attempts
    attempts: 0,
    // waiting for client response
    available: true,
    // creation date of the challenge
    begin: '1723627240488',
    // end of the challenge (on success or failure)
    end: null,
    referer: 'app.net',
    challengeId:
      'eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..bPpIgZOdVEBCfAOzYByI4g.3ptAlCr9aRwUbTRgXljqXkQk4nFQZa_zDV68MVe1XnPgBTszk0JMrl8z18iORdIKur683M6Vn2fPe_jgOWk2ng.8mDVgphTL-945HU4--RqKfR_-UMni65U3FnZ5q7Khgo',
    createdAt: new Date('2024-12-01T10:59:47.951Z'),
    updatedAt: new Date('2024-12-02T10:59:47.951Z'),
  },
  {
    _id: '5e3a0651741b255ddda996c4',
    // challenge of captcha type
    captcha: {
      type: 'kingpin',
      challenge: {
        backendId: listOfDocuments[0].backendId,
        frontendId: listOfDocuments[0].frontendId,
        angle: 35,
      },
    },
    // source ip (socket or x-forward if behind a reverse proxy)
    ip: '::ffff:127.0.0.1',
    // client has send a good response on first attempt
    success: false,
    // number of attempts
    attempts: 0,
    // waiting for client response
    available: true,
    // creation date of the challenge
    begin: '1723627240488',
    // end of the challenge (on success or failure)
    end: null,
    referer: 'app.net',
    challengeId:
      'eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..bPpIgZOdVEBCfAOzYByI4g.3ptAlCr9aRwUbTRgXljqXkQk4nFQZa_zDV68MVe1XnPgBTszk0JMrl8z18iORdIKur683M6Vn2fPe_jgOWk2ng.8mDVgphTL-945HU4--RqKfR_-UMni65U3FnZ5q7Khgo',
    createdAt: new Date('2024-12-01T10:59:47.951Z'),
    updatedAt: new Date('2024-12-02T22:59:47.951Z'),
  },
  {
    _id: '5e4a0651741b255ddda996c4',
    // challenge of captcha type
    captcha: {
      type: 'kingpin',
      challenge: {
        backendId: listOfDocuments[0].backendId,
        frontendId: listOfDocuments[0].frontendId,
        angle: 35,
      },
    },
    // source ip (socket or x-forward if behind a reverse proxy)
    ip: '::ffff:127.0.0.1',
    // client has send a good response on first attempt
    success: false,
    // number of attempts
    attempts: 0,
    // waiting for client response
    available: true,
    // creation date of the challenge
    begin: '1723627240488',
    // end of the challenge (on success or failure)
    end: null,
    referer: 'app.net',
    challengeId:
      'eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..bPpIgZOdVEBCfAOzYByI4g.3ptAlCr9aRwUbTRgXljqXkQk4nFQZa_zDV68MVe1XnPgBTszk0JMrl8z18iORdIKur683M6Vn2fPe_jgOWk2ng.8mDVgphTL-945HU4--RqKfR_-UMni65U3FnZ5q7Khgo',
    createdAt: new Date('2024-12-01T10:59:47.951Z'),
    updatedAt: new Date('2024-12-03T10:59:47.951Z'),
  },
  {
    _id: '5e5a0651741b255ddda996c4',
    // challenge of captcha type
    captcha: {
      type: 'kingpin',
      challenge: {
        backendId: listOfDocuments[0].backendId,
        frontendId: listOfDocuments[0].frontendId,
        angle: 35,
      },
    },
    // source ip (socket or x-forward if behind a reverse proxy)
    ip: '::ffff:127.0.0.1',
    // client has send a good response on first attempt
    success: false,
    // number of attempts
    attempts: 0,
    // waiting for client response
    available: true,
    // creation date of the challenge
    begin: '1723627240488',
    // end of the challenge (on success or failure)
    end: null,
    referer: 'app.net',
    challengeId:
      'eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..bPpIgZOdVEBCfAOzYByI4g.3ptAlCr9aRwUbTRgXljqXkQk4nFQZa_zDV68MVe1XnPgBTszk0JMrl8z18iORdIKur683M6Vn2fPe_jgOWk2ng.8mDVgphTL-945HU4--RqKfR_-UMni65U3FnZ5q7Khgo',
    createdAt: new Date('2024-12-01T10:59:47.951Z'),
    updatedAt: new Date('2024-12-03T11:59:47.951Z'),
  },
  {
    _id: '5e6a0651741b255ddda996c4',
    // challenge of captcha type
    captcha: {
      type: 'kingpin',
      challenge: {
        backendId: listOfDocuments[0].backendId,
        frontendId: listOfDocuments[0].frontendId,
        angle: 35,
      },
    },
    // source ip (socket or x-forward if behind a reverse proxy)
    ip: '::ffff:127.0.0.1',
    // client has send a good response on first attempt
    success: false,
    // number of attempts
    attempts: 0,
    // waiting for client response
    available: true,
    // creation date of the challenge
    begin: '1723627240488',
    // end of the challenge (on success or failure)
    end: null,
    referer: 'app.net',
    challengeId:
      'eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..bPpIgZOdVEBCfAOzYByI4g.3ptAlCr9aRwUbTRgXljqXkQk4nFQZa_zDV68MVe1XnPgBTszk0JMrl8z18iORdIKur683M6Vn2fPe_jgOWk2ng.8mDVgphTL-945HU4--RqKfR_-UMni65U3FnZ5q7Khgo',
    createdAt: new Date('2024-12-01T10:59:47.951Z'),
    updatedAt: new Date('2024-12-03T11:59:55.000Z'),
  },
];

const oneKingpinSession = {
  _id: '5e1a0651741b255ddda996c4',
  // challenge of captcha type
  captcha: {
    type: 'kingpin',
    challenge: {
      backendId: listOfDocuments[0].backendId,
      frontendId: listOfDocuments[0].frontendId,
      angle: 35,
    },
  },
  // source ip (socket or x-forward if behind a reverse proxy)
  ip: '::ffff:127.0.0.1',
  // client has send a good response on first attempt
  success: false,
  // number of attempts
  attempts: 0,
  // waiting for client response
  available: true,
  // creation date of the challenge
  begin: '1723627240488',
  // end of the challenge (on success or failure)
  end: null,
  referer: 'app.net',
  challengeId:
    'eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..bPpIgZOdVEBCfAOzYByI4g.3ptAlCr9aRwUbTRgXljqXkQk4nFQZa_zDV68MVe1XnPgBTszk0JMrl8z18iORdIKur683M6Vn2fPe_jgOWk2ng.8mDVgphTL-945HU4--RqKfR_-UMni65U3FnZ5q7Khgo',
  createdAt: new Date('2024-12-01T10:59:47.951Z'),
  updatedAt: new Date('2024-12-01T10:59:47.951Z'),
};

const oneKingpinSessionWithBadIP = {
  _id: '5e1a0651741b255ddda996c4',
  // challenge of captcha type
  captcha: {
    type: 'kingpin',
    challenge: {
      backendId: listOfDocuments[0].backendId,
      frontendId: listOfDocuments[0].frontendId,
      angle: 35,
    },
  },
  // source ip (socket or x-forward if behind a reverse proxy)
  ip: '192.168.120.112',
  // client has send a good response on first attempt
  success: false,
  // number of attempts
  attempts: 0,
  // waiting for client response
  available: true,
  // creation date of the challenge
  begin: '1723627240488',
  // end of the challenge (on success or failure)
  end: null,
  referer: 'app.net',
  challengeId:
    'eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..bPpIgZOdVEBCfAOzYByI4g.3ptAlCr9aRwUbTRgXljqXkQk4nFQZa_zDV68MVe1XnPgBTszk0JMrl8z18iORdIKur683M6Vn2fPe_jgOWk2ng.8mDVgphTL-945HU4--RqKfR_-UMni65U3FnZ5q7Khgo',
};

const oneKingpinSessionSuccessfull = {
  _id: '5e1a0651741b255ddda996c4',
  // challenge of captcha type
  captcha: {
    type: 'kingpin',
    challenge: {
      backendId: listOfDocuments[0].backendId,
      frontendId: listOfDocuments[0].frontendId,
      angle: 35,
    },
  },
  // source ip (socket or x-forward if behind a reverse proxy)
  ip: '::ffff:127.0.0.1',
  // client has send a good response on first attempt
  success: false,
  // number of attempts
  attempts: 0,
  // waiting for client response
  available: true,
  // creation date of the challenge
  begin: '1723627240488',
  // end of the challenge (on success or failure)
  end: null,
  referer: 'app.net',
};

const oneQuizSession = {
  _id: '5e1a0651741b255ddda996c4',
  // challenge of captcha type
  captcha: {
    type: 'quiz',
    challenge: {
      question: 'Quel nombre est entre 41 et 43 ?',
      response: 42,
    },
  },
  // source ip (socket or x-forward if behind a reverse proxy)
  ip: '::ffff:127.0.0.1',
  // client has send a good response on first attempt
  success: false,
  // number of attempts
  attempts: 0,
  // waiting for client response
  available: true,
  // creation date of the challenge
  begin: '1723627240488',
  // end of the challenge (on success or failure)
  end: null,
  referer: 'app.net',
};

export default {
  listOfDocuments,
  oneKingpinSession,
  oneKingpinSessionWithBadIP,
  oneKingpinSessionSuccessfull,
  oneQuizSession,
  orderedKingpinSessions,
};
