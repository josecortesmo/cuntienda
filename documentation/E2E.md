
# E2E — Verificación de integración multiplataforma de CUNTienda

## 1. Identificación

| Aspecto | Información |
|---|---|
| Proyecto | CUNTienda |
| Caso de aplicación | Salsamentaria La Granja |
| Asignatura | Calidad de Software |
| Arquitectura | Monorepo multiaplicación |
| Tipo de verificación | Integración tecnológica, pruebas de humo y calidad |
| Verificación inicial | 2026-12-01 |
| Última actualización | 2026-12-08 |
| Rama de trabajo | feature/cristian-hernandez |
| Plataformas | Web, Android y Windows |
| Backend | NestJS |
| Base de datos | PostgreSQL 16 |
| ORM | Prisma |
| Versión del proyecto | 0.1.0 |
| Estado | Integración tecnológica inicial validada |

Este documento conserva los resultados históricos del
equipo e incorpora las verificaciones realizadas durante
la integración multiplataforma y la consolidación de
la infraestructura de calidad.

Las verificaciones manuales, pruebas automatizadas,
compilaciones y análisis estáticos se registran
de manera diferenciada.

Los resultados no constituyen una aceptación funcional
del producto terminado ni una certificación normativa.

## 2. Criterios de evaluación

| Estado | Significado |
|---|---|
| PASS | Resultado esperado obtenido |
| FAIL | Resultado esperado no obtenido |
| Pendiente | Verificación todavía no ejecutada |
| Histórico | Resultado de una ejecución anterior |
| Parcial | Verificación limitada a una parte del alcance |

Cada resultado debe asociarse con un procedimiento,
una evidencia o un registro de ejecución.

No se asignarán resultados satisfactorios a pruebas
que todavía no hayan sido ejecutadas.

## 3. Verificación histórica del entorno Docker

### 3.1. Entorno original

Fecha: 2026-12-01.

La documentación original reportó:

- Windows 11.
- Docker 29.7.2, Linux engine.
- Docker Compose v5.5.1.

Estas versiones se conservan como datos históricos
reportados por el equipo y no fueron verificadas
nuevamente durante esta actualización.

Las versiones comprobadas en el entorno actual
se registran en la sección 4.

Alcance original:

- docker-compose.yml.
- docker-compose.prod.yml.
- docker-compose.client.yml.
- apps/api.
- apps/web.
- scripts/docker-ensure-deps.sh.

### 3.2. Validación histórica de configuraciones

```bash
docker compose config --quiet
docker compose -f docker-compose.prod.yml config --quiet
docker compose -f docker-compose.client.yml config --quiet
```

Resultado histórico: las tres configuraciones
fueron validadas satisfactoriamente.

### 3.3. Compilación histórica de imágenes

```bash
docker compose build
docker compose up -d
```

| Servicio | Resultado histórico |
|---|---|
| PostgreSQL | Up, healthy |
| NestJS | Up, healthy |
| Web | Vite operativo en el puerto 5180 |

### 3.4. Verificación histórica de conectividad

| Solicitud | Resultado histórico |
|---|---|
| GET http://localhost:3100/api/health | HTTP 200 |
| GET http://localhost:5180/api/health | HTTP 200 mediante Vite |
| GET http://localhost:5180/ | HTTP 200 |

### 3.5. Verificación responsive histórica

| Viewport | API y BD | Overflow horizontal | Resultado |
|---|---|---|---|
| 390 x 844 | Operativas | No | PASS |
| 768 x 1024 | Operativas | No | PASS |
| 1440 x 900 | Operativas | No | PASS |

La verificación original reportó cero errores
de consola después de incorporar el favicon.

Referencias históricas:

- evidence/e2e-dev-mobile-390.png
- evidence/e2e-dev-tablet-768.png
- evidence/e2e-dev-desktop-1440.png

Estas verificaciones corresponden a la interfaz
existente en ese momento.

Deberán repetirse cuando se implementen las
interfaces comerciales definitivas.

### 3.6. Verificación histórica de producción

| Comprobación | Resultado histórico |
|---|---|
| API, PostgreSQL y web | Operativos |
| GET http://localhost:3101/api/health | API y BD operativas |
| GET http://localhost:8180/healthz | HTTP 200 |
| GET http://localhost:8180/api/health | HTTP 200 mediante nginx |
| Interfaz web | Sin overflow horizontal |
| Consola del navegador | Cero errores |

Cabeceras de seguridad reportadas:

- X-Content-Type-Options.
- X-Frame-Options.
- Referrer-Policy.
- Permissions-Policy.
- Content-Security-Policy.

Referencia histórica:

- evidence/e2e-prod-1440.png

### 3.7. Verificación histórica de instalación cliente

| Comprobación | Resultado histórico |
|---|---|
| Contenedores cuntienda-client-* | Up, healthy |
| GET http://localhost:8180/api/health | HTTP 200 |
| GET http://localhost:8180/healthz | HTTP 200 |
| Volumen PostgreSQL | cuntienda_client_pgdata |

Estos resultados corresponden a la configuración
anterior de producción y cliente.

Los ambientes actualizados requieren nuevas
pruebas de despliegue.

## 4. Entorno actual de integración

Fecha: 2026-12-08.

| Componente | Versión o configuración |
|---|---|
| Sistema operativo | Windows 10, compilación 19044 |
| Arquitectura Windows | x64 |
| Node.js del host | 26.14.0 |
| npm del host | 12.2.3 |
| Node.js backend Docker | 22 |
| Docker Engine | 27.2.0 |
| Docker Compose | 2.29.2-desktop.2 |
| PostgreSQL | 16 |
| Prisma | 6.19.3 |
| Vite | 8.4.1 |
| Capacitor | 8.6.3 |
| Android SDK de compilación | API 36 |
| Emulador Android | API 37 |
| Java para Gradle | 21 |
| Gradle | 8.14.3 |
| Electron | 45.6.1 |
| Electron Builder | 26.18.0 |
| SonarQube | Community Build 26.11.0.134175 |
| SonarScanner CLI | 8.5.0 |

La infraestructura comercial se ejecuta mediante
Docker Desktop.

Android y Windows se compilan desde el sistema
operativo anfitrión reutilizando apps/web/src.

SonarQube utiliza una infraestructura Docker
independiente de los servicios comerciales.

## 5. Verificación del backend

### Caso INT-API-01 — Disponibilidad de API y BD

Comandos:

```bash
docker compose ps
curl --noproxy '*' --max-time 30 \
  http://localhost:3100/api/health
```

Respuesta registrada el 8 de diciembre de 2026:

```json
{
  "status": "ok",
  "api": "up",
  "db": "up",
  "timestamp": "2026-12-08T08:33:54.626Z"
}
```

| Componente | Resultado |
|---|---|
| Contenedor cuntienda-api | Healthy |
| Contenedor cuntienda-db | Healthy |
| Comunicación con PostgreSQL | Correcta |
| Endpoint de salud | Operativo |

Estado: PASS.

### Caso INT-API-02 — Recuperación del entorno

Objetivo: verificar la recuperación de los servicios
después de reiniciar el equipo o Docker Desktop.

Durante las verificaciones se recuperó la
conectividad del backend.

Después de un reinicio de Docker Desktop fue
necesario recrear el contenedor API para
restablecer su disponibilidad.

No fue necesario reinstalar manualmente las
dependencias ni repetir las migraciones.

Estado: PASS para recuperación de conectividad.

Este resultado no constituye una prueba formal
de respaldo, restauración o integridad de datos.

## 6. Verificación de la aplicación web

### Caso INT-WEB-01 — Compilación

Desde la raíz:

```bash
npm --prefix apps/web run build
```

Resultado observado:

- TypeScript sin errores.
- Compilación Vite satisfactoria.
- Generación de HTML, CSS y JavaScript.
- Directorio apps/web/dist generado.

Estado: PASS.

### Caso INT-WEB-02 — Comunicación con la API

Resultado observado en la interfaz inicial:

- API operativa.
- Base de datos conectada.
- Comunicación mediante el proxy de Vite.

Estado: PASS.

Las pruebas comerciales y responsive definitivas
deberán ejecutarse durante el desarrollo funcional.

## 7. Verificación de Android

### Caso INT-MOB-01 — Compilación independiente

Desde la raíz:

```bash
npm --prefix apps/mobile run sync
```

| Verificación | Resultado registrado |
|---|---|
| TypeScript | Sin errores |
| Compilación Vite | Correcta |
| Directorio de salida | apps/mobile/dist |
| Tiempo de compilación observado | 578 ms |
| Sincronización Capacitor | 332 ms |
| Origen de API | Incorporado |

Los tiempos corresponden a una ejecución inicial.

Estado: PASS.

### Caso INT-MOB-02 — Conexión del emulador

```bash
adb devices -l
adb shell getprop sys.boot_completed
```

Resultado registrado:

- Dispositivo emulator-5554 conectado.
- Estado device.
- Arranque Android completado: 1.

Estado: PASS.

### Caso INT-MOB-03 — Redirección de API

```bash
adb reverse tcp:3100 tcp:3100
adb reverse --list
```

Resultado histórico observado:

```text
host-12 tcp:3100 tcp:3100
```

Estado: PASS.

La redirección puede perderse después de reiniciar
o reconectar el dispositivo.

### Caso INT-MOB-04 — Generación e instalación APK

Procedimiento:

1. Abrir el proyecto Android mediante Android Studio.
2. Seleccionar la variante debug.
3. Compilar y ejecutar la aplicación.
4. Verificar la instalación.
5. Localizar el archivo APK generado.

| Aspecto | Resultado |
|---|---|
| Compilación Gradle | Correcta |
| Instalación | Correcta |
| Emulador | Android API 37 |
| Aplicación | CUNTienda |
| Archivo | app-debug.apk |
| Tamaño observado | 4.1 MB |

Ruta observada:

```text
apps/mobile/android/app/build/intermediates/apk/debug/app-debug.apk
```

La ruta corresponde a un artefacto intermedio
generado por Android Studio.

Estado: PASS para el APK inicial de desarrollo.

### Caso INT-MOB-05 — Comunicación con NestJS

Resultado observado:

- API operativa.
- Base de datos conectada.
- Endpoint http://127.0.0.1:3100/api/health.
- Comunicación recuperada mediante ADB Reverse.
- Funcionamiento sin servidor Vite activo.

Estado: PASS.

La prueba corresponde al entorno local y no
valida la conectividad desde redes externas.

El APK definitivo deberá generarse y verificarse
cuando finalice el desarrollo funcional.

## 8. Verificación de Windows

### Caso INT-DESK-01 — Compilación independiente

```bash
npm --prefix apps/desktop run build
```

| Verificación | Resultado registrado |
|---|---|
| TypeScript | Sin errores |
| Compilación Vite | Correcta |
| Directorio de salida | apps/desktop/dist |
| Tiempo observado | 533 ms |
| Módulos transformados | 17 |
| API | Rutas relativas |

Los tiempos corresponden a una ejecución inicial.

Estado: PASS.

### Caso INT-DESK-02 — Ejecución Electron

Desde apps/desktop:

```bash
npx electron .
```

Resultado observado:

- Ventana independiente de CUNTienda.
- Interfaz React incorporada.
- API operativa.
- Base de datos conectada.
- Funcionamiento sin servidor Vite.

Estado: PASS.

### Caso INT-DESK-03 — Generación del instalador EXE

Desde apps/desktop:

```bash
npx electron-builder --win nsis --x64 --publish never
```

| Aspecto | Resultado |
|---|---|
| Electron Builder | 26.18.0 |
| Plataforma | Windows |
| Arquitectura | x64 |
| Empaquetado | NSIS |
| Archivo | CUNTienda-0.1.0-Windows-x64.exe |
| Tamaño observado | 117 MB |
| Firma digital comercial | No configurada |

Ruta:

```text
apps/desktop/release/CUNTienda-0.1.0-Windows-x64.exe
```

Estado: PASS para empaquetado de desarrollo.

### Caso INT-DESK-04 — Instalación y ejecución

Procedimiento:

1. Ejecutar el instalador generado.
2. Completar el asistente de instalación.
3. Abrir la aplicación instalada.
4. Verificar la comunicación con el backend.

Resultado observado:

- Instalación satisfactoria.
- Interfaz React visible.
- API operativa.
- Base de datos conectada.
- Funcionamiento sin servidor Vite.

Estado: PASS.

El instalador definitivo deberá generarse
después de completar las funcionalidades
y la configuración de distribución.

## 9. Verificación de compilaciones independientes

### Caso INT-BUILD-01 — Código fuente compartido

| Plataforma | Código fuente | Directorio de salida |
|---|---|---|
| Web | apps/web/src | apps/web/dist |
| Android | apps/web/src | apps/mobile/dist |
| Windows | apps/web/src | apps/desktop/dist |

Se verificó que las compilaciones generan
sus propios archivos de salida.

Estado: PASS.

### Caso INT-BUILD-02 — Automatización npm

| Comando | Resultado |
|---|---|
| npm --prefix apps/web run build | PASS |
| npm --prefix apps/mobile run sync | PASS |
| npm --prefix apps/desktop run build | PASS |

No fue necesario mantener tres implementaciones
independientes de la interfaz React.

Estado: PASS.

### Caso INT-DOCKER-01 — Consolidación de servicios

```bash
docker compose config --quiet
docker compose config --services
```

Servicios comerciales:

```text
db
api
web
```

Los clientes Android y Windows ya no requieren
contenedores Docker independientes.

Estado: PASS.

## 10. Verificaciones adicionales del backend

Fecha de ejecución: 2026-12-08.

### Caso QA-API-01 — ESLint

```bash
docker compose -f docker-compose.yml \
  exec -T api npm run lint
```

Resultado: ejecución satisfactoria, sin errores.

Estado: PASS.

### Caso QA-API-02 — Compilación NestJS

```bash
docker compose -f docker-compose.yml \
  exec -T api npm run build
```

Resultado: compilación satisfactoria.

Estado: PASS.

### Caso QA-API-03 — Pruebas automatizadas Jest

```bash
docker compose -f docker-compose.yml \
  exec -T api npm test -- --runInBand
```

| Indicador | Resultado registrado |
|---|---|
| Suites ejecutadas | 1 |
| Pruebas ejecutadas | 2 |
| Pruebas aprobadas | 2 |
| Pruebas fallidas | 0 |
| Resultado | PASS |

Las pruebas existentes corresponden a las
verificaciones iniciales del componente de salud.

No representan la cobertura funcional completa
de los módulos de negocio.

### Caso QA-API-04 — Cobertura automatizada

```bash
docker compose -f docker-compose.yml \
  exec -T api npm run test:cov -- --runInBand
```

Resultados iniciales de Jest:

| Métrica | Resultado |
|---|---:|
| Instrucciones | 5.06% |
| Líneas | 4.98% |
| Funciones | 3.57% |
| Ramas | 0% |

Reporte generado:

```text
apps/api/coverage/lcov.info
```

Estado: PASS para generación del reporte.

El objetivo de cobertura del plan de calidad
todavía no se considera demostrado.

### Caso QA-API-05 — Dependencias en Windows

```bash
npm --prefix apps/api ci
```

Resultado observado:

- 711 paquetes instalados.
- Instalación completada.
- package.json sin modificaciones.
- package-lock.json sin modificaciones.
- node_modules excluido de Git.

npm reportó advertencias de dependencias obsoletas
y scripts de instalación bloqueados.

No se aplicaron autorizaciones indiscriminadas
ni actualizaciones forzadas.

Estado: PASS para preparación del entorno local.

### Caso QA-API-06 — Generación Prisma Client

```bash
npm --prefix apps/api run prisma:generate
```

Resultado observado:

```text
Generated Prisma Client (v6.19.3)
```

Se reportó una advertencia de configuración
obsoleta para una futura versión de Prisma.

Se conserva la versión actual del proyecto.

Estado: PASS.

### Caso QA-API-07 — TypeScript en Windows

```bash
node apps/api/node_modules/typescript/bin/tsc \
  --project apps/api/tsconfig.json \
  --noEmit \
  --incremental false
```

Resultado observado:

- Ejecución sin errores TypeScript.
- Resolución de módulos NestJS.
- Disponibilidad de tipos Node.js.
- Disponibilidad de tipos Prisma.

Estado: PASS.

Las dependencias locales permiten analizar
el código desde Visual Studio Code sin
ejecutar otro servidor NestJS.

## 11. Verificación de seguridad JWT

Fecha: 2026-12-08.

### Caso SEC-JWT-01 — Configuración obligatoria

Se consolidó JWT_SECRET en los tres archivos
Docker Compose comerciales.

El módulo de autenticación exige un secreto
de 64 caracteres hexadecimales.

No utiliza un secreto predeterminado conocido.

El backend inició satisfactoriamente con
la configuración válida.

Estado: PASS.

### Caso SEC-JWT-02 — Rechazo de secreto vacío

Comando ejecutado en un proceso adicional
del contenedor de desarrollo:

```bash
docker compose -f docker-compose.yml exec -T \
  -e JWT_SECRET= api node dist/main.js
```

Resultado observado:

```text
JWT_SECRET debe contener 64 caracteres hexadecimales.
```

El proceso rechazó el inicio.

Estado: PASS.

Las pruebas independientes de secretos con longitud
incorrecta o caracteres no hexadecimales deberán
incorporarse al conjunto automatizado.

### Caso SEC-JWT-03 — Inicio de sesión ADMIN

Solicitud:

```text
POST /api/auth/login
```

Se utilizaron las credenciales existentes
del administrador en el entorno de desarrollo.

La contraseña se ingresó de forma oculta.

Resultado:

- Inicio de sesión satisfactorio.
- Token JWT generado.

Estado: PASS.

### Caso SEC-JWT-04 — Acceso autenticado

Solicitud:

```text
GET /api/auth/me
Authorization: Bearer <token>
```

Resultado observado:

- Acceso autorizado.
- Usuario identificado.
- Rol ADMIN reconocido.

Estado: PASS.

### Caso SEC-JWT-05 — Acceso sin autenticación

Solicitud:

```text
GET /api/auth/me
```

Sin encabezado Authorization.

Resultado esperado: HTTP 401.

Resultado obtenido: HTTP 401.

Estado: PASS.

### 11.1. Registro de ejecución

Salida de la prueba manual:

```text
OK: Inicio de sesion
OK: Token JWT generado
OK: Acceso autenticado
Rol: ADMIN
OK: Acceso sin token rechazado
=================================
AUTENTICACION JWT VALIDADA
=================================
```

No se incorporan contraseñas ni tokens reales
a la documentación.

La validación fue realizada directamente contra
la API local mediante solicitudes HTTP desde Node.js.

No constituye una prueba de inicio de sesión
desde las interfaces web, Android o Windows.

### 11.2. Escenarios pendientes de autenticación

- Credenciales incorrectas.
- Usuarios inactivos.
- Tokens inválidos.
- Tokens alterados.
- Tokens expirados.
- Autorización del rol CASHIER.
- Restricción de operaciones administrativas.
- Cambio y restablecimiento de contraseña.
- Gestión de sesiones desde los clientes.

## 12. Consolidación de ambientes Docker

### Caso INF-DOCKER-01 — Configuraciones comerciales

```bash
docker compose -f docker-compose.yml config --quiet && \
docker compose -f docker-compose.prod.yml config --quiet && \
docker compose -f docker-compose.client.yml config --quiet
```

Resultado: las tres configuraciones son válidas.

Estado: PASS.

La verificación corresponde a la resolución
y validación de las configuraciones.

No representa una ejecución completa de los
ambientes de producción y cliente.

### Caso INF-DOCKER-02 — Separación de ambientes

| Ambiente | Volumen PostgreSQL |
|---|---|
| Desarrollo | cuntienda_pgdata |
| Producción | cuntienda_prod_pgdata |
| Cliente | cuntienda_client_pgdata |
| Calidad | cuntienda_sonar_pgdata |

Las configuraciones incluyen nombres de contenedores
y volúmenes independientes.

Estado: PASS para revisión de configuración.

La independencia operativa de los ambientes
actualizados deberá verificarse mediante pruebas
de despliegue controladas.

### Caso INF-DOCKER-03 — Independencia del override

Se compararon las configuraciones Docker Compose
con y sin el archivo temporal de override.

Resultado observado:

```text
OK: Las configuraciones son equivalentes
```

El archivo temporal fue retirado de la configuración
activa y conservado como respaldo local.

Se comprobó que el respaldo está excluido de Git.

Estado: PASS.

### Caso INF-DOCKER-04 — Disponibilidad posterior

Comandos:

```bash
docker compose ps
curl --noproxy '*' --max-time 30 \
  http://localhost:3100/api/health
```

Resultado observado:

| Servicio | Estado |
|---|---|
| cuntienda-api | Up, healthy |
| cuntienda-db | Up, healthy |

Respuesta obtenida:

```json
{
  "status": "ok",
  "api": "up",
  "db": "up",
  "timestamp": "2026-12-08T17:54:48.216Z"
}
```

Estado: PASS.

La API y PostgreSQL permanecieron operativos
después de retirar el override temporal.

## 13. Análisis de calidad mediante SonarQube

### Caso QA-SONAR-01 — Infraestructura

La infraestructura independiente incluye:

- SonarQube Community Build.
- PostgreSQL exclusivo de calidad.
- Volúmenes persistentes.
- Puerto local 9000.

Se comprobó la disponibilidad de SonarQube
mediante su endpoint de estado.

Estado: PASS.

### Caso QA-SONAR-02 — Automatización del análisis

```bash
bash scripts/sonar-scan.sh
```

El script ejecuta las pruebas automatizadas,
genera LCOV, adapta las rutas del reporte
y ejecuta SonarScanner.

Estado: PASS.

### Caso QA-SONAR-03 — Alcance del análisis

| Componente | Alcance configurado |
|---|---|
| Backend | apps/api/src |
| React compartido | apps/web/src |
| Configuración Vite | apps/web/vite.config.ts |
| Capacitor | apps/mobile/build.cjs |
| Electron | apps/desktop/main.cjs |
| Compilación Windows | apps/desktop/build.cjs |
| Pruebas backend | apps/api/test |

La interfaz React se analiza una sola vez.

El análisis no incluye la totalidad del
código nativo Android ni de los instaladores.

Estado: PASS para el alcance configurado.

### Caso QA-SONAR-04 — Resultados históricos

Fecha: 2026-12-08.

| Indicador | Primer análisis | Segundo análisis |
|---|---:|---:|
| Quality Gate | Passed | Passed |
| Incidencias abiertas | 3 | 0 |
| Incidencias de fiabilidad | 3 | 0 |
| Incidencias de seguridad | 0 | 0 |
| Cobertura global | 2.6% | 2.6% |
| Duplicación | 3.0% | 3.0% |
| Pruebas Jest aprobadas | 2/2 | 2/2 |

El segundo análisis confirmó la corrección
de las tres incidencias iniciales.

Estado: PASS para el Quality Gate histórico.

Los resultados corresponden al código anterior
a las últimas modificaciones de seguridad JWT.

El tercer análisis, posterior a las modificaciones JWT,
finalizó satisfactoriamente el 8 de diciembre de 2026.

Resultado: Quality Gate Passed, cero incidencias abiertas,
cobertura global de 2.6% y duplicación global de 3.0%.

Jest registró 2 de 2 pruebas aprobadas, con cobertura
de instrucciones de 5.01%, líneas de 4.92%,
funciones de 3.52% y ramas de 0%.

Consultar sonarqube.md, sección 14.3, para obtener
el registro completo del análisis actualizado.

### 13.1. Evaluación de objetivos

| Indicador | Objetivo | Evaluación |
|---|---|---|
| Incidencias abiertas | 0 | Alcanzado en segundo análisis |
| Quality Gate | Passed | Alcanzado históricamente |
| Duplicación | Menor a 3% | No alcanzado |
| Cobertura de módulos de negocio | Mayor o igual a 60% | Pendiente de demostrar |
| Vulnerabilidades altas | 0 | Pendiente de gestión |

La cobertura global de SonarQube no debe
confundirse con la cobertura exclusiva de Jest.

Un Quality Gate aprobado no garantiza la
ausencia de vulnerabilidades ni el cumplimiento
de todos los objetivos internos de calidad.

Consultar la [guía SonarQube](sonarqube.md).

## 14. Integración continua

### Caso QA-CI-01 — Verificaciones locales

Se realizaron las verificaciones locales
equivalentes de compilación y pruebas:

| Verificación | Resultado |
|---|---|
| ESLint backend | PASS |
| Jest backend | PASS |
| Generación de cobertura | PASS |
| Compilación backend | PASS |
| Compilación web | PASS |
| Sincronización Capacitor | PASS |
| Validación de scripts Electron | PASS |
| Compilación Electron | PASS |

Estado: PASS para verificaciones locales.

### Caso QA-CI-02 — Ejecución remota

Workflow:

```text
.github/workflows/ci.yml
```

Estado: Pendiente.

La configuración está preparada para ejecutar
las verificaciones del backend y los clientes.

La ejecución remota deberá comprobarse después
de incorporar los cambios al repositorio GitHub.

### Caso QA-CI-03 — Auditorías de dependencias

Las auditorías iniciales reportaron:

| Aplicación | Hallazgos históricos |
|---|---|
| Android | 1 vulnerabilidad alta |
| Windows | 11 moderadas y 1 alta |

Se verificó que npm audit --omit=dev no reportó
vulnerabilidades en las dependencias clasificadas
como producción durante esos análisis.

Esto no garantiza que los artefactos distribuidos
estén libres de vulnerabilidades.

Las auditorías configuradas en CI son no bloqueantes.

Estado: Parcial, pendiente de tratamiento
de los hallazgos identificados.

## 15. Registro de defectos

### 15.1. Defectos históricos

| ID | Síntoma | Causa reportada | Corrección |
|---|---|---|---|
| DEF-01 | EACCES al compilar API | Directorio dist del host visible | Volumen Docker independiente |
| DEF-02 | EBUSY al eliminar /app/dist | Eliminación de punto de montaje | deleteOutDir: false |
| DEF-03 | npm no encontrado en web | Colisión de etiquetas | Imágenes de producción :prod |
| DEF-04 | Build sin dist | Archivos tsbuildinfo en contexto | Exclusión mediante .dockerignore |
| DEF-05 | Error 404 de favicon | Favicon no declarado | Favicon SVG |

### 15.2. Defectos de integración multiplataforma

| ID | Hallazgo | Acción correctiva | Estado |
|---|---|---|---|
| DEF-06 | Emulador Android offline | Recuperar proceso y conexión ADB | Resuelto |
| DEF-07 | API ausente en compilación Android | Verificar variables y ejecución de Vite | Resuelto |
| DEF-08 | Failed to fetch en Android | Restablecer ADB Reverse | Resuelto |

La causa raíz exacta de los defectos DEF-06
y DEF-07 no fue determinada completamente.

### 15.3. Incidencias adicionales

| ID | Hallazgo | Acción correctiva | Estado |
|---|---|---|---|
| DEF-09 | Promesa sin manejo de rechazo en Electron | Incorporar manejo de errores | Resuelto en SonarQube |
| DEF-10 | Promesa de inicialización sin manejo de rechazo | Incorporar manejo de errores | Resuelto en SonarQube |
| DEF-11 | Expresión regular con riesgo de rendimiento | Procesamiento controlado de cadenas | Resuelto en SonarQube |
| DEF-12 | Dependencia de override para JWT | Consolidar configuración Docker | Resuelto |
| DEF-13 | Secreto JWT predeterminado | Exigir secreto válido | Resuelto |
| DEF-14 | Regla S6582 en auth.module.ts | Utilizar encadenamiento opcional | Corregido; tercer análisis sin incidencias abiertas |
| DEF-15 | TypeScript no encuentra módulos NestJS en Windows | Instalar dependencias locales | Resuelto mediante tsc |
| DEF-16 | Tipos Node.js no disponibles en Windows | Preparar dependencias locales | Resuelto mediante tsc |
| DEF-17 | Configuración de producción compartía volumen con desarrollo | Separar nombres y volúmenes | Configuración validada |

Las correcciones JWT fueron verificadas mediante
compilación, ESLint y pruebas manuales de autenticación.

El tercer análisis de SonarQube incorporó la modificación de auth.module.ts y terminó sin incidencias abiertas.

### 15.4. Riesgos técnicos

| ID | Hallazgo | Estado |
|---|---|---|
| R-01 | Vulnerabilidades transitivas de Capacitor CLI | Pendiente |
| R-02 | Vulnerabilidades de herramientas Electron Builder | Pendiente |
| R-03 | Instaladores sin configuración definitiva de producción | Pendiente |
| R-04 | Dependencia de ADB para Android local | Limitación de desarrollo |
| R-05 | Configuración compartida JWT | Consolidada |
| R-06 | Ausencia de firma comercial del EXE | Pendiente |
| R-07 | Cobertura automatizada insuficiente | Pendiente |
| R-08 | Producción y cliente sin revalidación integral | Pendiente |

No se aplicaron actualizaciones forzadas de npm
que pudieran introducir incompatibilidades.

## 16. Matriz de integración tecnológica inicial

| ID | Caso | Tipo | Resultado |
|---|---|---|---|
| INT-API-01 | Disponibilidad de API y BD | Integración | PASS |
| INT-API-02 | Recuperación del entorno | Integración | PASS |
| INT-WEB-01 | Compilación web | Build | PASS |
| INT-WEB-02 | Comunicación web con API | Integración | PASS |
| INT-MOB-01 | Compilación Android | Build | PASS |
| INT-MOB-02 | Conexión del emulador | Infraestructura | PASS |
| INT-MOB-03 | Redirección ADB | Infraestructura | PASS |
| INT-MOB-04 | Generación e instalación APK | Distribución local | PASS |
| INT-MOB-05 | Comunicación Android con API | Integración | PASS |
| INT-DESK-01 | Compilación escritorio | Build | PASS |
| INT-DESK-02 | Ejecución Electron | Integración | PASS |
| INT-DESK-03 | Generación EXE | Distribución local | PASS |
| INT-DESK-04 | Instalación y ejecución EXE | Distribución local | PASS |
| INT-BUILD-01 | Compilaciones independientes | Build | PASS |
| INT-BUILD-02 | Automatización npm | Build | PASS |
| INT-DOCKER-01 | Consolidación Docker | Infraestructura | PASS |

Resultado histórico:

16 casos satisfactorios de 16 casos documentados.

Este resultado conserva la matriz inicial y
no representa una nueva ejecución simultánea
de todos los casos.

## 17. Matriz de verificaciones adicionales

| ID | Caso | Resultado |
|---|---|---|
| QA-API-01 | ESLint | PASS |
| QA-API-02 | Compilación NestJS | PASS |
| QA-API-03 | Jest | PASS, 2/2 pruebas |
| QA-API-04 | Generación LCOV | PASS |
| QA-API-05 | Dependencias Windows | PASS |
| QA-API-06 | Generación Prisma Client | PASS |
| QA-API-07 | TypeScript Windows | PASS |
| SEC-JWT-01 | Configuración obligatoria | PASS |
| SEC-JWT-02 | Rechazo de secreto vacío | PASS |
| SEC-JWT-03 | Inicio de sesión ADMIN | PASS |
| SEC-JWT-04 | Acceso autenticado | PASS |
| SEC-JWT-05 | Rechazo de acceso sin token | PASS |
| INF-DOCKER-01 | Configuraciones comerciales | PASS |
| INF-DOCKER-02 | Separación de ambientes | PASS de configuración |
| INF-DOCKER-03 | Independencia del override | PASS |
| INF-DOCKER-04 | Disponibilidad posterior | PASS |
| QA-SONAR-01 | Infraestructura de calidad | PASS |
| QA-SONAR-02 | Automatización de análisis | PASS |
| QA-SONAR-03 | Alcance configurado | PASS |
| QA-SONAR-04 | Quality Gate histórico | PASS |
| QA-CI-01 | Verificaciones locales | PASS |
| QA-CI-02 | Ejecución remota | Pendiente |
| QA-CI-03 | Auditorías npm | Parcial |

Algunas verificaciones reutilizan los resultados
de los mismos comandos y ejecuciones.

No deben contabilizarse como pruebas funcionales
independientes ni sumarse indiscriminadamente
a las pruebas automatizadas de Jest.

## 18. Indicadores consolidados

| Indicador | Resultado |
|---|---|
| Plataformas conectadas inicialmente | 3/3 |
| Compilaciones de clientes | 3/3 satisfactorias |
| Instaladores iniciales generados y probados | 2/2 |
| Casos manuales de integración inicial | 16/16 |
| Pruebas automatizadas Jest | 2/2 |
| Configuraciones comerciales Docker | 3/3 válidas |
| Incidencias iniciales SonarQube corregidas | 3/3 |
| Cobertura global histórica SonarQube | 2.6% |
| Duplicación histórica SonarQube | 3.0% |
| Quality Gate histórico | Passed |
| TypeScript backend en Windows | Sin errores |
| ESLint backend | Sin errores |
| Autenticación API ADMIN | Validada |
| GitHub Actions remoto | Pendiente |

Los indicadores tienen alcances diferentes.

No representan un porcentaje global de
cumplimiento del proyecto.

## 19. Evidencias gráficas y registros

### 19.1. Referencias históricas

Se registraron las siguientes referencias:

- evidence/e2e-dev-mobile-390.png
- evidence/e2e-dev-tablet-768.png
- evidence/e2e-dev-desktop-1440.png
- evidence/e2e-prod-1440.png

La existencia y contenido de las capturas deberán
verificarse antes de utilizarlas en la entrega final.

### 19.2. Organización de nuevas evidencias

| Archivo propuesto | Contenido |
|---|---|
| e2e-web-health.png | Web con API y BD operativas |
| e2e-android-health.png | Android conectado |
| e2e-android-build.png | Compilación APK |
| e2e-desktop-health.png | Electron conectado |
| e2e-desktop-installed.png | Aplicación instalada |
| e2e-docker-health.png | Servicios comerciales |
| e2e-artifacts.png | APK y EXE iniciales |
| e2e-typescript-windows.png | Verificación TypeScript |
| e2e-jwt-validation.png | Validación JWT sin credenciales |
| e2e-jest-results.png | Pruebas automatizadas |
| sonar-before.png | Primer análisis SonarQube |
| sonar-after.png | Segundo análisis SonarQube |
| sonar-final.png | Análisis actualizado |
| ci-results.png | Ejecución remota GitHub Actions |

Los nombres corresponden a una propuesta
de organización de evidencias.

No se consideran archivos existentes en el
repositorio hasta comprobar su incorporación.

Las capturas no deben contener contraseñas,
tokens, secretos ni información privada.

## 20. Pruebas pendientes

### 20.1. Pruebas funcionales

- Inicio de sesión desde las tres plataformas.
- Gestión de sesiones y cierre de sesión.
- Administración de usuarios.
- Verificación de roles y permisos.
- Creación y modificación de productos.
- Consulta de inventario.
- Validación de stock mínimo.
- Registro de ventas.
- Actualización de existencias.
- Consulta de indicadores comerciales.
- Lectura y escritura desde las tres plataformas.
- Manejo de errores y entradas inválidas.

### 20.2. Pruebas no funcionales

- Rendimiento de la API.
- Compatibilidad.
- Accesibilidad.
- Usabilidad de las interfaces comerciales.
- Seguridad de autenticación y autorización.
- Recuperación ante fallos.
- Respaldo y restauración PostgreSQL.
- Conectividad HTTPS.
- Instalación en otros dispositivos y equipos.

### 20.3. Aseguramiento de calidad

- Ampliar las pruebas automatizadas del backend.
- Incorporar las pruebas automatizadas del frontend.
- Incrementar la cobertura de módulos de negocio.
- Mantener el análisis de SonarQube durante el desarrollo funcional.
- Evaluar deuda técnica y duplicaciones.
- Gestionar vulnerabilidades de dependencias.
- Verificar GitHub Actions en el repositorio remoto.
- Consolidar la matriz de trazabilidad funcional.

### 20.4. Distribución

- Revalidar el ambiente de producción actualizado.
- Revalidar la instalación cliente.
- Configurar las direcciones definitivas de la API.
- Generar el APK definitivo.
- Generar el EXE definitivo.
- Evaluar la firma de los instaladores.
- Ejecutar pruebas de aceptación.

## 21. Veredicto

La integración tecnológica inicial de CUNTienda
ha sido validada satisfactoriamente.

Se comprobó la viabilidad de una arquitectura
monorepo multiaplicación con una interfaz React
compartida, compilaciones independientes y
una API REST centralizada.

Se generaron e instalaron los artefactos
APK y EXE iniciales de desarrollo.

La autenticación JWT fue validada directamente
contra el backend local.

Se consolidaron las configuraciones Docker,
la gestión de secretos y la infraestructura
de análisis estático.

Los primeros análisis de SonarQube permitieron
identificar y corregir tres incidencias.

Las funcionalidades comerciales, la cobertura
automatizada, las pruebas integrales y el
despliegue definitivo continúan pendientes.

El proyecto todavía no se considera listo
para producción ni completamente aceptado
desde el punto de vista funcional.

## 22. Control de actualizaciones

| Fecha | Actualización |
|---|---|
| 2026-12-01 | Verificación original Docker, web y ambientes comerciales |
| 2026-12-08 | Integración React, Capacitor y Electron |
| 2026-12-08 | Incorporación de SonarQube y resultados iniciales |
| 2026-12-08 | Consolidación de JWT y configuración Docker |
| 2026-12-08 | Validación TypeScript y Prisma Client en Windows |
| 2026-12-08 | Actualización de matrices, defectos y evidencias |

## 23. Documentación relacionada

- [README principal](../readme.md).
- [Arquitectura Docker](docker-architecture.md).
- [Requerimientos funcionales](functional-requirements.md).
- [Plan de pruebas](backend/TEST-PLAN.md).
- [Plan de calidad](backend/QUALITY-PLAN.md).
- [Política de seguridad](backend/SECURITY-POLICY.md).
- [Alineación ISO](backend/ISO-COMPLIANCE.md).
- [Pruebas de la API](backend/E2E-API.md).
- [SonarQube](sonarqube.md).
- [Aplicación Android](../apps/mobile/README.md).
- [Aplicación Windows](../apps/desktop/README.md).

---

CUNTienda — Registro de verificaciones y evidencias de calidad.
