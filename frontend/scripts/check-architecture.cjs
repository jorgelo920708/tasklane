const { readFileSync, readdirSync, existsSync } = require('node:fs');
const { join, relative } = require('node:path');
function files(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(join(directory, entry.name)) : [join(directory, entry.name)],
  );
}
const failures = [];
for (const path of files('src/app')) {
  if (path.endsWith('.component.ts') || path === 'src/app/app.ts') {
    const base = path.slice(0, -3);
    for (const extension of ['html', 'scss', 'spec.ts'])
      if (!existsSync(base + '.' + extension)) failures.push(path + ' is missing ' + extension);
  }
  if (path.endsWith('.ts')) {
    const source = readFileSync(path, 'utf8');
    if (
      (path.includes('/core/') || path.includes('/shared/')) &&
      /from\s+['"][^'"]*features\//.test(source)
    )
      failures.push(path + ' imports a feature from core/shared');
    if (
      (path.endsWith('.component.ts') || path.endsWith('.facade.ts')) &&
      /HttpClient|\.http(Client)?\./.test(source)
    )
      failures.push(path + ' performs HTTP outside a service');
  }
}
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log('Component files, core/shared boundaries, and HTTP boundaries checked.');
