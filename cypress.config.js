import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    baseUrl: 'http://127.0.0.1:8888',
    includeShadowDom: true,
    setupNodeEvents(on, config) {
      // set prefers-reduce-motion, so that CSS transitions/animations are not creating race-conditions
      on('before:browser:launch', (browser = {}, launchOptions) => {
        const REDUCE = 1;
        if (browser.family === 'firefox') {
          launchOptions.preferences['ui.prefersReducedMotion'] = REDUCE;
        }
        if (browser.family === 'chromium') {
          launchOptions.args.push('--force-prefers-reduced-motion');
        }
        return launchOptions;
      });

      return config;
    },
  },
  screenshotsFolder: 'cypress/results/mochawesome-report/assets',
  reporter: 'mochawesome',
  reporterOptions: {
    reportDir: 'cypress/mochawesome',
    overwrite: true,
    html: true,
    json: false,
    embeddedScreenshots: true,
    reportFilename: 'report_[name]',
  },
});
