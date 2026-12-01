import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const webRoot = resolve(__dirname, '..');
const outDir = resolve(webRoot, '.test-dist');
const tscScript = resolve(webRoot, 'node_modules', 'typescript', 'bin', 'tsc');

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

try {
  execFileSync(
    process.execPath,
    [
      tscScript,
      '--outDir',
      outDir,
      '--rootDir',
      resolve(webRoot, 'src'),
      '--module',
      'commonjs',
      '--moduleResolution',
      'node',
      '--target',
      'ES2022',
      '--esModuleInterop',
      '--skipLibCheck',
      '--strict',
      resolve(webRoot, 'src', 'types', 'reconciliation.ts'),
      resolve(webRoot, 'src', 'utils', 'sanitizer.ts'),
      resolve(webRoot, 'src', 'utils', 'quantityEngine.ts'),
      resolve(webRoot, 'src', 'utils', 'discrepancyClassifier.ts'),
      resolve(webRoot, 'src', 'utils', 'engine.ts'),
    ],
    { cwd: webRoot, stdio: 'inherit' }
  );

  writeFileSync(
    resolve(outDir, 'package.json'),
    JSON.stringify({ type: 'commonjs' }, null, 2),
    'utf8'
  );

  execFileSync(process.execPath, ['--test', resolve(__dirname, 'core.test.mjs')], {
    cwd: webRoot,
    stdio: 'inherit',
  });
} finally {
  rmSync(outDir, { recursive: true, force: true });
}
