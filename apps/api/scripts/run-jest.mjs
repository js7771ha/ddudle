import { spawnSync } from 'node:child_process';

const passthroughArgs = process.argv.slice(2);
const jestArgs = passthroughArgs[0] === '--' ? passthroughArgs.slice(1) : passthroughArgs;

const result = spawnSync('jest', jestArgs, {
  stdio: 'inherit',
  shell: true,
});

if (result.error) {
  throw result.error;
}

process.exit(result.status ?? 1);
