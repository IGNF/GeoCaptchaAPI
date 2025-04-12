import process from 'process';
//import dotenv from 'dotenv';
import util from 'util';
import { Console } from 'node:console';

//dotenv.config();

const LogLevels = {
  none: 0, // no message (used for mocha testing)
  error: 1,
  info: 2,
  warn: 3,
  verbose: 4,
  debug: 5,
};

let currentLogLevel = 'error';
// if ('LOG_LEVEL' in process.env) {
//   currentLogLevel = process.env.LOG_LEVEL;
// }
const logger = new Console({ stdout: process.stdout, stderr: process.stderr });

function setLogLevel(logLevel) {
  if (!(logLevel in LogLevels)) {
    logger.log(`error: ${logLevel} is not a LOG level`);
  }
  if (LogLevels[currentLogLevel] == 0) {
    logger.log(`info: application LOGs activated`);
  }
  if (logLevel in LogLevels) {
    currentLogLevel = logLevel;
    logger.log(`info: loglevel => ${currentLogLevel}`);
    if (LogLevels[logLevel] == 0) {
      logger.log(`info: application LOGs deactivated`);
    }
  }
  else {
    logger.log(`error : log level unavailable => ${logLevel}`);
  }
}

function getLogLevel() {
  return currentLogLevel;
}

function printable(logLevel) {
  if (
    logLevel in LogLevels &&
    LogLevels[logLevel] != 0 &&
    LogLevels[logLevel] <= LogLevels[currentLogLevel]
  ) {
    return true;
  }
  return false;
}

function msg(logLevel, str) {
  if (printable(logLevel)) {
    logger.log(new Date(Date.now()).toISOString(), ':', logLevel, ':', str);
  }
}

function inspect(logLevel, obj) {
  if (printable(logLevel)) {
    logger.log(util.inspect(obj, true, 5, true));
  }
}

function fmtRequest(req) {
  return [
    req.method,
    ' : ',
    req.url,
    '\nheaders: ',
    util.inspect(req.headers),
    '\nquery: ',
    util.inspect(req.query),
    '\nparams: ',
    util.inspect(req.params),
    '\nbody: ',
    util.inspect(req.body),
  ].join(' ');
}

export default {
  setLogLevel,
  getLogLevel,
  msg,
  fmtRequest,
  inspect,
};
