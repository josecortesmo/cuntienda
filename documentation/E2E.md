# E2E — Scaffold Docker del monorepo

Fecha: 2026-12-01 · Entorno: Windows 11 + Docker 29.7.2 (Linux engine) + Compose v5.5.1
Alcance verificado: `docker-compose.yml` (dev), `docker-compose.prod.yml`, `docker-compose.client.yml`,
capas `apps/api` y `apps/web`, script `scripts/docker-ensure-deps.sh`.

## 1. Validación de los tres compose

```bash
docker compose config --quiet                      # exit 0
docker compose -f docker-compose.prod.yml config --quiet   # exit 0
docker compose -f docker-compose.client.yml config --quiet # exit 0
```

## 2. Build de imágenes

```bash
docker compose build           # cuntienda-api, cuntienda-web -> OK
docker compose up -d           # exit 0
```

| Servicio | Estado observado |
|---|---|
| db | `Up (healthy)` — `pg_isready` |
| api | `Up (healthy)` — `GET /api/health` valida `SELECT 1` contra PostgreSQL |
| web | `Up` — Vite dev server en 5180 |

## 3. Happy path API

```bash
GET http://localhost:3100/api/health        # 200
# {"status":"ok","api":"up","db":"up","timestamp":"..."}
GET http://localhost:5180/api/health        # 200 (proxy de Vite -> api:3000)
GET http://localhost:5180/                  # 200 (SPA)
```

## 4. Happy path UI — navegador visible (Chromium), por viewport

| Viewport | Estado API/BD en pantalla | `scrollWidth == clientWidth` | Overflow horizontal | Captura |
|---|---|---|---|---|
| 390×844 | API operativa · Base de datos conectada | 390 = 390 | No | `evidence/e2e-dev-mobile-390.png` |
| 768×1024 | API operativa · Base de datos conectada | 768 = 768 | No | `evidence/e2e-dev-tablet-768.png` |
| 1440×900 | API operativa · Base de datos conectada | 1440 = 1440 | No | `evidence/e2e-dev-desktop-1440.png` |

Consola: `0 errores` tras añadir el favicon embebido (antes: 404 de `/favicon.ico`).

## 5. Happy path producción (nginx + build estático)

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

| Comprobación | Resultado |
|---|---|
| `api` / `db` / `web` | `Up (healthy)` |
| `GET http://localhost:3101/api/health` | `{"status":"ok","api":"up","db":"up",...}` |
| `GET http://localhost:8180/healthz` | `200 ok` |
| `GET http://localhost:8180/api/health` | 200 (proxy nginx → `api:3000`) |
| Cabeceras de seguridad | `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy` |
| UI en navegador 1440 | Sin overflow, estados correctos, `0 errores` de consola (`evidence/e2e-prod-1440.png`) |

## 6. Happy path instalación cliente (imágenes preconstruidas, sin código)

```bash
docker compose -f docker-compose.client.yml up -d
```

| Comprobación | Resultado |
|---|---|
| Contenedores `cuntienda-client-*` | `Up (healthy)` los tres |
| `GET http://localhost:8180/api/health` | 200 con `db: up` |
| `GET http://localhost:8180/healthz` | 200 |
| Volumen | `cuntienda_client_pgdata` propio (no comparte con dev/prod) |

## 7. Defectos encontrados y corregidos durante la verificación

| # | Síntoma | Causa | Corrección |
|---|---|---|---|
| 1 | `EACCES` al compilar en `apps/api` dentro del contenedor | `dist/` del host visible por el bind mount | Volumen `cuntienda_api_dist` para aislar la salida del contenedor |
| 2 | `EBUSY: rmdir '/app/dist'` | `deleteOutDir: true` sobre un punto de montaje | `deleteOutDir: false` en `apps/api/nest-cli.json` (el `dist` del contenedor es propio) |
| 3 | `sh: npm: not found` en `web` | Prod y dev compartían el tag `cuntienda-web:latest` | Imágenes de producción con tag propio `:prod` (compose prod y client) |
| 4 | Build de producción sin `dist` | `tsconfig.tsbuildinfo` del host copiado al contexto hacía que `tsc` no emitiera | `*.tsbuildinfo` en `apps/api/.dockerignore` |
| 5 | 404 de `/favicon.ico` | Sin favicon declarado | Favicon SVG embebido en `apps/web/index.html` |

## 8. No ejecutado (justificado)

| Pieza | Motivo |
|---|---|
| `apps/mobile` (Expo) | Capa sin app generada: falta `package.json` (se crea con `npx create-expo-app`). Dockerfile y servicio `profile: mobile` validados por configuración, no por ejecución. |
| `apps/desktop` (Electron) | Capa sin app generada; el empaquetado requiere `electron-builder` y código inexistente todavía. |

## 9. Veredicto

**PASS** para db + api + web en desarrollo, producción (build + nginx) e instalación cliente.
Sin errores de consola, sin overflow horizontal en móvil/tablet/desktop y con healthchecks
encadenados (web depende de api sana, api depende de db sana).

Pendiente real (fuera de este alcance): generar las apps móvil y escritorio y repetir su
verificación; añadir TLS/reverse proxy delante de nginx para despliegue público.
