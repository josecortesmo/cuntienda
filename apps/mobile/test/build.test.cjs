const { test } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const path = require('node:path');

const BUILD_PATH = path.resolve(__dirname, '..', 'build.cjs');

function runBuild(spawnResults, envOrigin) {
  const calls = [];
  const logs = [];
  const exitCodes = [];
  const originalLoad = Module._load;
  const originalExit = process.exit;
  const originalLog = console.log;
  const originalError = console.error;
  const hadOrigin = Object.prototype.hasOwnProperty.call(process.env, 'VITE_PUBLIC_API_ORIGIN');
  const previousOrigin = process.env.VITE_PUBLIC_API_ORIGIN;
  let spawnIndex = 0;

  if (envOrigin === undefined) delete process.env.VITE_PUBLIC_API_ORIGIN;
  else process.env.VITE_PUBLIC_API_ORIGIN = envOrigin;

  delete require.cache[BUILD_PATH];
  Module._load = function (request, parent, isMain) {
    if (request === 'node:child_process') {
      return {
        spawnSync: (command, args, options) => {
          calls.push({ command, args, options });
          const result = spawnResults[Math.min(spawnIndex, spawnResults.length - 1)];
          spawnIndex += 1;
          return result;
        },
      };
    }
    return originalLoad.call(this, request, parent, isMain);
  };
  process.exit = (code) => {
    exitCodes.push(code);
    throw new Error(`exit:${code}`);
  };
  console.log = (...args) => logs.push(args.join(' '));
  console.error = (...args) => logs.push(args.join(' '));

  let thrown = null;
  try {
    require(BUILD_PATH);
  } catch (error) {
    thrown = error;
  } finally {
    Module._load = originalLoad;
    process.exit = originalExit;
    console.log = originalLog;
    console.error = originalError;
    if (hadOrigin) process.env.VITE_PUBLIC_API_ORIGIN = previousOrigin;
    else delete process.env.VITE_PUBLIC_API_ORIGIN;
  }

  return { calls, logs, exitCodes, thrown };
}

test('compila la web con TypeScript y Vite usando la API local por defecto', () => {
  const { calls, logs, exitCodes, thrown } = runBuild([{ status: 0 }, { status: 0 }], undefined);

  assert.equal(thrown, null);
  assert.deepEqual(exitCodes, []);
  assert.equal(calls.length, 2);
  assert.ok(calls[0].args[0].endsWith(path.join('web', 'node_modules', 'typescript', 'bin', 'tsc')));
  assert.deepEqual(calls[0].args.slice(1), ['--noEmit']);
  assert.ok(calls[1].args[0].endsWith(path.join('web', 'node_modules', 'vite', 'bin', 'vite.js')));
  assert.deepEqual(calls[1].args.slice(1, 3), ['build', '--outDir']);
  assert.equal(calls[1].args[4], '--emptyOutDir');
  assert.equal(calls[0].options.env.VITE_PUBLIC_API_ORIGIN, 'http://127.0.0.1:3100');
  assert.equal(calls[0].options.stdio, 'inherit');
  assert.ok(logs.some((line) => line.includes('API: http://127.0.0.1:3100')));
  assert.ok(logs.some((line) => line.includes('Archivos generados en')));
});

test('respeta VITE_PUBLIC_API_ORIGIN cuando se define', () => {
  const { calls, logs, thrown } = runBuild([{ status: 0 }, { status: 0 }], 'https://api.example.test');

  assert.equal(thrown, null);
  assert.equal(calls[0].options.env.VITE_PUBLIC_API_ORIGIN, 'https://api.example.test');
  assert.ok(logs.some((line) => line.includes('API: https://api.example.test')));
});

test('termina con codigo 1 si el proceso hijo no se puede lanzar', () => {
  const { logs, exitCodes, thrown } = runBuild([{ error: new Error('spawn fallo') }], undefined);

  assert.deepEqual(exitCodes, [1]);
  assert.match(thrown.message, /exit:1/);
  assert.ok(logs.includes('spawn fallo'));
});

test('termina con el codigo de salida del proceso hijo cuando falla', () => {
  const { exitCodes, thrown } = runBuild([{ status: 0 }, { status: 3 }], undefined);

  assert.deepEqual(exitCodes, [3]);
  assert.match(thrown.message, /exit:3/);
});

test('usa codigo 1 cuando el proceso hijo falla sin codigo de salida', () => {
  const { exitCodes, thrown } = runBuild([{ status: undefined }], undefined);

  assert.deepEqual(exitCodes, [1]);
  assert.match(thrown.message, /exit:1/);
});
