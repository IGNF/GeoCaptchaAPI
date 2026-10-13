/* eslint-disable no-useless-escape */
import process from 'process';
import dotenv from 'dotenv';
import validator from 'validator';
import onelogs from './onelogs.js';

dotenv.config();

const _config = {};
let _fallbackMode = false;
let _fallbackConfig = {};

/**
 * Parses and validates an environment variable and stores the result in the global configuration
 * object.
 *
 * The value is validated according to the specified type. Some types (such as `port`, `salt`, and
 * `boolean`) are converted to their corresponding JavaScript types after validation.
 *
 * If the environment variable is missing:
 * - An optional variable is assigned its default value.
 * - A mandatory variable causes the application to exit.
 *
 * If the variable exists, but fails validation, an error is logged and the application exits.
 *
 * @param {string} param - Name of the environment variable to parse.
 * @param {string} type - Expected type/format of the variable (e.g. `port`, `boolean`, `url`,
 * `email`, `int`).
 * @param {string} state - Whether the variable is `optional` or `mandatory`.
 * @param {*} default_value - Value to use when an `optional` variable is missing.
 * @returns {void}
 */
function parse_env_var(param, type, state, default_value) {
  onelogs.msg('info', { function: 'parse_env_var', param, type, state });
  if (param in process.env) {
    let paramValue = process.env[param];
    let b = false; // boolean to check if the param is valid
    switch (type) {
      case 'password':
        if (validator.isAscii(paramValue)) {
          b = true;
        }
        break;
      case 'container_mode':
        if (validator.isIn(paramValue, ['admin', 'api', 'doc', 'both'])) {
          b = true;
        }
        break;
      case 'endpoint':
        if (
          validator.isIP(paramValue) ||
          validator.isFQDN(paramValue, { require_tld: false }) ||
          paramValue === 'localhost'
        ) {
          b = true;
        }
        break;

      case 'salt':
        if (validator.isInt(paramValue, { min: 4, max: 14 })) {
          paramValue = validator.toInt(paramValue);
          b = true;
        }
        break;

      case 'port':
        if (validator.isPort(paramValue)) {
          paramValue = validator.toInt(paramValue);
          b = true;
        }
        break;

      case 'boolean':
        if (validator.isBoolean(paramValue)) {
          paramValue = validator.toBoolean(paramValue);
          b = true;
        }
        break;

      case 'alphanumeric':
        if (
          validator.isAlphanumeric(paramValue, 'en-US', {
            ignore: '-_',
          })
        ) {
          b = true;
        }
        break;

      case 'stringList':
        if (validator.isAscii(paramValue)) {
          b = true;
        }
        break;

      case 'log_level':
        if (validator.isIn(process.env[param], ['silent', 'stat', 'error', 'warn', 'info', 'debug'])) {
          b = true;
        }
        break;

      case 'node_env':
        if (validator.isIn(paramValue, ['production', 'development'])) {
          b = true;
        }
        break;

      case 'test_api':
        if (validator.isIn(paramValue, ['expressjs', 'remote'])) {
          b = true;
        }
        break;

      case 'on_off':
        if (validator.isIn(paramValue, ['on', 'off'])) {
          b = true;
        }
        break;

      case 'url':
        if (
          validator.isURL(paramValue, {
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
        if (validator.matches(paramValue, /^[.]?\/[\w\/]+/)) {
          b = true;
        }
        break;

      case 'file_path_json':
        if (validator.matches(paramValue, /^[.]?\/[\w\/]+\.json$/)) {
          b = true;
        }
        break;

      case 'duration':
        if (validator.matches(paramValue, /^[\d]+[hms]$/)) {
          b = true;
        }
        break;

      case 'encrypt':
        if (
          validator.isAlphanumeric(paramValue, 'en-US') &&
          validator.isLength(paramValue, {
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
          validator.isBase64(paramValue) &&
          validator.isLength(paramValue, {
            min: 16,
            max: 256,
          })
        ) {
          b = true;
        }
        else {
          onelogs.msg('error', { msg: `pb base64!` });
        }
        break;

      case 'int':
        if (validator.isInt(paramValue)) {
          b = true;
        }
        else {
          onelogs.msg('error', { msg: `pb Integer!` });
        }
        break;

      default:
        onelogs.msg('error', { msg: `error parsing environment variable ${param} of type ${type}` });
    }

    if (b) {
      _config[param] = paramValue;
      onelogs.msg('debug', { msg: 'env. variable parsed', [param]: paramValue });
    }
    else {
      onelogs.msg('error', { msg: 'env. variable inconsistent', [param]: paramValue });
      process.exit(1);
    }
  }
  else if (state === 'optional') {
    _config[param] = default_value;
    onelogs.msg('info', { msg: 'env. variable set to default', [param]: default_value });
  }
  else {
    onelogs.msg('error', { msg: `environment variable ${param} is mandatory ` });
    process.exit(1);
  }
}

/**
 * Wraps parse_env_var.
 *
 * @param {string} name - Name of the environment variable to parse.
 * @param {string} type - Expected type/format of the variable (e.g. `port`, `boolean`, `url`,
 * `email`, `int`).
 * @param {string} optional - Whether the variable is `optional` or `mandatory`.
 * @param {*} default_value - Value to use when an `optional` variable is missing.
 * @returns {void}
 */
function setConfigFromEnv(name, type, optional, default_value) {
  parse_env_var(name, type, optional, default_value);
}

/**
 * Allows to manually add configuration values.
 *
 * @param {string} name - Name of the environment variable to add.
 * @param {*} value - The value of the new environment variable.
 * @returns {void}
 */
function setConfigGlobals(name, value) {
  _config[name] = value;
}

/**
 * Entrypoint to the _config object holding environment variables.
 *
 * @param {string} key - The key of the requested environment variable.
 * @returns {*} The value of the requested environment variable.
 */
function get(key) {
  if (key in _config) {
    return _config[key];
  }
  else {
    onelogs.msg('error', { msg: `call to undefined global key: ${key}` });
    return '';
  }
}

/**
 * Freezes the global configuration object, preventing properties from being added, removed, or
 * modified.
 *
 * @returns {void}
 */
function freezeConfig() {
  Object.freeze(_config);
}

/**
 * Returns the current state of _fallbackMode.
 *
 * @returns {boolean}
 */
function getFallbackMode() {
  return _fallbackMode;
}

/**
 * Sets _fallbackMode to `true`.
 *
 * @returns {void}
 */
function setFallbackModeOn() {
  _fallbackMode = true;
}

/**
 * Sets _fallbackMode to `false`.
 *
 * @returns {void}
 */
function setFallbackModeOff() {
  _fallbackMode = false;
}

/**
 * Returns the current _fallbackConfig.
 *
 * @returns {*}
 */
function getFallbackModeConfig() {
  return _fallbackConfig;
}

/**
 * Sets _fallbackConfig.
 *
 * @param {*} conf - The new data to set as _fallbackConfig
 * @returns {void}
 */
function setFallbackModeConfig(conf) {
  _fallbackConfig = conf;
}

export default {
  get,
  setConfigFromEnv,
  setConfigGlobals,
  freezeConfig,
  getFallbackMode,
  setFallbackModeOn,
  setFallbackModeOff,
  getFallbackModeConfig,
  setFallbackModeConfig,
};
