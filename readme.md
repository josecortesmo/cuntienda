
# CUNTienda

Sistema multiplataforma de gestión comercial orientado a la
salsamentaria La Granja, ubicada en el sector de Santa Cecilia,
Modelia, Bogotá, Colombia.

Proyecto académico de la asignatura Calidad de Software.

## 1. Objetivo

Facilitar la administración de productos, inventario, ventas de
mostrador, usuarios e indicadores de gestión mediante una solución
que permita consultar y actualizar la misma información desde
la web, dispositivos Android y equipos Windows.

## 2. Estado del proyecto

Implementado y validado en el entorno local:

- API NestJS con autenticación JWT, usuarios, productos, ventas,
  anulaciones (devoluciones), auditoría e indicadores.
- Aplicación web React con login, resumen, productos, ventas,
  usuarios y perfil, con interfaz responsiva.
- Clientes Android (Capacitor) y Windows (Electron) que reutilizan
  la web compilada.
- Pruebas unitarias con cobertura 100 % en web, API, Android y
  Windows; SonarQube con Quality Gates aprobados.
- Instalador NSIS de Windows y APK debug de Android generados.

Pendiente: despliegue definitivo (producción/HTTPS), firma e icono
propio del instalador, ejecución E2E en dispositivo Android y
pruebas integrales de negocio en ambiente real.

## 3. Stack tecnológico

| Componente | Tecnología |
|---|---|
| Backend | NestJS + TypeScript |
| API | REST + Swagger |
| Base de datos | PostgreSQL 16 |
| ORM | Prisma 6.19.3 |
| Web | React + Vite + TypeScript |
| Android | Capacitor 8.6.3 |
| Windows | Electron 45.6.1 |
| Empaquetado Windows | Electron Builder 26.18.0 + NSIS |
| Servidor web de producción | nginx |
| Autenticación | JWT |
| Protección de contraseñas | Argon2 |
| Infraestructura | Docker + Docker Compose |
| Control de versiones | Git + GitHub |
| Integración continua | GitHub Actions |
| Análisis estático | SonarQube Community Build |
| Automatización del análisis | SonarScanner CLI |
| Pruebas automatizadas | Jest (API) · Vitest (web) · Node test runner (Android/Windows) |
| Cobertura | 100 % en web, API, Android y Windows · reporte LCOV |
| Iconografía web | Lucide (`lucide-react`, ISC) |
| Calidad de código | ESLint + Prettier |

## 4. Arquitectura

### 4.1. Vista general

Monorepo multiaplicación: cada aplicación tiene su propio
`package.json`, dependencias y compilación. La interfaz React se
escribe una sola vez en `apps/web` y se reutiliza compilada en
Android y Windows; todas consumen la misma API REST.

```text
                 React + Vite + TypeScript
                      apps/web/src
                           |
            +--------------+--------------+
            |              |              |
           WEB          ANDROID         WINDOWS
      Vite (SPA)       Capacitor        Electron
            |              |              |
            +--------------+--------------+
                           |
                    API REST NestJS
                    (apps/api/src)
                           |
                        Prisma
                           |
                     PostgreSQL 16
```

Android y Windows incorporan la interfaz React compilada y no
requieren un servidor Vite activo. No se utiliza un workspace con
dependencias centralizadas.

### 4.2. Infraestructura general

| Pieza | Archivo / ubicación | Rol |
|---|---|---|
| Desarrollo | `docker-compose.yml` | `db` PostgreSQL 16 (`localhost:5435`); `api` NestJS (`localhost:3100` → 3000) que ejecuta `prisma migrate deploy` al iniciar; `web` Vite (`localhost:5180`, `VITE_API_URL=http://api:3000`) |
| Producción | `docker-compose.prod.yml` | `db` + `api` (imagen `cuntienda-api:prod`, `localhost:3101`) + `web` (imagen `cuntienda-web:prod` con nginx, `localhost:8180`) |
| Cliente | `docker-compose.client.yml` | Mismo stack de producción con contenedores y volúmenes propios |
| Calidad | `docker-compose.sonar.yml` | SonarQube Community (`localhost:9000`) + PostgreSQL propio |
| CI | `.github/workflows/ci.yml` | Job `api` en Ubuntu (lint, Jest + cobertura, build) y job `clients` en Windows (build web, sync Android y build Electron) |
| Scripts | `scripts/` | `docker-ensure-deps.sh` (dependencias dentro de contenedores) y `sonar-scan.sh` (pruebas, LCOV y escaneo Sonar) |

Volúmenes de desarrollo: `cuntienda_pgdata`, `cuntienda_api_node_modules`,
`cuntienda_api_dist`, `cuntienda_web_node_modules`.

### 4.3. API (`apps/api`)

- **Framework:** NestJS + TypeScript, prefijo global `/api`, Swagger en
  `/api/docs`, Helmet y CORS restringido por `CORS_ORIGIN`.
- **Arquitectura:** hexagonal (puertos y adaptadores) por módulo:
  `domain` (entidades, puertos de repositorio y reglas), `application`
  (servicios de caso de uso), `infrastructure` (repositorios Prisma y
  mappers) y `*.controller.ts` + DTOs con `class-validator`.
- **Módulos:** `auth`, `users`, `products`, `sales` (incluye
  devoluciones/anulaciones), `audit`, `health`, `common`, `config`, `prisma`.
- **Transversal:** `JwtAuthGuard` y `RolesGuard`, decoradores
  `@CurrentUser`/roles, `ValidationPipe` global, filtro global de
  excepciones, interceptor de logging con `x-correlation-id`, auditoría
  de escrituras, `Money` en centavos y errores de dominio.
- **Datos:** PostgreSQL 16 + Prisma 6; migraciones versionadas en
  `prisma/migrations` (incluye índices de rendimiento con `pg_trgm`).
- **Pruebas:** Jest, 29 suites / 184 pruebas, cobertura 100 %.

### 4.4. Aplicación web (`apps/web`)

- **Stack:** React 19 + Vite + TypeScript; SPA con rutas por hash.
- **Organización por funcionalidades:**
  - `src/app/`: layout (`AppShell` con sidebar y drawer móvil), routing
    y sesión (`useAuthSession`, `useSessionActivity`).
  - `src/features/`: `auth`, `catalog`, `dashboard`, `products`,
    `profile`, `sales`, `users`; cada una con `api`, `hooks`,
    `components`, `pages` y `model`.
  - `src/shared/`: cliente HTTP (`api`), sesión JWT con expiración por
    inactividad, sistema de diseño (`ui` + `styles`: tokens y capas CSS),
    utilidades, validación, máscaras de entrada e iconos Lucide.
- **Datos/estado:** estado local por página y hooks; `fetch` con Bearer
  JWT, timeout y evento global `cuntienda:unauthorized`.
- **UI:** tema obsidian + dorado, responsive (móvil/tablet/escritorio),
  tablas en tarjetas en móvil, drawer lateral en móvil.
- **Pruebas:** Vitest + Testing Library, 31 archivos / 342 pruebas,
  cobertura 100 %.

### 4.5. Aplicación Android (`apps/mobile`)

- **Arquitectura:** envoltura Capacitor 8.6.3 sobre la web compilada, sin
  lógica de negocio propia. `build.cjs` compila `apps/web` hacia
  `apps/mobile/dist` inyectando `VITE_PUBLIC_API_ORIGIN` y
  `cap sync android` copia los recursos al proyecto nativo (`android/`,
  WebView + `CapacitorHttp`).
- **Configuración:** `com.cuntienda.app`, compile/target SDK 36 (mínimo 24),
  Gradle 8.14.8, AGP 8.13.0.
- **API local:** por defecto `http://127.0.0.1:3100` con
  `adb reverse tcp:3100 tcp:3100`.
- **Artefacto:** APK debug en
  `android/app/build/outputs/apk/debug/app-debug.apk`.
- **Pruebas:** Node test runner sobre `build.cjs`, cobertura 100 %.

### 4.6. Aplicación Windows (`apps/desktop`)

- **Arquitectura:** Electron 45 con proceso principal `main.cjs`; el
  renderer es la web compilada en `dist`.
- **Proceso principal:** protocolo propio `cuntienda://local/` que sirve
  `dist` con CSP y redirige `/api/*` a la API local en
  `http://127.0.0.1:3100`.
- **Seguridad:** `nodeIntegration: false`, `contextIsolation: true`,
  `sandbox: true`, `webSecurity: true`, navegación externa bloqueada,
  ventanas nuevas denegadas y permisos rechazados.
- **Empaquetado:** electron-builder 26 → instalador NSIS x64
  (`release/CUNTienda-0.1.0-Windows-x64.exe`).
- **Pruebas:** Node test runner sobre `main.cjs` y `build.cjs`,
  cobertura 100 %.

### 4.7. Calidad y pruebas transversales

- Cobertura 100 % (líneas, ramas y funciones) en web, API, Android y Windows.
- SonarQube por aplicación (`cuntienda-web`, `cuntienda-api`,
  `cuntienda-mobile`, `cuntienda-desktop`) con Quality Gates aprobados
  (coverage ≥ 80 %, 0 bugs, 0 vulnerabilidades, 0 code smells, duplicación ≤ 3 %).
- Cobertura LCOV generada por cada app e integrada en `scripts/sonar-scan.sh`.
- Detalle: [Arquitectura API](documentation/backend/ARCHITECTURE.md),
  [Arquitectura Docker](documentation/docker-architecture.md),
  [Android](apps/mobile/README.md), [Windows](apps/desktop/README.md).

## 5. Estructura del repositorio

```text
cuntienda/
├── apps/
│   ├── api/
│   │   ├── src/
│   │   ├── prisma/
│   │   ├── test/
│   │   └── package.json
│   ├── web/
│   │   ├── src/
│   │   ├── vite.config.ts
│   │   └── package.json
│   ├── mobile/
│   │   ├── android/
│   │   ├── build.cjs
│   │   ├── capacitor.config.json
│   │   ├── package.json
│   │   └── README.md
│   └── desktop/
│       ├── main.cjs
│       ├── build.cjs
│       ├── package.json
│       └── README.md
├── documentation/
│   ├── backend/
│   ├── functional-requirements.md
│   ├── docker-architecture.md
│   ├── E2E.md
│   └── sonarqube.md
├── scripts/
│   ├── docker-ensure-deps.sh
│   └── sonar-scan.sh
├── .github/
│   └── workflows/
│       └── ci.yml
├── docker-compose.yml
├── docker-compose.prod.yml
├── docker-compose.client.yml
├── docker-compose.sonar.yml
├── sonar/*.properties
├── .env.example
├── .gitignore
└── readme.md
```

Cada aplicación cuenta con sus propios archivos package.json
y package-lock.json.

## 6. Requisitos del entorno

### Herramientas generales

- Git y Git Bash.
- Visual Studio Code.
- Docker Desktop.
- Docker Compose v2.

### Versiones verificadas durante el desarrollo

| Herramienta | Versión |
|---|---|
| Docker Engine | 27.2.0 |
| Docker Compose | 2.29.2-desktop.2 |
| Node.js del backend Docker | 22 |
| Node.js del host Windows | 26.14.0 |
| npm del host Windows | 12.2.3 |
| PostgreSQL | 16 |
| Android SDK | 36 |
| Java para Gradle | 21 |
| Gradle | 8.14.3 |
| SonarQube Community Build | 26.11.0.134175 |
| SonarScanner CLI | 8.5.0 |

Para ejecutar Android se requiere Android Studio y un emulador
o dispositivo físico con depuración USB habilitada.

Para generar el instalador Windows se utiliza un entorno
Windows de 64 bits.

Para ejecutar simultáneamente Docker y SonarQube se recomienda
asignar aproximadamente 6 GB de RAM a Docker.

## 7. Instalación inicial

Las siguientes instrucciones corresponden a un entorno nuevo.

### 7.1. Clonar el repositorio

```bash
git clone https://github.com/josecortesmo/cuntienda.git
cd cuntienda
```

Trabajar sobre la rama de desarrollo o una rama de trabajo
autorizada por el equipo.

### 7.2. Configurar las variables de entorno

Desde la raíz del repositorio:

```bash
node -e 'const fs = require("node:fs"); const crypto = require("node:crypto"); if (fs.existsSync(".env")) { console.log("El archivo .env ya existe; no se modifica."); } else { const template = fs.readFileSync(".env.example", "utf8"); const content = template.replace("DB_PASSWORD=change-me", "DB_PASSWORD=" + crypto.randomBytes(32).toString("hex")).replace("JWT_SECRET=", "JWT_SECRET=" + crypto.randomBytes(32).toString("hex")); fs.writeFileSync(".env", content, { flag: "wx" }); console.log("Archivo .env creado correctamente."); }'
```

Este procedimiento crea credenciales aleatorias para
PostgreSQL y JWT sin sobrescribir configuraciones existentes.

JWT_SECRET debe contener exactamente 64 caracteres
hexadecimales generados criptográficamente.

El archivo .env es privado y está excluido de Git.

Verificar las exclusiones:

```bash
git check-ignore -v .env
```

Validar la configuración Docker:

```bash
docker compose config --quiet
```

### 7.3. Iniciar PostgreSQL

```bash
docker compose up -d --wait db
```

### 7.4. Aplicar las migraciones de Prisma

Desde Git Bash:

```bash
MSYS2_ARG_CONV_EXCL='*' docker compose run --rm --build --no-deps api sh -c "sh /usr/local/bin/docker-ensure-deps.sh && npx prisma migrate deploy"
```

### 7.5. Inicializar los datos de desarrollo

Únicamente cuando corresponda preparar una base de datos nueva:

```bash
docker compose run --rm --no-deps api npm run prisma:seed
```

Consultar la configuración del seed para identificar
las credenciales iniciales.

No ejecutar el seed indiscriminadamente sobre bases de datos
que contengan información real.

### 7.6. Iniciar el backend

```bash
docker compose up -d api
```

Verificar los servicios:

```bash
docker compose ps
curl http://localhost:3100/api/health
```

La respuesta debe indicar que la API y PostgreSQL
se encuentran operativos.

### 7.7. Iniciar la aplicación web mediante Docker

```bash
docker compose up -d web
```

Acceder a:

http://localhost:5180

## 8. Servicios y puertos

| Servicio | Dirección |
|---|---|
| Web de desarrollo | http://localhost:5180 |
| API REST | http://localhost:3100/api |
| Healthcheck | http://localhost:3100/api/health |
| Swagger | http://localhost:3100/api/docs |
| PostgreSQL de desarrollo | localhost:5435 |
| API producción/cliente | http://localhost:3101/api |
| Web producción/cliente | http://localhost:8180 |
| SonarQube local | http://localhost:9000 |

## 9. Desarrollo de clientes multiplataforma

Instalar las dependencias de cada aplicación al preparar
un entorno nuevo o cuando sea necesario actualizar el
conjunto registrado de dependencias.

Desde la raíz:

```bash
npm --prefix apps/web ci
npm --prefix apps/mobile ci
npm --prefix apps/desktop ci
```

Android y Electron reutilizan el código fuente y las
dependencias de la aplicación web durante la compilación.

### 9.1. Desarrollo del backend desde Visual Studio Code

El backend se ejecuta principalmente dentro de Docker.

Para trabajar desde Visual Studio Code en Windows y
disponer de resolución local de módulos y tipos:

```bash
npm --prefix apps/api ci
npm --prefix apps/api run prisma:generate
```

Estas dependencias locales son opcionales y no reemplazan
las dependencias instaladas dentro de Docker.

También puede utilizarse la extensión Dev Containers
para conectarse al contenedor cuntienda-api y abrir /app.

Si npm bloquea scripts de instalación, revisar los paquetes
afectados antes de autorizar su ejecución.

No utilizar --force de forma indiscriminada.

### 9.2. Aplicación web

```bash
npm --prefix apps/web run dev
```

Disponible en http://localhost:5180.

No ejecutar simultáneamente Vite desde el host y el
contenedor web utilizando el mismo puerto.

Generar la compilación:

```bash
npm --prefix apps/web run build
```

### 9.3. Aplicación Android

```bash
npm --prefix apps/mobile run sync
npm --prefix apps/mobile run open
```

Conectar un emulador o dispositivo físico y configurar
la comunicación con la API:

```bash
adb devices -l
adb reverse tcp:3100 tcp:3100
adb reverse --list
```

En Windows, si ADB no está disponible en PATH:

```bash
"$LOCALAPPDATA/Android/Sdk/platform-tools/adb.exe" reverse tcp:3100 tcp:3100
```

Cuando existan varios dispositivos, seleccionar el
identificador correspondiente mediante adb -s.

Ejecutar la aplicación desde Android Studio.

El origen predeterminado de desarrollo es:

http://127.0.0.1:3100

La redirección ADB puede perderse al desconectar o
reiniciar el dispositivo.

Consultar la [documentación Android](apps/mobile/README.md)
para generar el APK y revisar la configuración nativa.

### 9.4. Aplicación Windows

```bash
npm --prefix apps/desktop run dev
```

Electron incorpora la interfaz React compilada y utiliza
un protocolo interno para comunicarse con la API.

Para generar el instalador Windows:

```bash
npm --prefix apps/desktop run dist -- --publish never
```

El instalador se genera en apps/desktop/release/.

Consultar la [documentación de escritorio](apps/desktop/README.md).

### 9.5. Directorios de compilación

| Plataforma | Directorio |
|---|---|
| Web | apps/web/dist |
| Recursos Android | apps/mobile/dist |
| Proyecto nativo Android | apps/mobile/android |
| Recursos Windows | apps/desktop/dist |
| Instaladores Windows | apps/desktop/release |

Los directorios generados, las dependencias instaladas
y los instaladores no se incorporan al historial de Git.

El proyecto nativo de Android y el Gradle Wrapper sí
forman parte del código versionado.

## 10. Ambientes Docker

| Ambiente | Archivo | Volumen PostgreSQL |
|---|---|---|
| Desarrollo | docker-compose.yml | cuntienda_pgdata |
| Producción | docker-compose.prod.yml | cuntienda_prod_pgdata |
| Cliente | docker-compose.client.yml | cuntienda_client_pgdata |
| Calidad | docker-compose.sonar.yml | cuntienda_sonar_pgdata |

Los ambientes cuentan con nombres de contenedores
y volúmenes de base de datos independientes.

Producción y cliente utilizan los mismos puertos
predeterminados. Si se ejecutan simultáneamente,
deben configurarse puertos diferentes.

Los ambientes de producción y cliente han sido
validados a nivel de configuración, pero requieren
pruebas completas de despliegue.

Antes de utilizarlos con datos reales se deben configurar
credenciales independientes, migraciones, respaldos,
HTTPS y las direcciones definitivas de la API.

Utilizar archivos de entorno independientes para estos
ambientes mediante la opción --env-file de Docker Compose.

Las imágenes de producción utilizadas por el ambiente
cliente son:

- cuntienda-api:prod
- cuntienda-web:prod

### Comandos de desarrollo

| Objetivo | Comando |
|---|---|
| Iniciar desarrollo | `docker compose up -d --build` |
| Iniciar backend y DB | `docker compose up -d db api` |
| Estado | `docker compose ps` |
| Logs del backend | `docker compose logs -f api` |
| Validar configuración | `docker compose config --quiet` |
| Detener servicios | `docker compose stop` |
| Retirar contenedores | `docker compose down` |

No utilizar docker compose down -v sin evaluar previamente
la pérdida de los datos almacenados.

## 11. Variables de entorno

La plantilla compartida se encuentra en .env.example.

| Variable | Uso | Valor inicial |
|---|---|---|
| DB_USER | Usuario PostgreSQL | cuntienda |
| DB_PASSWORD | Contraseña PostgreSQL | Generar valor privado |
| DB_NAME | Base de datos | cuntienda |
| DB_PORT | Puerto PostgreSQL de desarrollo | 5435 |
| API_PORT | Puerto API de desarrollo | 3100 |
| API_PROD_PORT | Puerto API producción/cliente | 3101 |
| WEB_PORT | Puerto web de desarrollo | 5180 |
| WEB_PROD_PORT | Puerto web producción/cliente | 8180 |
| JWT_SECRET | Secreto de firma JWT | Generar 64 caracteres hexadecimales |
| CORS_ORIGIN | Orígenes permitidos | http://localhost:5180 |

NestJS rechaza el inicio cuando JWT_SECRET no existe
o no cumple el formato requerido.

La configuración compartida no depende de un archivo
docker-compose.override.yml.

La compilación React admite VITE_PUBLIC_API_ORIGIN
para configurar el origen de las solicitudes API.

Las variables incorporadas en las compilaciones React
son públicas y no deben contener secretos.

Electron utiliza rutas relativas para las solicitudes
API y su proceso principal las dirige al backend.

Los instaladores actuales utilizan una configuración
local de desarrollo. Antes de distribuir versiones
finales se debe configurar el backend definitivo.

## 12. Calidad de software

El proyecto aplica principios de código limpio,
integración continua, análisis estático y pruebas
automatizadas.

### 12.1. Verificaciones del backend

Desde la raíz del repositorio:

```bash
docker compose exec -T api npm run lint
docker compose exec -T api npm test -- --runInBand
docker compose exec -T api npm run test:cov -- --runInBand
docker compose exec -T api npm run build
```

### 12.2. SonarQube

Se utiliza SonarQube Community Build con una infraestructura
Docker independiente.

El análisis incluye:

- Código fuente NestJS.
- Código fuente compartido de React.
- Configuración Vite.
- Scripts propios de Capacitor.
- Proceso principal y scripts de Electron.

Los archivos principales son:

- docker-compose.sonar.yml
- sonar/*.properties
- scripts/sonar-scan.sh

La configuración inicial de SonarQube se encuentra en:

[Guía de SonarQube](documentation/sonarqube.md).

Una vez configurados los servicios de calidad:

```bash
bash scripts/sonar-scan.sh
```

El script ejecuta las pruebas de cada aplicación (Jest en la API,
Vitest en web y Node test runner en Android/Windows), prepara y valida
la cobertura LCOV, realiza el análisis estático y envía los resultados.

Paneles locales:

- http://localhost:9000/dashboard?id=cuntienda-web
- http://localhost:9000/dashboard?id=cuntienda-api
- http://localhost:9000/dashboard?id=cuntienda-mobile
- http://localhost:9000/dashboard?id=cuntienda-desktop

### 12.3. Resultados de referencia

Resultados locales del 26 de diciembre de 2026:

| Aplicación | Pruebas | Cobertura | Quality Gate | Incidencias | Duplicación |
|---|---:|---:|---|---:|---:|
| Web | 342 | 100 % | Passed | 0 | 0.0 % |
| API | 184 | 100 % | Passed | 0 | 0.0 % |
| Android | 5 | 100 % | Passed | 0 | 0.0 % |
| Windows | 17 | 100 % | Passed | 0 | 0.0 % |

Cobertura 100 % en líneas, ramas y funciones; 0 bugs,
0 vulnerabilidades y 0 code smells; cobertura de código nuevo 100 %.

El análisis presenta limitaciones propias de SonarQube Community Build.
La aprobación del Quality Gate no constituye una certificación integral
del software.

Consultar los resultados completos en la
[guía SonarQube](documentation/sonarqube.md).

### 12.4. GitHub Actions

El workflow se encuentra en .github/workflows/ci.yml.

Se ejecuta ante cambios en main, develop, ramas feature,
Pull Requests y ejecuciones manuales.

Backend:

- Instalación reproducible de dependencias.
- Generación de Prisma Client.
- Auditoría de dependencias.
- ESLint.
- Jest y cobertura.
- Almacenamiento del reporte LCOV.
- Compilación NestJS.

Clientes:

- Instalación reproducible de dependencias.
- Auditoría de dependencias.
- Compilación React y TypeScript.
- Sincronización de recursos Android.
- Validación de scripts Electron.
- Compilación de recursos de escritorio.

Las verificaciones equivalentes de compilación y pruebas
han sido ejecutadas localmente.

La ejecución completa en GitHub está pendiente de
validación remota.

Las auditorías npm no bloquean actualmente el workflow.
Sus resultados deben revisarse y no representan una
garantía de ausencia de vulnerabilidades.

El análisis SonarQube se ejecuta localmente y no depende
del acceso de GitHub Actions al servidor de desarrollo.

## 13. Seguridad

- JWT obligatorio sin secreto predeterminado.
- Contraseñas protegidas mediante Argon2.
- Autenticación mediante tokens Bearer.
- Guards de autenticación y autorización por roles.
- Validación de datos de entrada.
- Helmet y configuración CORS.
- Context Isolation y Sandbox en Electron.
- Protección de credenciales mediante .gitignore.
- Secretos excluidos de las compilaciones React.
- Auditorías de dependencias y análisis estático.

Se ha comprobado localmente:

- Rechazo del inicio con un secreto JWT vacío.
- Inicio de sesión del administrador.
- Generación y validación de tokens JWT.
- Acceso autenticado a la ruta /api/auth/me.
- Rechazo de solicitudes sin token mediante HTTP 401.

Quedan pendientes las pruebas integrales de seguridad,
la autorización de todos los roles, HTTPS, respaldos y
la configuración definitiva de producción.

Los puertos publicados del ambiente de desarrollo están
destinados a un entorno controlado, no a exposición pública.

## 14. Estado de las verificaciones

| Verificación | Estado |
|---|---|
| Compilación NestJS y TypeScript | Validada |
| ESLint / lint web y API | Validado (0 errores) |
| Pruebas API (Jest) | 184 aprobadas · cobertura 100 % |
| Pruebas web (Vitest) | 342 aprobadas · cobertura 100 % |
| Pruebas Android / Windows (Node) | 5 / 17 aprobadas · cobertura 100 % |
| PostgreSQL y Prisma | Operativos |
| Autenticación JWT | Validada localmente |
| Compilación React | Validada |
| Sincronización Capacitor | Validada |
| APK debug | Generado (4.2 MB); ejecución E2E en dispositivo pendiente |
| Compilación Electron / instalador NSIS | Generado e instalado en este PC |
| Conectividad de las tres plataformas | Validada |
| SonarQube | 4 Quality Gates aprobados, 0 issues |
| GitHub Actions | Workflow configurado; ejecución remota pendiente |
| Despliegue de producción | Pendiente |
| Pruebas integrales de negocio en ambiente real | Pendientes |

## 15. Convenciones

- Arquitectura monorepo multiaplicación.
- Interfaz React compartida entre plataformas.
- Código en inglés y documentación en español.
- Dependencias independientes por aplicación.
- Versiones registradas mediante package-lock.json.
- Desarrollo mediante ramas y Pull Requests.
- Integración de cambios hacia develop.
- No versionar secretos, dependencias ni compilaciones.
- Archivos de shell y configuración Docker con finales LF.

## 16. Documentación del proyecto

- [Requerimientos funcionales](documentation/functional-requirements.md).
- [Backend](documentation/backend/README.md).
- [Arquitectura de la API](documentation/backend/ARCHITECTURE.md).
- [Endpoints API](documentation/backend/API-ENDPOINTS.md).
- [Modelo de datos](documentation/backend/DATABASE-MODEL.md).
- [Casos de uso](documentation/backend/USE-CASES.md).
- [Plan de calidad](documentation/backend/QUALITY-PLAN.md).
- [Plan de pruebas](documentation/backend/TEST-PLAN.md).
- [Política de seguridad](documentation/backend/SECURITY-POLICY.md).
- [Alineación ISO](documentation/backend/ISO-COMPLIANCE.md).
- [Pruebas API](documentation/backend/E2E-API.md).
- [Arquitectura Docker](documentation/docker-architecture.md).
- [Evidencias E2E](documentation/E2E.md).
- [SonarQube](documentation/sonarqube.md).
- [Android](apps/mobile/README.md).
- [Windows](apps/desktop/README.md).

## 17. Siguientes pasos

1. Aplicar la migración de índices de rendimiento en los ambientes.
2. Definir icono propio y firma del instalador de Windows.
3. Ejecutar E2E de la app Android en dispositivo o emulador.
4. Consolidar el despliegue definitivo (producción/HTTPS).
5. Revisar vulnerabilidades de dependencias de desarrollo.
6. Completar la documentación académica.

---

CUNTienda — Proyecto académico de Calidad de Software.
