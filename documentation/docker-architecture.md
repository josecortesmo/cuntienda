# Arquitectura Docker del monorepo — Cuntienda

Documento de referencia de la orquestación. Mantener sincronizado con
`docker-compose*.yml` y `apps/*/Dockerfile`.

## 1. Decisiones

| Decisión | Elección | Motivo |
|---|---|---|
| Monorepo | Un repositorio, apps **autocontenidas** | Cada app tiene su `package.json`/`node_modules`; Docker no necesita resolver un workspace hoisteado. Es el patrón del monorepo de referencia (`hybuso`). |
| Web | React + Vite | SPA estática; Dockerfile multi-stage `node` → `nginx`. |
| Móvil | Expo (React Native) | Metro en contenedor; binarios iOS/Android en host/EAS. |
| Escritorio | Electron + React + Vite | Mismo React/Vite del web, sin toolchain extra. Contenedor solo empaqueta. |
| Backend | NestJS (API REST) | Definido en los requerimientos. |
| BD | PostgreSQL 16 | Definido en los requerimientos. |
| CORS | Proxy `/api` en Vite (dev) y nginx (prod) | Evita CORS entre cliente y API; la API además restringe por `CORS_ORIGIN`. |

## 2. Estructura

```
cuntienda/
├─ apps/
│  ├─ api/              NestJS — API REST (3000 interno)
│  ├─ web/              React + Vite (5180 dev, nginx 80 prod)
│  ├─ mobile/           Expo — capa preparada, profile "mobile"
│  └─ desktop/          Electron — capa preparada, profile "desktop-build"
├─ documentation/
├─ scripts/
│  └─ docker-ensure-deps.sh   instalación de deps idempotente en contenedor
├─ .env.example
├─ docker-compose.yml          desarrollo
├─ docker-compose.prod.yml     producción con build
└─ docker-compose.client.yml   instalación sin código (imágenes preconstruidas)
```

## 3. Servicios y puertos

| Servicio | Contenedor | Host (dev) | Host (prod) | Healthcheck |
|---|---|---|---|---|
| `db` | `cuntienda-db` | `5435` | no expuesto | `pg_isready` |
| `api` | `cuntienda-api` | `3100` → 3000 | `3101` → 3000 | `GET /api/health` (valida BD) |
| `web` | `cuntienda-web` | `5180` | `8180` → 80 | `GET /healthz` |
| `mobile` (profile) | `cuntienda-mobile` | `8081` | — | Metro |
| `desktop-build` (profile) | `cuntienda-desktop-build` | — | — | artefactos |

Los puertos están desplazados respecto al monorepo `hybuso` (3000/4200/5432) para
que ambos puedan correr a la vez sin colisión.

## 4. Comandos

```bash
# Preparar entorno
cp .env.example .env      # editar DB_PASSWORD obligatoriamente

# Desarrollo (api + web + db)
docker compose up --build

# Solo base de datos (para correr api/web en el host)
docker compose up -d db

# Perfiles opcionales
docker compose --profile mobile up mobile
docker compose --profile desktop-build run --rm desktop-build

# Producción local
docker compose -f docker-compose.prod.yml up -d --build

# Instalación en host sin código
docker compose -f docker-compose.client.yml up -d
```

URLs de desarrollo: web `http://localhost:5180`, API `http://localhost:3100/api/health`.

> **Importante:** dev y prod usan los mismos nombres de contenedor (`cuntienda-db`,
> `cuntienda-api`, `cuntienda-web`) y el mismo volumen `cuntienda_pgdata`. No se pueden
> levantar a la vez en la misma máquina: bajar uno antes de levantar el otro. La instalación
> cliente sí usa nombres y volumen propios (`cuntienda-client-*`, `cuntienda_client_pgdata`).

### Imágenes

| Entorno | Tag |
|---|---|
| Desarrollo | `cuntienda-api`, `cuntienda-web` (nombre de proyecto Compose) |
| Producción / cliente | `cuntienda-api:prod`, `cuntienda-web:prod` |

Los tags de producción son distintos a propósito: con `:latest` el build de producción
sobrescribía la imagen de desarrollo y el contenedor de dev arrancaba con nginx en lugar
de Vite (fallo detectado en verificación).

## 5. Capas del Dockerfile (contrato común)

Todo Dockerfile de app expone estas capas, en este orden:

1. `base` — imagen Node fija (`node:22-alpine`) y `WORKDIR /app`.
2. `dependencies` — `npm ci` usando solo `package*.json` (cache por lockfile).
3. `development` — `node_modules` de la capa anterior + código; lo usa `docker-compose.yml`.
4. `build` — compila el artefacto.
5. `production` — imagen final mínima; la usa `docker-compose.prod.yml`.

Reglas:

- `.dockerignore` por app (excluye `node_modules`, `dist`, `.env`).
- La versión de Node se fija en una sola imagen por app; no se usan `latest`.
- `production` no lleva devDependencies ni código fuente.
- Sin secretos en `ARG`/`ENV` del Dockerfile: todo por `.env` en tiempo de ejecución.

## 6. Dependencias y bind mounts (Windows)

`node_modules` vive en un volumen Docker con nombre; el bind mount del código lo
oculta al recrear el contenedor. `scripts/docker-ensure-deps.sh` compara el hash de
`package-lock.json` con un sello dentro del volumen y reinstala solo si cambió.

Vite corre con `CHOKIDAR_USEPOLLING`/`WATCHPACK_POLLING` porque los eventos del
filesystem no atraviesan bind mounts de Windows.

`.gitattributes` fuerza `eol=lf` en `*.sh` y `*.yml`: con CRLF, `sh` falla dentro
del contenedor (fallo real del monorepo de referencia).

## 7. Crear cada aplicación cuando toque

| App | Comando base | Después |
|---|---|---|
| api | ya existe esqueleto | añadir módulos en `src/`, manteniendo el prefijo global `api` |
| web | ya existe esqueleto | añadir rutas/componentes en `src/` |
| mobile | `npx create-expo-app@latest . --template blank-typescript` | `docker compose --profile mobile up mobile` |
| desktop | `npm create @quick-start/electron@latest . -- --template react-ts` | `npm run dist` en host; `dist:linux` en contenedor |

Al añadir una app nueva, el checklist es: carpeta en `apps/`, `Dockerfile` con las
5 capas, `.dockerignore`, servicio en los tres compose, puerto libre y healthcheck.

## 8. Pendientes (no bloquean el scaffold)

- Sin `prisma`/migraciones: no hay modelo de datos aprobado todavía (ver
  `documentation/functional-requirements.md`, sección 10).
- Sin autenticación implementada: solo el endpoint de salud.
- Sin TLS/reverse proxy delante de nginx: en despliegue real falta un terminador
  HTTPS (Traefik, Caddy o el balanceador del proveedor).
- Sin backup automatizado de `pgdata`.
