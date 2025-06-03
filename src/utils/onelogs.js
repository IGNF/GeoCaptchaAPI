import util from 'util';
import pino from 'pino';
import pinoHttp from 'pino-http';

const LogLevels = {
  silent: 100, // aucun log n'est généré (utile pour l'affichage des tests fonctionnels qui a son propre rendu console)
  error: 90, // un comportement est apparu avec un impact pour l'application
  warn: 80, // un comportement inattendu est apparu, mais pas d'impact connu pour l'application
  info: 60, // les entrées de fonctions sont indiquées, quelques informations saillantes sont autorisées
  debug: 40, // toutes les traces sont générées
};

const pinoOptions = {
  redact: ['apiKey', 'S3_TILES_KEY_SECRET', 's3Config.secretKey'], // secrets redacted
  base: undefined, // no hostame nor pid
  timestamp: () => `,"time":"${new Date(Date.now()).toISOString()}"`,
  destination: 1, // STDOUT
};

const logger = pino(pinoOptions);

const pinoHttpOPtions = {
  logger,
  // Define a custom success message
  customSuccessObject: function (req, res) {
    return `HTTP ${res.statusCode} : ${req.method} ${req.url}`;
  },

  // Define a custom receive message
  customReceivedObject: function (req, res) {
    return `HTTP ${res.statusCode} : ${req.method} ${req.url}`;
  },

  // Define a custom error message
  customErrorObject: function (req, res) {
    return `HTTP ${res.statusCode} : ${req.method} ${req.url}`;
  },
};

const expressLogger = pinoHttp(pinoHttpOPtions);

function setLogLevel(logLevel) {
  if (!(logLevel in LogLevels)) {
    logger.error(`${logLevel} is not a LOG level`);
  }
  else if (logLevel == 'silent') {
    logger.info(`application LOGs deactivated`);
    logger.setLevel(logLevel);
  }
  else if (logger.level == 'silent' && logLevel != 'silent') {
    logger.setLevel(logLevel);
    logger.info(`application LOGs activated`);
  }
}

function getLogLevel() {
  return logger.setLevel();
}

function msg(logLevel, str) {
  switch (logLevel) {
    case 'error':
      logger.error(str);
      break;
    case 'warn':
      logger.warn(str);
      break;
    case 'info':
      logger.info(str);
      break;
    case 'debug':
      logger.debug(str);
      break;
    default:
      logger.error(`bad logLevel received: ${logLevel}`);
  }
}

function inspect(logLevel, obj) {
  msg(logLevel, obj);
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
  expressLogger,
  setLogLevel,
  getLogLevel,
  msg,
  fmtRequest,
  inspect,
};
