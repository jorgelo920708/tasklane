const { spawnSync } = require('node:child_process');
const { chromium } = require('playwright');
const result = spawnSync(
  process.execPath,
  [
    'node_modules/@angular/cli/bin/ng.js',
    'test',
    '--watch=false',
    '--browsers=ChromeHeadlessTaskLane',
    '--runner-config=karma.conf.cjs',
    ...process.argv.slice(2),
  ],
  { stdio: 'inherit', env: { ...process.env, CHROME_BIN: chromium.executablePath() } },
);
process.exit(result.status ?? 1);
