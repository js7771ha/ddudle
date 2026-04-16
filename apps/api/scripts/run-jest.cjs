const { spawnSync } = require('node:child_process');

const jestBin = require.resolve('jest/bin/jest');
const forwardedArgs = process.argv.slice(2).filter((arg) => arg !== '--');

const result = spawnSync(process.execPath, [jestBin, ...forwardedArgs], {
  stdio: 'inherit',
});

if (result.error) {
  throw result.error;
}

process.exit(result.status ?? 1);
