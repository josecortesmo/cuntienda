
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const webRoot = path.resolve(__dirname, '../web');
const outputDir = path.resolve(__dirname, 'dist');

const env = {
  ...process.env,
  VITE_PUBLIC_API_ORIGIN: '',
};

function runNode(script, args = []) {
  const result = spawnSync(
    process.execPath,
    [path.join(webRoot, script), ...args],
    {
      cwd: webRoot,
      env,
      stdio: 'inherit',
    }
  );

  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

console.log('[CUNTienda] Verificando TypeScript...');

runNode(
  'node_modules/typescript/bin/tsc',
  ['--noEmit']
);

console.log('[CUNTienda] Compilando React para escritorio...');

runNode(
  'node_modules/vite/bin/vite.js',
  [
    'build',
    '--outDir',
    outputDir,
    '--emptyOutDir',
  ]
);

console.log('[CUNTienda] Compilación de escritorio completada.');
console.log(`[CUNTienda] Archivos generados en: ${outputDir}`);
