import pino from 'pino';
import pinoHttp from 'pino-http';

const _LogLevels = {
  silent: 100, // aucun log n'est généré (utile pour l'affichage des tests fonctionnels qui a son propre rendu console)
  stat: 80, // statistiques de l'application, par exemple le nombre de requêtes traitées
  error: 50, // un comportement est apparu avec un impact pour l'application
  warn: 40, // un comportement inattendu est apparu, mais pas d'impact connu pour l'application
  info: 30, // les entrées de fonctions sont indiquées, quelques informations saillantes sont autorisées
  debug: 20, // toutes les traces sont générées
};

const _pinoOptions = {
  // secrets redacted
  redact: [
    'secretKey',
    'msg.*.secretKey',
    'optionsMongo.*.password',
    'S3_TILES_KEY_SECRET',
    'MDB_DATABASE_PASSWORD',
    'JWT_SECRET_KEY',
    'apiKey',
    'req.headers["x-api-key"]',
    'ADMIN_API_KEY',
  ], // redaction of sensitive information
  base: undefined, // no hostame nor pid
  timestamp: () => `,"time":"${new Date(Date.now()).toISOString()}"`,
  destination: 1, // STDOUT
  customLevels: { stat: 80 },
  useOnlyCustomLevels: false,
};

const _logger = pino(_pinoOptions);

const _pinoHttpOPtions = {
  logger: _logger,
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

const expressLogger = pinoHttp(_pinoHttpOPtions);

function setLogLevel(logLevel) {
  if (!(logLevel in _LogLevels)) {
    _logger.error(`${logLevel} is not a LOG level`);
  }
  else if (logLevel == 'silent') {
    _logger.info(`application LOGs deactivated`);
    _logger.level = logLevel;
    expressLogger.logger.level = logLevel;
    _logger.info({ msg: 'ce message will not be logged' });
  }
  else if (_logger.level == 'silent' && logLevel != 'silent') {
    _logger.level = logLevel;
    expressLogger.logger.level = logLevel;
    _logger.info(`application LOGs activated`);
    msg(logLevel, { msg: `application log changed from silent to ${logLevel}` });
  }
  else {
    _logger.level = logLevel;
    expressLogger.logger.level = logLevel;
    _logger.info(`application log changed from ${_logger.level} to ${logLevel}`);
  }
}

function getLogLevel() {
  return _logger.level;
}

function msg(logLevel, obj) {
  switch (logLevel) {
    case 'error':
      _logger.error(obj);
      break;
    case 'warn':
      _logger.warn(obj);
      break;
    case 'info':
      _logger.info(obj);
      break;
    case 'debug':
      _logger.debug(obj);
      break;
    case 'stat':
      _logger.stat(obj);
      break;
    default:
      _logger.error(`bad logLevel received: ${logLevel}`);
  }
}

export default {
  expressLogger,
  setLogLevel,
  getLogLevel,
  msg,
};
