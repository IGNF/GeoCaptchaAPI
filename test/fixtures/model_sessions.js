import onelogs from '../../src/utils/onelogs.js';

class ModelOkSession {
  constructor() {
    this.count = 1;
  }
  async estimatedDocumentCount() {
    onelogs.msg(
      'debug',
      'model_sessions / ModelOkSession / estimatedDocumentCount',
    );
    return 1;
  }
}

class ModelKoSession {
  constructor() {
    this.count = 1;
  }
  async estimatedDocumentCount() {
    onelogs.msg(
      'debug',
      'model_sessions / ModelKoSession / estimatedDocumentCount',
    );
    return null;
  }
}

export default { ModelOkSession, ModelKoSession };
