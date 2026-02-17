// Resolve environment-specific configuration based on the target environment
const targetEnvResolver = (targetEnv) => {
  switch (targetEnv) {
    case 'PROD':
      return {
        baseUrl: 'https://geocaptcha.ign.fr/api/v1',
        clientAppsFeederFile: 'cusers.json',
      };
    case 'DEV':
      return {
        baseUrl: 'https://geocaptcha-api.mut-dev.ign.fr/api/v1/api-doc/',
        clientAppsFeederFile: 'cusers.json',
      };
    case 'QUA':
      return {
        baseUrl: 'https://qlf-geocaptcha.ign.fr/api/v1',
        clientAppsFeederFile: 'cusers.json',
      };
    case 'LOCAL':
      return {
        baseUrl: 'http://127.0.0.1:3000/api/v1',
        clientAppsFeederFile: 'cusers.json',
      };
    default:
      return {
        baseUrl: 'http://127.0.0.1:3000/api/v1',
        clientAppsFeederFile: 'cusers.json',
      };
  }
};

export default targetEnvResolver;
