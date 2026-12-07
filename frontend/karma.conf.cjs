module.exports = (configuration) =>
  configuration.set({
    frameworks: ['jasmine'],
    plugins: ['karma-jasmine', 'karma-chrome-launcher', 'karma-coverage'],
    reporters: ['progress', 'coverage'],
    customLaunchers: {
      ChromeHeadlessTaskLane: {
        base: 'ChromeHeadless',
        flags: ['--no-sandbox', '--disable-dev-shm-usage'],
      },
    },
    coverageReporter: {
      dir: 'coverage',
      reporters: [{ type: 'html' }, { type: 'lcovonly' }, { type: 'text-summary' }],
      check: { global: { statements: 85, lines: 85, functions: 85, branches: 80 } },
    },
  });
