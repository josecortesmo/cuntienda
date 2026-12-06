# Cuntienda

Aplicación multiplataforma de gestión para tienda de venta rápida: productos con costo,
precio y stock mínimo; ventas de mostrador (sin clientes) con indicadores; y administración
de usuarios del sistema.

Estado actual: **scaffold**. Está lista la orquestación Docker del monorepo y el esqueleto
funcional de `api` y `web` (solo endpoint de salud). Los requerimientos funcionales siguen
en definición.

## Stack

| Capa | Tecnología |
|---|---|
| Backend (`apps/api`) | NestJS · API REST · PostgreSQL 16 |
| Web (`apps/web`) | React + Vite (TypeScript) · nginx en producción |
| Móvil (`apps/mobile`) | Expo (React Native) |
| Escritorio (`apps/desktop`) | Electron + React + Vite |
| Orquestación | Docker Compose (dev / prod / instalación cliente) |

## Estructura

```
cuntienda/
├─ apps/
│  ├─ api/              API NestJS (puerto interno 3000)
│  ├─ web/              SPA React + Vite
│  ├─ mobile/           capa Expo (sin app generada todavía)
│  └─ desktop/          capa Electron (sin app generada todavía)
├─ documentation/
│  ├─ functional-requirements.md   requerimientos funcionales (borrador v0.3)
│  ├─ backend/                     documentación exclusiva del backend
│  │  ├─ README.md                 índice del backend
│  │  ├─ API-ENDPOINTS.md          inventario de endpoints y contratos
│  │  ├─ DATABASE-MODEL.md         modelo de datos, diagramas y DDL
│  │  ├─ QUALITY-PLAN.md           plan de calidad
│  │  ├─ TEST-PLAN.md              plan de pruebas
│  │  ├─ SECURITY-POLICY.md        política de seguridad
│  │  └─ ISO-COMPLIANCE.md         alineación ISO
│  ├─ docker-architecture.md       decisiones y contrato de capas Docker
│  └─ E2E.md                       evidencia de verificación
├─ scripts/
│  └─ docker-ensure-deps.sh        instalación de dependencias en contenedor
├─ docker-compose.yml              desarrollo
├─ docker-compose.prod.yml         producción con build
├─ docker-compose.client.yml       instalación sin código fuente
└─ .env.example                    plantilla de variables de entorno
```

Cada app es autocontenida (su propio `package.json` y `node_modules`): no hay workspace
hoisteado, así Docker no necesita resolver dependencias compartidas.

## Requisitos

- Docker Desktop (Compose v2) — único requisito para levantar el stack.
- Node.js 22+ solo si se ejecutan las apps fuera de Docker.

## Inicio rápido

```bash
# 1. Variables de entorno
cp .env.example .env      # editar DB_PASSWORD

# 2. Levantar desarrollo (db + api + web)
docker compose up --build
```

| Servicio | URL |
|---|---|
| Web | http://localhost:5180 |
| API (salud) | http://localhost:3100/api/health |
| Proxy API vía web | http://localhost:5180/api/health |
| PostgreSQL | `localhost:5435` (`DB_USER` / `DB_PASSWORD` de `.env`) |

## Comandos

| Objetivo | Comando |
|---|---|
| Desarrollo completo | `docker compose up --build` |
| Solo base de datos (apps en el host) | `docker compose up -d db` |
| Logs de un servicio | `docker compose logs -f api` |
| Rebuild de una app | `docker compose build api && docker compose up -d api` |
| Producción local | `docker compose -f docker-compose.prod.yml up -d --build` |
| Instalación sin código | `docker compose -f docker-compose.client.yml up -d` |
| Móvil (Metro en contenedor) | `docker compose --profile mobile up mobile` |
| Empaquetar escritorio (Linux) | `docker compose --profile desktop-build run --rm desktop-build` |
| Bajar todo | `docker compose down` |

### Calidad (dentro de `apps/api`)

| Objetivo | Comando |
|----------|---------|
| Lint | `npm run lint` |
| Formato | `npm run format` |
| Pruebas | `npm test` |
| Cobertura | `npm run test:cov` |
| Build | `npm run build` |

> Desarrollo y producción comparten nombres de contenedor y volumen de base de datos:
> no se levantan a la vez en la misma máquina. La instalación cliente sí es independiente
> (`cuntienda-client-*`, volumen `cuntienda_client_pgdata`).

## Variables de entorno

Definidas en `.env` (no versionado; plantilla en `.env.example`).

| Variable | Uso | Default |
|---|---|---|
| `DB_USER` / `DB_PASSWORD` / `DB_NAME` | Credenciales de PostgreSQL | `cuntienda` / `change-me` / `cuntienda` |
| `DB_PORT` | Puerto del host para la BD (dev) | `5435` |
| `API_PORT` | API en dev | `3100` |
| `WEB_PORT` | Web en dev | `5180` |
| `API_PROD_PORT` | API en prod/cliente | `3101` |
| `WEB_PROD_PORT` | Web en prod/cliente | `8180` |
| `CORS_ORIGIN` | Orígenes permitidos por la API (coma) | `http://localhost:5180` |
| `MOBILE_PORT` | Puerto de Metro | `8081` |

## Convenciones

- **Puertos desplazados** respecto al monorepo `hybuso` (3000/4200/5432) para poder correr ambos.
- **Imágenes:** dev usa `cuntienda-api` / `cuntienda-web`; prod y cliente usan `:prod`.
  Nunca `:latest` en producción: sobrescribiría la imagen de dev.
- **Dockerfiles** exponen siempre las capas `base → dependencies → development | build → production`.
- **`node_modules` y `dist` de la API** viven en volúmenes Docker; `docker-ensure-deps.sh`
  reinstala solo cuando cambia `package-lock.json`.
- **`.gitattributes`** fuerza `eol=lf` en `*.sh`, `*.yml` y `Dockerfile` (con CRLF, `sh` falla
  dentro del contenedor).
- Código en inglés; documentación y UI en español.

## Documentación

- [Requerimientos funcionales](documentation/functional-requirements.md) — alcance, módulos, RF y preguntas abiertas.
- [Documentación del backend](documentation/backend/README.md) — API, modelo, calidad, pruebas, seguridad e ISO.
- [Arquitectura Docker](documentation/docker-architecture.md) — decisiones, puertos, capas y cómo añadir una app.
- [E2E](documentation/E2E.md) — evidencia de la verificación vigente.
- [Móvil](apps/mobile/README.md) y [escritorio](apps/desktop/README.md) — cómo generar cada app.

## Siguientes pasos

1. Cerrar las preguntas abiertas de requerimientos (P1–P10) antes de implementar módulos.
2. Implementar el modelo con **Prisma** y sus migraciones (decisión del 2026-12-05).
3. Módulos de autenticación, productos, ventas y usuarios.
4. Generar las apps móvil y escritorio desde las capas ya preparadas.
5. TLS/reverse proxy delante de nginx y respaldo de la base de datos para despliegue real.
