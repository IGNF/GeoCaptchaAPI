import process from 'process';
import dotenv from 'dotenv';
import validator from 'validator';
import onelogs from './onelogs.js';

dotenv.config();

const _config = {};

function parse_env_var(param, type, state, default_value) {
  onelogs.msg(
    'debug',
    `function parse_env_var ( ${param}, ${type}, ${state}, ${default_value} )`,
  );
  if (param in process.env) {
    let b = false;
    switch (type) {
      case 'endpoint':
        if (
          validator.isIP(process.env[param]) ||
          validator.isFQDN(process.env[param], { require_tld: false })
        ) {
          b = true;
        }
        break;

      case 'salt':
        if (validator.isInt(process.env[param], { min: 4, max: 14 })) {
          b = true;
        }
        break;

      case 'port':
        if (validator.isPort(process.env[param])) {
          b = true;
        }
        break;

      case 'boolean':
        if (validator.isBoolean(process.env[param])) {
          b = true;
        }
        break;

      case 'alphanumeric':
        if (
          validator.isAlphanumeric(process.env[param], 'en-US', {
            ignore: '-_',
          })
        ) {
          b = true;
        }
        break;

      case 'log_level':
        if (
          validator.isIn(process.env[param], [
            'none',
            'error',
            'warn',
            'info',
            'verbose',
            'debug',
          ])
        ) {
          b = true;
        }
        break;

      case 'node_env':
        if (validator.isIn(process.env[param], ['production', 'development'])) {
          b = true;
        }
        break;

      case 'test_api':
        if (validator.isIn(process.env[param], ['expressjs', 'remote'])) {
          b = true;
        }
        break;

      case 'on_off':
        if (validator.isIn(process.env[param], ['on', 'off'])) {
          b = true;
        }
        break;

      case 'url':
        if (
          validator.isURL(process.env[param], {
            require_tld: false,
            require_protocol: true,
            require_valid_protocol: true,
            protocols: ['http', 'https'],
          })
        ) {
          b = true;
        }
        break;

      case 'path':
        if (validator.matches(process.env[param], /^\/[\w/]+/)) {
          b = true;
        }
        break;

      case 'file_path_json':
        if (validator.matches(process.env[param], /^[.]?\/[\w/]+\.json$/)) {
          b = true;
        }
        break;

      case 'duration':
        if (validator.matches(process.env[param], /^[\d]+[hms]$/)) {
          b = true;
        }
        break;

      case 'encrypt':
        if (
          validator.isAlphanumeric(process.env[param], 'en-US') &&
          validator.isLength(process.env[param], {
            min: 64,
            max: 256,
          })
        ) {
          b = true;
        }
        break;

      case 'email':
        if (validator.isEmail(process.env['ADMIN_API_MAIL'])) {
          b = true;
        }
        break;

      case 'base64':
        if (
          validator.isBase64(process.env[param]) &&
          validator.isLength(process.env[param], {
            min: 16,
            max: 256,
          })
        ) {
          b = true;
        }
        else {
          onelogs.msg('error', `pb base64!`);
        }
        break;

      default:
        onelogs.msg(
          'error',
          `error parsing environment variable ${param} of type ${type}`,
        );
    }

    if (b) {
      _config[param] = process.env[param];
      onelogs.msg('debug', `${param} => ${_config[param]}`);
    }
    else {
      onelogs.msg('error', `environment variable ${param} is inconsistant`);
      onelogs.msg('error', `process.env( ${param} ) => ${process.env[param]}`);
      process.exit(1);
    }
  }
  else if (state === 'optional') {
    _config[param] = default_value;
    onelogs.msg(
      'verbose',
      `environment variable ${param} set to default value`,
    );
  }
  else {
    onelogs.msg('error', `environment variable ${param} is mandatory `);
    process.exit(1);
  }
}

function setConfigFromEnv(name, type, optional, default_value) {
  parse_env_var(name, type, optional, default_value);
}

function setConfigGlobals(name, value) {
  _config[name] = value;
}

function get(key) {
  if (key in _config) {
    return _config[key];
  }
  else {
    onelogs.msg('error', `call to undefined global key: ${key}`);
    return '';
  }
}

//setConfigFromEnv();
//setConfigGlobals();

function freezeConfig() {
  Object.freeze(_config);
}

export default { get, setConfigFromEnv, setConfigGlobals, freezeConfig };
