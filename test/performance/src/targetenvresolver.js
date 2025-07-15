// Resolve environment-specific configuration based on the target environment
const targetEnvResolver = (targetEnv) => {
  switch (targetEnv) {
    case 'PROD':
      return {
        baseUrl: 'https://geocaptcha.ign.fr/api/v1',
        clientAppsFeederFile: 'data/apps_prod.json',
      };
    case 'DEV':
      return {
        baseUrl: 'http://127.0.0.1:3000/api/v1',
        clientAppsFeederFile: 'data/apps_dev.json',
      };

    default:
      return {
        baseUrl: 'http://127.0.0.1:3000/api/v1',
        clientAppsFeederFile: 'data/apps_dev.json',
      };
  }
};

export default targetEnvResolver;
