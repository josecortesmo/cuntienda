
const { app, BrowserWindow, protocol, net, session } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const APP_URL = 'cuntienda://local/';
const API_ORIGIN = 'http://127.0.0.1:3100';
const WEB_ROOT = path.join(__dirname, 'dist');

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'cuntienda',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
    },
  },
]);

async function handleRequest(request) {
  try {
    const url = new URL(request.url);

    if (url.host !== 'local') {
      return new Response('Acceso no permitido', { status: 403 });
    }

    // Comunicación con el backend NestJS.
    if (url.pathname.startsWith('/api/')) {
      const headers = new Headers();

      for (const name of ['accept', 'content-type', 'authorization']) {
        const value = request.headers.get(name);

        if (value) {
          headers.set(name, value);
        }
      }

      const options = {
        method: request.method,
        headers,
        redirect: 'error',
      };

      if (!['GET', 'HEAD'].includes(request.method)) {
        options.body = await request.arrayBuffer();
      }

      const response = await fetch(
        `${API_ORIGIN}${url.pathname}${url.search}`,
        options
      );

      const noBody = [204, 205, 304].includes(response.status)
        || request.method === 'HEAD';

      return new Response(
        noBody ? null : await response.arrayBuffer(),
        {
          status: response.status,
          headers: {
            'content-type': 'application/json; charset=utf-8',
            'x-content-type-options': 'nosniff',
          },
        }
      );
    }

    // Cargar los archivos compilados de React.
    const pathname = decodeURIComponent(url.pathname);

    if (pathname.includes('\\') || pathname.includes('\0')) {
      return new Response('Ruta no permitida', { status: 403 });
    }

    const requestedPath =
      pathname === '/' ? '/index.html' : pathname;

    const filePath = path.resolve(WEB_ROOT, `.${requestedPath}`);
    const relativePath = path.relative(WEB_ROOT, filePath);

    if (
      relativePath === '..' ||
      relativePath.startsWith(`..${path.sep}`) ||
      path.isAbsolute(relativePath)
    ) {
      return new Response('Ruta no permitida', { status: 403 });
    }

    const response = await net.fetch(
      pathToFileURL(filePath).toString()
    );

    const headers = new Headers(response.headers);

    headers.set(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self'; style-src 'self'; " +
      "img-src 'self' data:; connect-src 'self'; object-src 'none'; " +
      "base-uri 'self'; frame-src 'none'"
    );

    headers.set('X-Content-Type-Options', 'nosniff');

    return new Response(response.body, {
      status: response.status,
      headers,
    });
  } catch (error) {
    console.error('Error de comunicación:', error.message);

    return new Response(
      JSON.stringify({ message: 'Recurso o servicio no disponible' }),
      {
        status: 502,
        headers: {
          'content-type': 'application/json; charset=utf-8',
        },
      }
    );
  }
}

// Gestionar errores durante el inicio de Electron.
function handleStartupError(error) {
  console.error('[CUNTienda] Error de inicialización:', error);
  app.quit();
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    title: 'CUNTienda',
    autoHideMenuBar: true,
    backgroundColor: '#ffffff',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
    },
  });

  window.webContents.setWindowOpenHandler(() => ({
    action: 'deny',
  }));

  window.webContents.on('will-navigate', (event) => {
    event.preventDefault();
  });

  window.loadURL(APP_URL).catch(handleStartupError);
}

app.whenReady()
  .then(() => {
    session.defaultSession.setPermissionRequestHandler(
      (_webContents, _permission, callback) => callback(false)
    );

    session.defaultSession.setPermissionCheckHandler(() => false);

    protocol.handle('cuntienda', handleRequest);

    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  })
  .catch(handleStartupError);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
