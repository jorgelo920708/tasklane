module.exports = {
  default: {
    paths: ['e2e/features/**/*.feature'],
    requireModule: ['ts-node/register'],
    require: ['e2e/support/**/*.ts', 'e2e/steps/**/*.ts'],
    format: ['progress', 'json:../work/cucumber-results.json'],
    worldParameters: { baseUrl: process.env.TASKLANE_URL || 'http://localhost:8080' },
  },
};
