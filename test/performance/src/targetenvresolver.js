// Resolve environment-specific configuration based on the target environment
const targetEnvResolver = (targetEnv) => {
  switch (targetEnv) {
    case 'PROD':
      return {
        baseUrl: 'https://geocaptcha.ign.fr/api/v1',
        clientAppsFeederFile: 'cusers-prod.json',
      };
    case 'DEV':
      return {
        baseUrl: 'http://127.0.0.1:3000/api/v1',
        clientAppsFeederFile: 'cusers.json',
      };
    case 'QUA':
      return {
        baseUrl: 'https://qlf-geocaptcha.ign.fr/api/v1',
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
