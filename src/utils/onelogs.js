import process from 'process';
import dotenv from 'dotenv';
import util from 'util';
import { Console } from 'node:console';

dotenv.config();

const LogLevels = {
  error: 0,
  warn: 1,
  info: 2,
  verbose: 3,
  debug: 4,
};

let currentLogLevel = process.env.LOG_LEVEL;
const logger = new Console({ stdout: process.stdout, stderr: process.stderr });

function setLogLevel(logLevel) {
  if (logLevel in LogLevels) {
    currentLogLevel = logLevel;
    logger.log(`info: loglevel => ${currentLogLevel}`);
  }
  else {
    logger.log(`error : log level unavailable => ${logLevel}`);
  }
}

function msg(logLevel, str) {
  if (
    logLevel in LogLevels &&
    LogLevels[logLevel] <= LogLevels[currentLogLevel]
  ) {
    logger.log(new Date(Date.now()).toISOString(), ':', logLevel, ':', str);
  }
}

function inspect(logLevel, obj) {
  if (
    logLevel in LogLevels &&
    LogLevels[logLevel] <= LogLevels[currentLogLevel]
  ) {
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
  msg,
  fmtRequest,
  inspect,
};
