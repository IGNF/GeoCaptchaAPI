import path from 'path';
import process from 'process';
import { readFileSync, writeFileSync, rmSync, cpSync, copyFileSync, mkdirSync } from 'node:fs';
import yaml from 'yaml';
import { absolutePath } from 'swagger-ui-dist';
import onelogs from '../utils/onelogs.js';
import 'dotenv/config';

// out PATH with statics
const STATIC_PATH = './api-doc';
// OpenAPI specification
const OPENAPI_PATH = './src/spec/geocaptcha-openapi.yaml';

/* Génération du swagger */
function generateSwagger() {
  let swaggerDefinition = null;
  try {
    const data = readFileSync(OPENAPI_PATH, 'utf8');
    swaggerDefinition = yaml.parse(data);
    writeFileSync(path.join(STATIC_PATH, 'geocaptcha-openapi.json'), JSON.stringify(swaggerDefinition, null, 2));
  }
  catch (err) {
    onelogs.msg('error', err);
    process.exit(1);
  }
  onelogs.msg('info', { msg: 'Open API initialized' });
}

try {
  // first, clean api-doc
  rmSync(STATIC_PATH, { recursive: true, force: true });
  mkdirSync(STATIC_PATH);
  // copy swagger-ui-dist files
  cpSync(absolutePath(), STATIC_PATH, { recursive: true });
  // copy index.html
  copyFileSync('./src/spec/index.html', path.join(STATIC_PATH, 'index.html'));
  // generate swagger file
  generateSwagger();
}
catch (err) {
  onelogs.msg('error', err);
  process.exit(1);
}
