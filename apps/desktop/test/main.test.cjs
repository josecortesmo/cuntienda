const { test } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const path = require('node:path');

const MAIN_PATH = path.resolve(__dirname, '..', 'main.cjs');

function createHarness() {
  const windows = [];
  const state = {
    windows,
    quitCalls: 0,
    registered: null,
    protocolScheme: null,
    protocolHandler: null,
    permissionRequest: null,
    permissionCheck: null,
    netFetchCalls: [],
    netFetch: async () => new Response('ok', { status: 200 }),
    whenReadyResult: null,
    loadUrlResult: Promise.resolve(),
    appEvents: {},
  };

  class FakeWindow {
    constructor(options) {
      this.options = options;
      this.loaded = null;
      this.openHandler = null;
      this.navigateHandler = null;
      windows.push(this);
    }

    get webContents() {
      const self = this;
      return {
        setWindowOpenHandler: (handler) => {
          self.openHandler = handler;
        },
        on: (event, handler) => {
          if (event === 'will-navigate') self.navigateHandler = handler;
        },
      };
    }

    loadURL(url) {
      this.loaded = url;
      return state.loadUrlResult;
    }
  }

  FakeWindow.getAllWindows = () => windows;

  const app = {
    whenReady: () => state.whenReadyResult ?? Promise.resolve(),
    on: (event, handler) => {
      state.appEvents[event] = handler;
    },
    quit: () => {
      state.quitCalls += 1;
    },
  };

  const protocol = {
    registerSchemesAsPrivileged: (value) => {
      state.registered = value;
    },
    handle: (scheme, handler) => {
      state.protocolScheme = scheme;
      state.protocolHandler = handler;
    },
  };

  const net = {
    fetch: (url) => {
      state.netFetchCalls.push(url);
      return state.netFetch(url);
    },
  };

  const session = {
    defaultSession: {
      setPermissionRequestHandler: (handler) => {
        state.permissionRequest = handler;
      },
      setPermissionCheckHandler: (handler) => {
        state.permissionCheck = handler;
      },
    },
  };

  return { state, electron: { app, BrowserWindow: FakeWindow, protocol, net, session } };
}

async function loadMain(electron, pathMock) {
  const originalLoad = Module._load;
  const originalError = console.error;
  const errorLogs = [];

  delete require.cache[MAIN_PATH];
  Module._load = function (request, parent, isMain) {
    if (request === 'electron') return electron;
    if (request === 'node:path' && pathMock) return pathMock;
    return originalLoad.call(this, request, parent, isMain);
  };
  console.error = (...args) => errorLogs.push(args.join(' '));

  try {
    require(MAIN_PATH);
    await new Promise((resolve) => setImmediate(resolve));
    await new Promise((resolve) => setImmediate(resolve));
  } finally {
    Module._load = originalLoad;
    console.error = originalError;
  }

  return errorLogs;
}

async function setupHandler(options = {}) {
  const harness = createHarness();
  const errors = await loadMain(harness.electron, options.pathMock);
  return {
    state: harness.state,
    handler: harness.state.protocolHandler,
    errors,
  };
}

function request(url, method = 'GET', headers = {}, body = null) {
  return {
    url,
    method,
    headers: new Headers(headers),
    arrayBuffer: async () => body ?? new ArrayBuffer(0),
  };
}

test('registra el esquema, los permisos y crea la ventana principal', async () => {
  const harness = createHarness();
  const errors = await loadMain(harness.electron);
  const { state } = harness;

  assert.deepEqual(errors, []);
  assert.equal(state.registered.length, 1);
  assert.equal(state.registered[0].scheme, 'cuntienda');
  assert.equal(state.registered[0].privileges.standard, true);
  assert.equal(state.registered[0].privileges.secure, true);
  assert.equal(state.registered[0].privileges.supportFetchAPI, true);
  assert.equal(state.protocolScheme, 'cuntienda');
  assert.equal(typeof state.protocolHandler, 'function');

  assert.equal(state.windows.length, 1);
  const window = state.windows[0];
  assert.equal(window.options.width, 1280);
  assert.equal(window.options.height, 800);
  assert.equal(window.options.minWidth, 800);
  assert.equal(window.options.minHeight, 600);
  assert.equal(window.options.title, 'CUNTienda');
  assert.equal(window.options.autoHideMenuBar, true);
  assert.equal(window.options.backgroundColor, '#ffffff');
  assert.equal(window.options.webPreferences.nodeIntegration, false);
  assert.equal(window.options.webPreferences.contextIsolation, true);
  assert.equal(window.options.webPreferences.sandbox, true);
  assert.equal(window.options.webPreferences.webSecurity, true);
  assert.equal(window.loaded, 'cuntienda://local/');

  assert.deepEqual(window.openHandler(), { action: 'deny' });

  let prevented = false;
  window.navigateHandler({
    preventDefault: () => {
      prevented = true;
    },
  });
  assert.equal(prevented, true);

  let allowed = true;
  state.permissionRequest(null, 'camera', (value) => {
    allowed = value;
  });
  assert.equal(allowed, false);
  assert.equal(state.permissionCheck(), false);
});

test('la reactivacion crea ventana solo si no hay ninguna abierta', async () => {
  const harness = createHarness();
  await loadMain(harness.electron);
  const { state } = harness;

  assert.equal(typeof state.appEvents.activate, 'function');
  state.windows.length = 0;
  state.appEvents.activate();
  assert.equal(state.windows.length, 1);
  state.appEvents.activate();
  assert.equal(state.windows.length, 1);
});

test('cierra la aplicacion al cerrar ventanas salvo en macOS', async () => {
  const harness = createHarness();
  await loadMain(harness.electron);
  const { state } = harness;
  const originalPlatform = Object.getOwnPropertyDescriptor(process, 'platform');

  try {
    state.appEvents['window-all-closed']();
    assert.equal(state.quitCalls, 1);

    Object.defineProperty(process, 'platform', { value: 'darwin', configurable: true });
    state.appEvents['window-all-closed']();
    assert.equal(state.quitCalls, 1);
  } finally {
    Object.defineProperty(process, 'platform', originalPlatform);
  }
});

test('si whenReady falla registra el error y cierra la aplicacion', async () => {
  const harness = createHarness();
  harness.state.whenReadyResult = Promise.reject(new Error('boot roto'));
  const errors = await loadMain(harness.electron);

  assert.equal(harness.state.quitCalls, 1);
  assert.ok(errors.some((line) => line.includes('Error de inicializaci')));
  assert.ok(errors.some((line) => line.includes('boot roto')));
});

test('si la ventana no carga registra el error y cierra la aplicacion', async () => {
  const harness = createHarness();
  harness.state.loadUrlResult = Promise.reject(new Error('carga rota'));
  const errors = await loadMain(harness.electron);

  assert.equal(harness.state.quitCalls, 1);
  assert.ok(errors.some((line) => line.includes('carga rota')));
});

test('rechaza peticiones con host distinto de local', async () => {
  const { handler } = await setupHandler();
  const response = await handler(request('cuntienda://otro/api/health'));

  assert.equal(response.status, 403);
  assert.equal(await response.text(), 'Acceso no permitido');
});

test('reenvia las peticiones /api a la API local y sanea cabeceras', async () => {
  const originalFetch = globalThis.fetch;
  const fetchCalls = [];
  globalThis.fetch = async (url, options) => {
    fetchCalls.push({ url, options });
    return new Response(JSON.stringify({ status: 'ok' }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  };

  try {
    const { handler } = await setupHandler();
    const response = await handler(
      request(
        'cuntienda://local/api/health?full=1',
        'GET',
        { accept: 'application/json', authorization: 'Bearer abc' },
      ),
    );

    assert.equal(fetchCalls.length, 1);
    assert.equal(fetchCalls[0].url, 'http://127.0.0.1:3100/api/health?full=1');
    assert.equal(fetchCalls[0].options.method, 'GET');
    assert.equal(fetchCalls[0].options.redirect, 'error');
    assert.equal(fetchCalls[0].options.body, undefined);
    assert.equal(fetchCalls[0].options.headers.get('accept'), 'application/json');
    assert.equal(fetchCalls[0].options.headers.get('authorization'), 'Bearer abc');
    assert.equal(fetchCalls[0].options.headers.get('content-type'), null);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.deepEqual(await response.json(), { status: 'ok' });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('reenvia el cuerpo en metodos de escritura y omite respuestas 204', async () => {
  const originalFetch = globalThis.fetch;
  const fetchCalls = [];
  globalThis.fetch = async (url, options) => {
    fetchCalls.push({ url, options });
    return new Response(null, { status: 204 });
  };

  try {
    const { handler } = await setupHandler();
    const payload = new TextEncoder().encode('{"email":"a@b.co"}').buffer;
    const response = await handler(
      request('cuntienda://local/api/auth/login', 'POST', { 'content-type': 'application/json' }, payload),
    );

    assert.equal(fetchCalls[0].options.method, 'POST');
    assert.ok(fetchCalls[0].options.body instanceof ArrayBuffer);
    assert.equal(fetchCalls[0].options.body.byteLength, payload.byteLength);
    assert.equal(response.status, 204);
    assert.equal(response.body, null);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('omite el cuerpo en respuestas HEAD', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('ignorado', { status: 200 });

  try {
    const { handler } = await setupHandler();
    const response = await handler(request('cuntienda://local/api/health', 'HEAD'));

    assert.equal(response.status, 200);
    assert.equal(response.body, null);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('sirve index.html con cabeceras de seguridad para la raiz', async () => {
  const { state, handler } = await setupHandler();
  state.netFetch = async () => new Response('<html>ok</html>', { status: 200 });

  const response = await handler(request('cuntienda://local/'));

  assert.equal(state.netFetchCalls.length, 1);
  assert.ok(state.netFetchCalls[0].startsWith('file:///'));
  assert.ok(state.netFetchCalls[0].endsWith('/dist/index.html'));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.match(response.headers.get('content-security-policy'), /default-src 'self'/);
  assert.equal(await response.text(), '<html>ok</html>');
});

test('sirve archivos estaticos desde dist', async () => {
  const { state, handler } = await setupHandler();
  state.netFetch = async () => new Response('js', { status: 200 });

  const response = await handler(request('cuntienda://local/assets/app.js'));

  assert.ok(state.netFetchCalls[0].endsWith('/dist/assets/app.js'));
  assert.equal(response.status, 200);
  assert.equal(await response.text(), 'js');
});

test('rechaza rutas con caracteres prohibidos, traversal y rutas absolutas', async () => {
  const { handler } = await setupHandler();

  assert.equal((await handler(request('cuntienda://local/a%5Cb'))).status, 403);
  assert.equal((await handler(request('cuntienda://local/a%00b'))).status, 403);

  const parent = await handler(request('cuntienda://local/..%2F'));
  assert.equal(parent.status, 403);
  assert.equal(await parent.text(), 'Ruta no permitida');

  const traversal = await handler(request('cuntienda://local/..%2F..%2Fsecreto'));
  assert.equal(traversal.status, 403);
  assert.equal(await traversal.text(), 'Ruta no permitida');

  const realPath = require('node:path');
  const pathMock = {
    join: realPath.join,
    resolve: realPath.resolve,
    relative: () => 'C:\\absoluto\\archivo',
    sep: realPath.sep,
    isAbsolute: realPath.isAbsolute,
  };
  const { handler: absoluteHandler } = await setupHandler({ pathMock });
  const absolute = await absoluteHandler(request('cuntienda://local/index.html'));
  assert.equal(absolute.status, 403);
});

test('responde 502 si falla la comunicacion con la API o el archivo', async () => {
  const { state, handler } = await setupHandler();
  state.netFetch = async () => {
    throw new Error('sin red');
  };
  const logged = [];
  const originalError = console.error;
  console.error = (...args) => logged.push(args.join(' '));

  try {
    const response = await handler(request('cuntienda://local/index.html'));

    assert.equal(response.status, 502);
    assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
    assert.deepEqual(await response.json(), { message: 'Recurso o servicio no disponible' });
    assert.ok(logged.some((line) => line.includes('sin red')));
  } finally {
    console.error = originalError;
  }
});
