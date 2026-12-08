
# CUNTienda — Aplicación de escritorio Windows

## 1. Descripción

Aplicación de escritorio para Windows desarrollada mediante
Electron, reutilizando la interfaz React + Vite + TypeScript
de CUNTienda.

Forma parte del monorepo multiaplicación y dispone de su
propia configuración, dependencias, proceso de compilación
y empaquetado.

## 2. Tecnologías

| Componente | Tecnología o versión |
|---|---|
| Interfaz | React + Vite + TypeScript |
| Electron | 45.6.1 |
| Electron Builder | 26.18.0 |
| Instalador | NSIS |
| Arquitectura | Windows x64 |
| Node.js del host | 26.14.0 |
| npm del host | 12.2.3 |
| Backend | NestJS |
| Comunicación | API REST |
| Autenticación | JWT |
| Base de datos | PostgreSQL 16 |
| ORM | Prisma 6.19.3 |

Las versiones corresponden al entorno utilizado
durante la integración tecnológica inicial.

## 3. Arquitectura

```text
       apps/web/src
  React + Vite + TypeScript
             |
       Compilacion Vite
             |
     apps/desktop/dist
             |
          Electron
             |
    Protocolo interno
    cuntienda://local/
             |
          API REST
             |
           NestJS
             |
     Prisma + PostgreSQL
```

La aplicación reutiliza el código fuente de la interfaz web.

No mantiene una implementación independiente de las
funcionalidades comerciales.

Electron incorpora los recursos React compilados y utiliza
su proceso principal para comunicarse con el backend.

No requiere un servidor Vite activo ni un contenedor
Docker propio.

El acceso a PostgreSQL se realiza exclusivamente
mediante la API REST.

## 4. Estructura

```text
apps/desktop/
├── main.cjs
├── build.cjs
├── package.json
├── package-lock.json
└── README.md
```

| Archivo o directorio | Finalidad |
|---|---|
| main.cjs | Proceso principal y configuración de Electron |
| build.cjs | Automatización de la compilación React |
| package.json | Dependencias, scripts y empaquetado |
| package-lock.json | Versiones reproducibles de dependencias |
| dist/ | Recursos React compilados |
| release/ | Instaladores y artefactos Windows |
| node_modules/ | Dependencias locales |

Los directorios generados, dependencias instaladas
e instaladores no deben incorporarse al historial Git.

## 5. Requisitos

- Windows de 64 bits.
- Git y Git Bash.
- Node.js y npm.
- Visual Studio Code.
- Docker Desktop para ejecutar el backend local.

El backend debe estar previamente configurado y operativo.

Consultar el [README principal](../../readme.md)
para configurar las variables de entorno, generar
JWT_SECRET, iniciar PostgreSQL y aplicar las
migraciones de Prisma.

Docker Desktop es un requisito del entorno de desarrollo
local, no necesariamente del usuario final del instalador.

## 6. Instalación inicial

Desde la raíz del repositorio:

```bash
npm --prefix apps/web ci
npm --prefix apps/desktop ci
```

Las dependencias solo deben instalarse al preparar
un entorno nuevo o cuando cambien los archivos
de dependencias.

No es necesario reinstalarlas antes de cada compilación.

Una vez completada la configuración inicial del backend:

```bash
docker compose up -d db api
```

## 7. Verificar el backend

Desde la raíz del repositorio:

```bash
docker compose ps
```

```bash
curl --noproxy '*' --max-time 30 \
  http://localhost:3100/api/health
```

La respuesta debe indicar:

- status: ok.
- api: up.
- db: up.

La aplicación Electron no requiere que el servidor
Vite esté ejecutándose.

## 8. Compilar la aplicación

Desde la raíz del repositorio:

```bash
npm --prefix apps/desktop run build
```

Este comando verifica TypeScript y genera una
compilación independiente de la interfaz React.

Los recursos se almacenan en:

```text
apps/desktop/dist/
```

La compilación reutiliza apps/web/src y las
dependencias de la aplicación web.

No es necesario mantener dos implementaciones React.

## 9. Ejecutar la aplicación

Cuando los recursos ya se encuentren compilados:

```bash
npm --prefix apps/desktop run start
```

Para compilar y ejecutar en un solo paso:

```bash
npm --prefix apps/desktop run dev
```

La aplicación se ejecuta en una ventana independiente
del navegador y no depende de un servidor Vite activo.

## 10. Scripts disponibles

Ejecutar desde la raíz del repositorio:

| Comando | Función |
|---|---|
| `npm --prefix apps/desktop run build` | Compilar la interfaz React |
| `npm --prefix apps/desktop run start` | Ejecutar Electron |
| `npm --prefix apps/desktop run dev` | Compilar y ejecutar Electron |
| `npm --prefix apps/desktop run dist` | Compilar y empaquetar el instalador |

Después de modificar apps/web/src deberá generarse
una nueva compilación para comprobar los cambios
en la aplicación de escritorio.

## 11. Generar el instalador Windows

Desde apps/desktop:

```bash
cd apps/desktop
npm run build
npx electron-builder --win nsis --x64 --publish never
```

También puede utilizarse el script de empaquetado
configurado en package.json.

Desde la raíz del repositorio:

```bash
npm --prefix apps/desktop run dist -- --publish never
```

Los instaladores se generan en:

```text
apps/desktop/release/
```

Nombre correspondiente a la versión inicial:

```text
CUNTienda-0.1.0-Windows-x64.exe
```

Para localizar los instaladores desde apps/desktop:

```bash
find release -type f -iname "*.exe"
```

### 11.1. Artefacto inicial verificado

| Aspecto | Resultado |
|---|---|
| Archivo | CUNTienda-0.1.0-Windows-x64.exe |
| Versión | 0.1.0 |
| Arquitectura | x64 |
| Empaquetado | NSIS |
| Tamaño observado | 117 MB aproximadamente |
| Generación del instalador | Satisfactoria |
| Instalación en Windows | Satisfactoria |
| Ejecución de aplicación instalada | Satisfactoria |
| Comunicación con NestJS | Satisfactoria |
| Firma digital comercial | No configurada |

Estos resultados corresponden al instalador inicial
generado durante la integración tecnológica.

El tamaño y nombre del archivo pueden cambiar
durante el desarrollo.

El instalador actual no corresponde a la versión
definitiva de producción.

## 12. Comunicación con el backend

### 12.1. Protocolo interno

Electron utiliza el protocolo:

```text
cuntienda://local/
```

El proceso principal administra los recursos
compilados y las solicitudes dirigidas a la API.

La interfaz utiliza rutas relativas, por ejemplo:

```text
/api/health
/api/auth/login
/api/auth/me
```

El archivo main.cjs procesa las solicitudes
y las dirige al backend configurado.

### 12.2. Dirección de desarrollo

```text
http://127.0.0.1:3100
```

La configuración actual corresponde al entorno local.

La compilación de escritorio utiliza rutas relativas
para las solicitudes de la API.

El origen definitivo deberá configurarse en el
proceso principal de Electron antes de distribuir
la aplicación.

### 12.3. Autenticación

La aplicación deberá utilizar los endpoints
de autenticación y autorización del backend.

El inicio de sesión ADMIN, la generación del token JWT,
el acceso autenticado y el rechazo de solicitudes sin
token fueron verificados directamente contra la API.

La implementación del inicio de sesión y la gestión
segura de sesiones desde Electron continúa pendiente.

La aplicación nunca debe recibir JWT_SECRET
ni credenciales directas de PostgreSQL.

## 13. Seguridad de Electron

La configuración implementada incorpora:

- nodeIntegration deshabilitado.
- contextIsolation habilitado.
- sandbox habilitado.
- webSecurity habilitado.
- Content Security Policy.
- Restricción de navegación externa.
- Restricción de nuevas ventanas.
- Rechazo de permisos no autorizados.
- Comunicación controlada con la API.
- Manejo de errores de inicialización.
- Validación de rutas de recursos internos.

No se deben desactivar estas protecciones
para solucionar problemas de conectividad.

Las variables incorporadas en las compilaciones
React son públicas y no deben contener secretos.

Los permisos comerciales deben verificarse
desde NestJS, independientemente de la interfaz.

Consultar la
[política de seguridad](../../documentation/backend/SECURITY-POLICY.md).

## 14. Seguridad y distribución

Antes de distribuir la versión definitiva se deberá:

- Configurar la dirección definitiva del backend.
- Utilizar HTTPS.
- Implementar la gestión segura de sesiones.
- Revisar las dependencias y sus vulnerabilidades.
- Evaluar la firma digital del instalador.
- Proteger las credenciales de firma.
- Verificar la instalación en otros equipos.
- Ejecutar las pruebas funcionales y de seguridad.
- Generar y validar el instalador definitivo.

El instalador de escritorio no incorpora PostgreSQL
ni el servidor NestJS.

La aplicación requiere conectividad con la API
del ambiente correspondiente.

## 15. Integración continua y calidad

### 15.1. GitHub Actions

El workflow se encuentra en:

```text
.github/workflows/ci.yml
```

Las verificaciones correspondientes a escritorio
incluyen:

- Instalación reproducible de dependencias.
- Auditoría npm.
- Validación de sintaxis de main.cjs.
- Validación de sintaxis de build.cjs.
- Compilación React y TypeScript.
- Verificación de los recursos generados.

El workflow actual no genera automáticamente
el instalador EXE definitivo.

Las verificaciones equivalentes de compilación
se ejecutaron satisfactoriamente en local.

La ejecución remota del workflow permanece
pendiente de validación.

### 15.2. SonarQube

El análisis estático incluye:

- apps/web/src.
- apps/web/vite.config.ts.
- apps/desktop/main.cjs.
- apps/desktop/build.cjs.

La interfaz React se analiza una sola vez,
porque es compartida entre las plataformas.

En el primer análisis se identificaron dos
incidencias de fiabilidad relacionadas con
promesas sin manejo de rechazo en Electron.

Las incidencias fueron corregidas mediante
manejo de errores y verificadas en el
segundo análisis de SonarQube.

Desde la raíz del repositorio, con SonarQube
previamente configurado:

```bash
bash scripts/sonar-scan.sh
```

Consultar la
[guía SonarQube](../../documentation/sonarqube.md).

### 15.3. Auditoría de dependencias

Durante la preparación inicial se registraron
los siguientes hallazgos:

| Severidad | Cantidad |
|---|---:|
| Moderada | 11 |
| Alta | 1 |
| Total | 12 |

Los hallazgos corresponden al árbol de dependencias
analizado durante la instalación inicial.

En esa ejecución, npm audit --omit=dev no reportó
vulnerabilidades en las dependencias clasificadas
como producción.

Esto no garantiza que la aplicación empaquetada
esté libre de vulnerabilidades.

Los hallazgos permanecen pendientes de evaluación
y tratamiento.

No se aplicaron actualizaciones forzadas que
pudieran introducir incompatibilidades.

## 16. Estado de implementación

| Componente | Estado |
|---|---|
| Arquitectura Electron | Implementada |
| Interfaz React compartida | Validada inicialmente |
| Compilación React y TypeScript | Validada |
| Protocolo interno | Implementado |
| Comunicación con NestJS | Validada |
| Comunicación indirecta con PostgreSQL | Validada |
| Ejecución Electron | Validada |
| Generación EXE inicial | Validada |
| Instalación EXE inicial | Validada |
| Protecciones de Electron | Configuradas |
| Autenticación directamente contra API | Validada |
| Análisis SonarQube | Operativo |
| Incidencias iniciales Electron | 2 de 2 corregidas |
| GitHub Actions | Configurado |
| Ejecución remota GitHub Actions | Pendiente |
| Inicio de sesión desde Electron | Pendiente |
| Funcionalidades comerciales | Pendientes |
| Pruebas automatizadas de interfaz | Pendientes |
| Evaluación de vulnerabilidades | Pendiente |
| HTTPS de producción | Pendiente |
| Instalador definitivo | Pendiente |

La integración tecnológica inicial fue validada.

Los resultados no representan la aceptación
funcional del producto terminado.

## 17. Solución de problemas

| Síntoma | Verificación o acción |
|---|---|
| Ventana vacía | Revisar la compilación y los registros de Electron |
| API no disponible | Verificar Docker y endpoint de salud |
| Cambios no visibles | Ejecutar nuevamente npm run build |
| Recursos no encontrados | Verificar apps/desktop/dist |
| Error de empaquetado | Revisar Electron Builder y sus registros |
| Instalador bloqueado | Revisar origen, integridad y firma del archivo |
| Dependencias incompatibles | Revisar package-lock.json y versiones |
| Failed to fetch | Verificar protocolo interno y backend |

No reinstalar indiscriminadamente las dependencias
ni deshabilitar protecciones de seguridad sin
identificar previamente la causa del problema.

## 18. Documentación relacionada

- [README principal](../../readme.md).
- [Arquitectura Docker](../../documentation/docker-architecture.md).
- [Requerimientos funcionales](../../documentation/functional-requirements.md).
- [Contratos API](../../documentation/backend/API-ENDPOINTS.md).
- [Plan de calidad](../../documentation/backend/QUALITY-PLAN.md).
- [Política de seguridad](../../documentation/backend/SECURITY-POLICY.md).
- [Evidencias E2E](../../documentation/E2E.md).
- [Alineación ISO](../../documentation/backend/ISO-COMPLIANCE.md).
- [SonarQube](../../documentation/sonarqube.md).

---

CUNTienda — Aplicación de escritorio mediante Electron.
