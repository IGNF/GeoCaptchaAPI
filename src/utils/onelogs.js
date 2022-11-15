'use strict';

require('dotenv').config();
const util = require('util');

const LogLevels = {
    error: 0,
    warn: 1,
    info: 2,
    verbose: 3,
    debug: 4
};

let _logLevel = process.env.LOG_LEVEL;

function msg(logLevel, str) {
  if ( logLevel in LogLevels && LogLevels[logLevel] <=  LogLevels[_logLevel] ) {
    console.log(new Date(Date.now()).toISOString(), ":", str);
  } 
}


function fmt_request(req) {
  return [
    req.method, " : ", req.url ,
    "\nparams: ", util.inspect(req.params),
    "\nquery: ", util.inspect(req.query),
    "\nbody: ", util.inspect(req.body)
  ].join(' ');
}

module.exports = { msg, fmt_request };
