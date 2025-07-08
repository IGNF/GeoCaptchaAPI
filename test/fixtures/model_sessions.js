import onelogs from '../../src/utils/onelogs.js';

async function estimatedDocumentCountOne() {
  onelogs.msg('debug', { msg: 'model_sessions / estimatedDocumentCountOne' });
  return 1;
}

async function estimatedDocumentCountNull() {
  onelogs.msg('debug', { msg: 'model_sessions / estimatedDocumentCountNull' });
  return null;
}

export default { estimatedDocumentCountOne, estimatedDocumentCountNull };
