
# Arquitectura Docker y multiplataforma — CUNTienda

## 1. Identificación

| Aspecto | Información |
|---|---|
| Proyecto | CUNTienda |
| Caso de aplicación | Salsamentaria La Granja |
| Asignatura | Calidad de Software |
| Arquitectura | Monorepo multiaplicación |
| Plataformas | Web, Android y Windows |
| Actualización | 2026-12-08 |

Este documento describe la arquitectura tecnológica,
la orquestación de servicios, la comunicación entre
aplicaciones y la separación de los ambientes.

Debe mantenerse sincronizado con los archivos Docker
Compose, los Dockerfiles y las configuraciones de
React, Capacitor, Electron y SonarQube.

## 2. Decisiones de arquitectura

| Decisión | Tecnología | Justificación |
|---|---|---|
| Repositorio | Monorepo multiaplicación | Centraliza el código y mantiene compilaciones independientes |
| Interfaz compartida | React + Vite + TypeScript | Reduce duplicación entre plataformas |
| Web | React + Vite + nginx | Desarrollo SPA y distribución web |
| Android | Capacitor | Reutiliza React y genera APK |
| Windows | Electron + Electron Builder | Reutiliza React y genera EXE |
| Backend | NestJS + TypeScript | API REST centralizada |
| ORM | Prisma | Persistencia y migraciones |
| Base de datos | PostgreSQL 16 | Integridad y persistencia de información |
| Autenticación | JWT | Control de acceso a la API |
| Orquestación | Docker Compose | Configuración reproducible |
| Calidad | SonarQube Community Build | Análisis estático y métricas |
| Integración continua | GitHub Actions | Automatización de verificaciones |
| Pruebas | Jest | Verificación automatizada del backend |

Cada aplicación dispone de su propio package.json,
package-lock.json y configuración.

Los clientes Android y Windows reutilizan el código
fuente de React, pero mantienen sus propios procesos
de compilación, empaquetado y ejecución.

No se utiliza un workspace con dependencias centralizadas.

## 3. Arquitectura general

```text
                 React + Vite + TypeScript
                      apps/web/src
                           |
            +--------------+--------------+
            |              |              |
           WEB          ANDROID         WINDOWS
          Vite         Capacitor        Electron
            |              |              |
            +--------------+--------------+
                           |
                      API REST
                       NestJS
                           |
               Autenticacion y servicios
                           |
                         Prisma
                           |
                      PostgreSQL
```

Las tres aplicaciones utilizan la misma API REST
y la misma base de datos dentro de cada ambiente.

La comunicación directa con PostgreSQL está reservada
al backend NestJS mediante Prisma.

Los clientes no contienen credenciales de acceso
directo a la base de datos ni secretos de firma JWT.

La autorización de las operaciones se realiza
desde el backend según los permisos del usuario.

## 4. Estructura del monorepo

```text
cuntienda/
├── apps/
│   ├── api/
│   │   ├── src/
│   │   ├── prisma/
│   │   ├── test/
│   │   ├── Dockerfile
│   │   └── package.json
│   ├── web/
│   │   ├── src/
│   │   ├── vite.config.ts
│   │   ├── Dockerfile
│   │   └── package.json
│   ├── mobile/
│   │   ├── android/
│   │   ├── build.cjs
│   │   ├── capacitor.config.json
│   │   └── package.json
│   └── desktop/
│       ├── main.cjs
│       ├── build.cjs
│       └── package.json
├── documentation/
│   ├── backend/
│   ├── docker-architecture.md
│   ├── functional-requirements.md
│   ├── E2E.md
│   └── sonarqube.md
├── scripts/
│   ├── docker-ensure-deps.sh
│   └── sonar-scan.sh
├── .github/
│   └── workflows/
│       └── ci.yml
├── .env.example
├── .gitignore
├── .gitattributes
├── docker-compose.yml
├── docker-compose.prod.yml
├── docker-compose.client.yml
├── docker-compose.sonar.yml
├── sonar-project.properties
└── readme.md
```

La interfaz compartida reside en apps/web/src.

| Aplicación | Directorio generado |
|---|---|
| Backend | apps/api/dist |
| Web | apps/web/dist |
| Android | apps/mobile/dist |
| Windows | apps/desktop/dist |
| Instaladores Windows | apps/desktop/release |
| Cobertura backend | apps/api/coverage |

Los directorios generados, dependencias instaladas
e instaladores no deben incorporarse al historial Git.

El proyecto nativo Android y Gradle Wrapper
sí forman parte del código versionado.

## 5. Alcance de Docker

Docker Compose administra los servicios comerciales:

- db: PostgreSQL.
- api: NestJS.
- web: React con Vite o nginx, según el ambiente.

También administra los servicios de calidad:

- sonar-db: PostgreSQL exclusivo de SonarQube.
- sonarqube: análisis estático y métricas.

La infraestructura de calidad es independiente
de los servicios comerciales.

Las aplicaciones Android y Windows se compilan
desde el sistema operativo anfitrión.

No requieren contenedores Docker independientes.

Android utiliza Android Studio, Android SDK,
Java y Gradle.

Windows utiliza Electron Builder y NSIS.

## 6. Servicios y puertos

| Servicio | Puerto interno | Puerto host |
|---|---:|---:|
| PostgreSQL desarrollo | 5432 | 5435 |
| API desarrollo | 3000 | 3100 |
| Web desarrollo | 5180 | 5180 |
| PostgreSQL producción | 5432 | No expuesto |
| API producción | 3000 | 3101 |
| Web producción | 80 | 8180 |
| PostgreSQL cliente | 5432 | No expuesto |
| API cliente | 3000 | 3101 |
| Web cliente | 80 | 8180 |
| PostgreSQL SonarQube | 5432 | No expuesto |
| SonarQube | 9000 | 127.0.0.1:9000 |

Los puertos publicados pueden configurarse
mediante las variables correspondientes.

Producción y cliente utilizan los mismos puertos
predeterminados para API y web.

Para ejecutarlos simultáneamente en el mismo host
deberán configurarse puertos diferentes.

Los puertos de desarrollo no deben exponerse
directamente a Internet.

## 7. Separación de ambientes

| Ambiente | Archivo Docker Compose |
|---|---|
| Desarrollo | docker-compose.yml |
| Producción | docker-compose.prod.yml |
| Cliente | docker-compose.client.yml |
| Calidad | docker-compose.sonar.yml |

### 7.1. Contenedores

| Ambiente | Base de datos | Backend | Web |
|---|---|---|---|
| Desarrollo | cuntienda-db | cuntienda-api | cuntienda-web |
| Producción | cuntienda-prod-db | cuntienda-prod-api | cuntienda-prod-web |
| Cliente | cuntienda-client-db | cuntienda-client-api | cuntienda-client-web |

Contenedores de calidad:

- cuntienda-sonar-db.
- cuntienda-sonarqube.

### 7.2. Volúmenes PostgreSQL

| Ambiente | Volumen |
|---|---|
| Desarrollo | cuntienda_pgdata |
| Producción | cuntienda_prod_pgdata |
| Cliente | cuntienda_client_pgdata |
| Calidad | cuntienda_sonar_pgdata |

Los cuatro ambientes disponen de volúmenes
PostgreSQL independientes.

Esto evita compartir directamente los datos
comerciales entre ambientes.

Para mantener proyectos Compose independientes
en un mismo host, se recomienda utilizar nombres
de proyecto explícitos para producción y cliente
mediante la opción -p.

Las credenciales de cada ambiente también deberán
ser independientes.

La separación de volúmenes no sustituye los
respaldos, controles de acceso ni pruebas
de recuperación.

El cambio de nombre de un volumen no migra
automáticamente sus datos anteriores.

No ejecutar docker compose down -v sin evaluar
previamente la eliminación de información.

## 8. Ambiente de desarrollo

Archivo:

docker-compose.yml

Incluye PostgreSQL, NestJS y React con herramientas
de desarrollo.

La instalación inicial se encuentra documentada
en el [README principal](../readme.md).

Una vez configuradas las variables de entorno,
dependencias y migraciones:

```bash
docker compose up -d db api
```

Para iniciar la aplicación web:

```bash
docker compose up -d web
```

Para reconstruir las imágenes cuando corresponda:

```bash
docker compose up -d --build
```

No es necesario reconstruir los servicios ante
cada modificación del código fuente.

### 8.1. Direcciones

- Web: http://localhost:5180
- API: http://localhost:3100/api
- Swagger: http://localhost:3100/api/docs
- Healthcheck: http://localhost:3100/api/health
- PostgreSQL: localhost:5435

### 8.2. Verificaciones

```bash
docker compose config --quiet
docker compose config --services
docker compose ps
```

```bash
curl --noproxy '*' --max-time 30 \
  http://localhost:3100/api/health
```

Los servicios comerciales definidos son:

- db
- api
- web

No es obligatorio mantener el contenedor web
activo cuando Vite se ejecuta desde el host.

## 9. Ambiente de producción

Archivo:

docker-compose.prod.yml

Construye las imágenes de producción:

- cuntienda-api:prod
- cuntienda-web:prod

Utiliza PostgreSQL con un volumen independiente.

Antes de iniciar este ambiente se deberá preparar
un archivo privado .env.prod con las credenciales
y variables correspondientes.

Configurar especialmente:

- DB_USER.
- DB_PASSWORD.
- DB_NAME.
- JWT_SECRET.
- CORS_ORIGIN.
- API_PROD_PORT.
- WEB_PROD_PORT.

Comandos de referencia para el despliegue:

```bash
docker compose -p cuntienda-prod \
  --env-file .env.prod \
  -f docker-compose.prod.yml config --quiet
```

```bash
docker compose -p cuntienda-prod \
  --env-file .env.prod \
  -f docker-compose.prod.yml up -d --build
```

Estos comandos requieren completar previamente
la preparación del ambiente de producción.

Las migraciones deberán ejecutarse de forma
controlada antes de habilitar el servicio
para operaciones comerciales.

La creación de un volumen nuevo no implica
la transferencia automática de datos existentes.

La configuración Docker ha sido validada.

La ejecución integral del ambiente actualizado,
HTTPS y el despliegue definitivo permanecen
pendientes de verificación.

## 10. Ambiente cliente

Archivo:

docker-compose.client.yml

Utiliza imágenes previamente construidas:

- cuntienda-api:prod
- cuntienda-web:prod

No requiere disponer de todo el código fuente
en el equipo de destino.

Las imágenes deben estar disponibles en el host
antes de ejecutar el ambiente.

Se deberá preparar un archivo privado .env.client
con las credenciales correspondientes.

Comandos de referencia:

```bash
docker compose -p cuntienda-client \
  --env-file .env.client \
  -f docker-compose.client.yml config --quiet
```

```bash
docker compose -p cuntienda-client \
  --env-file .env.client \
  -f docker-compose.client.yml up -d
```

Este ambiente dispone de nombres de contenedores
y volumen PostgreSQL independientes.

Las migraciones, credenciales iniciales y preparación
de datos deberán gestionarse de forma controlada.

La configuración ha sido validada.

El despliegue completo de la configuración actualizada
continúa pendiente de verificación.

## 11. Infraestructura de calidad

Archivo:

docker-compose.sonar.yml

Utiliza una infraestructura independiente:

```text
        Codigo fuente del monorepo
                    |
              Pruebas Jest
                    |
              Cobertura LCOV
                    |
              SonarScanner
                    |
               SonarQube
                    |
           PostgreSQL calidad
```

### 11.1. Componentes

| Componente | Configuración |
|---|---|
| Proyecto Compose | cuntienda-quality |
| SonarQube | Community Build 26.11.0.134175 |
| SonarScanner | CLI 8.5.0 |
| PostgreSQL | 16-alpine |
| Red Docker | cuntienda-quality_default |
| Puerto | 127.0.0.1:9000 |

### 11.2. Persistencia

- cuntienda_sonar_pgdata.
- cuntienda_sonar_data.
- cuntienda_sonar_extensions.
- cuntienda_sonar_logs.

### 11.3. Iniciar SonarQube

Después de realizar la configuración inicial
descrita en la guía correspondiente:

```bash
docker compose --env-file .env.sonar \
  -f docker-compose.sonar.yml up -d
```

Verificar disponibilidad:

```bash
curl --noproxy '*' --max-time 30 \
  http://127.0.0.1:9000/api/system/status
```

### 11.4. Ejecutar el análisis

```bash
bash scripts/sonar-scan.sh
```

El procedimiento ejecuta las pruebas del backend,
genera el reporte LCOV y realiza el análisis
estático del código definido en las propiedades
del proyecto.

Panel local:

http://localhost:9000/dashboard?id=cuntienda

Consultar la [guía SonarQube](sonarqube.md)
para conocer los requisitos, configuraciones
y resultados registrados.

La infraestructura de calidad puede detenerse
sin detener la base de datos comercial.

## 12. Imágenes Docker

| Ambiente | Imágenes principales |
|---|---|
| Desarrollo | cuntienda-api y cuntienda-web |
| Producción | cuntienda-api:prod y cuntienda-web:prod |
| Cliente | cuntienda-api:prod y cuntienda-web:prod |
| Calidad | sonarqube:26.11.0.134175-community |
| PostgreSQL | postgres:16-alpine |
| Scanner | sonarsource/sonar-scanner-cli:12.5.0.4351_8.5.0 |

Las etiquetas de producción se mantienen separadas
de las imágenes de desarrollo.

Producción y cliente reutilizan las mismas imágenes
de distribución.

Los cambios en una etiqueta compartida deberán
gestionarse de forma controlada.

No reemplazar indiscriminadamente las imágenes
definidas mediante etiquetas latest.

## 13. Contrato de los Dockerfiles

Los Dockerfiles de API y web mantienen etapas
separadas para preparar dependencias, desarrollo,
compilación y ejecución de producción.

### Reglas

- Mantener archivos .dockerignore.
- Excluir dependencias locales.
- Excluir compilaciones temporales.
- Utilizar instalaciones reproducibles.
- Mantener versiones controladas.
- No incluir secretos en imágenes.
- Proporcionar credenciales en tiempo de ejecución.
- Separar dependencias del host y del contenedor.
- Mantener imágenes orientadas a cada ambiente.

Android y Windows no requieren Dockerfiles
propios para generar sus instaladores.

## 14. Dependencias y bind mounts

Las aplicaciones comerciales ejecutadas mediante
Docker utilizan volúmenes específicos para sus
dependencias.

El script scripts/docker-ensure-deps.sh verifica
el hash del package-lock.json y reinstala las
dependencias cuando corresponde.

El backend mantiene su directorio dist en un
volumen independiente para evitar conflictos
con compilaciones del host.

La sincronización del código fuente permite
desarrollar desde el equipo anfitrión.

Vite utiliza configuraciones de polling para
facilitar la detección de cambios en Windows.

El archivo .gitattributes establece finales
de línea compatibles con los contenedores Linux.

### 14.1. Dependencias en Windows

Para trabajar desde Visual Studio Code en Windows
pueden instalarse las dependencias locales del API:

```bash
npm --prefix apps/api ci
npm --prefix apps/api run prisma:generate
```

Esta instalación permite resolver módulos,
tipos TypeScript y tipos generados por Prisma.

No sustituye las dependencias del contenedor
ni requiere ejecutar otro servidor NestJS.

Las dependencias locales están excluidas de Git.

### 14.2. Alternativa Dev Containers

Es posible conectarse mediante Visual Studio Code
al contenedor cuntienda-api y abrir /app.

Esta alternativa aprovecha las dependencias
existentes dentro de Docker.

Los cambios sobre el código fuente compartido
se reflejan en el repositorio del host.

### 14.3. Validación TypeScript en Windows

```bash
node apps/api/node_modules/typescript/bin/tsc \
  --project apps/api/tsconfig.json \
  --noEmit \
  --incremental false
```

La comprobación fue ejecutada satisfactoriamente
sin errores TypeScript.

No es necesario reinstalar dependencias si el
entorno ya está correctamente preparado.

## 15. Variables de entorno

La configuración inicial se documenta mediante:

.env.example

| Variable | Finalidad |
|---|---|
| DB_USER | Usuario PostgreSQL |
| DB_PASSWORD | Contraseña PostgreSQL |
| DB_NAME | Nombre de la base de datos |
| DB_PORT | Puerto PostgreSQL desarrollo |
| API_PORT | Puerto API desarrollo |
| WEB_PORT | Puerto web desarrollo |
| API_PROD_PORT | Puerto API producción o cliente |
| WEB_PROD_PORT | Puerto web producción o cliente |
| JWT_SECRET | Secreto de firma JWT |
| CORS_ORIGIN | Orígenes permitidos |

Las credenciales privadas de SonarQube se mantienen
en .env.sonar mediante SONAR_DB_PASSWORD.

Los archivos de entorno privados no deben
incorporarse al repositorio.

Utilizar credenciales independientes según
el ambiente.

No imprimir configuraciones completas de
Docker Compose cuando contengan secretos.

## 16. Configuración de autenticación JWT

Los archivos Docker Compose comerciales
transmiten JWT_SECRET al backend.

El secreto es obligatorio.

NestJS exige exactamente 64 caracteres
hexadecimales generados criptográficamente.

El inicio del backend se rechaza cuando
el secreto está ausente, vacío o no cumple
el formato establecido.

No existe un secreto predeterminado conocido
como alternativa dentro del módulo de autenticación.

La configuración compartida ya no depende
de docker-compose.override.yml.

Se comprobó la equivalencia de las configuraciones
con y sin el override temporal.

El archivo temporal fue retirado de la configuración
activa y conservado únicamente como respaldo local.

El respaldo permanece excluido de Git.

Las pruebas realizadas confirmaron:

- Inicio del backend con secreto válido.
- Rechazo del inicio con secreto vacío.
- Inicio de sesión del administrador.
- Generación de tokens JWT.
- Acceso autenticado a /api/auth/me.
- Reconocimiento del rol ADMIN.
- Rechazo de solicitudes sin token mediante HTTP 401.

Los clientes reciben el token de autenticación,
pero nunca deben recibir el secreto de firma.

## 17. Comunicación entre clientes y backend

### 17.1. Aplicación web

En desarrollo, Vite redirige las solicitudes
relativas /api mediante su configuración proxy.

En producción, nginx realiza la redirección
hacia el backend.

La comunicación con PostgreSQL se mantiene
centralizada en NestJS.

La aplicación web puede ejecutarse desde Docker
o desde el sistema operativo anfitrión.

No deben utilizar simultáneamente el mismo puerto.

### 17.2. Aplicación Android

Capacitor incorpora los archivos compilados
de React dentro del proyecto Android.

El origen predeterminado de desarrollo es:

http://127.0.0.1:3100

ADB Reverse redirige el puerto del dispositivo
hacia el backend del equipo anfitrión.

```bash
adb reverse tcp:3100 tcp:3100
```

Si existen varios dispositivos conectados,
utilizar adb -s con el identificador correspondiente.

CapacitorHttp permite realizar solicitudes HTTP
mediante la implementación nativa.

La conexión mediante ADB Reverse corresponde
exclusivamente al desarrollo y las pruebas locales.

La dirección definitiva del backend deberá
configurarse antes de distribuir la aplicación.

### 17.3. Aplicación Windows

Electron incorpora los archivos React compilados.

El protocolo interno de la aplicación es:

cuntienda://local/

Las solicitudes relativas /api son procesadas
por main.cjs y dirigidas al backend local.

Origen actual del backend:

http://127.0.0.1:3100

Electron mantiene habilitadas las protecciones
de aislamiento, sandbox y seguridad web.

No es necesario deshabilitar estas protecciones
para establecer la comunicación con el backend.

La configuración de comunicación definitiva
para producción permanece pendiente.

### 17.4. Configuración compartida de la API

El archivo apps/web/src/api.ts centraliza
la construcción de direcciones API.

La variable VITE_PUBLIC_API_ORIGIN permite
configurar el origen durante la compilación.

Las variables públicas de Vite no deben
contener contraseñas, tokens privados ni
secretos del backend.

## 18. Compilaciones multiplataforma

Los siguientes comandos se ejecutan desde
la raíz del repositorio.

### 18.1. Web

```bash
npm --prefix apps/web run build
```

Resultado:

apps/web/dist

### 18.2. Android

```bash
npm --prefix apps/mobile run sync
npm --prefix apps/mobile run open
```

Compilar la variante debug desde Android Studio.

Consultar el [README Android](../apps/mobile/README.md).

### 18.3. Windows

```bash
npm --prefix apps/desktop run build
```

Para generar el instalador, desde apps/desktop:

```bash
npx electron-builder --win nsis --x64 --publish never
```

Resultado:

apps/desktop/release/

Consultar el [README Windows](../apps/desktop/README.md).

Las tres compilaciones reutilizan apps/web/src.

Los artefactos APK y EXE iniciales fueron
generados y ejecutados satisfactoriamente.

Los instaladores definitivos deberán generarse
después de completar las funcionalidades y
configurar el backend de distribución.

## 19. Integración continua

El workflow se encuentra en:

.github/workflows/ci.yml

El backend incorpora:

- Instalación reproducible de dependencias.
- Generación de Prisma Client.
- Auditoría npm.
- Validación ESLint.
- Pruebas Jest.
- Reporte LCOV.
- Compilación NestJS.

Los clientes incorporan:

- Instalación reproducible de dependencias.
- Auditorías npm.
- Compilación React.
- Sincronización Capacitor.
- Validación de scripts Electron.
- Compilación de recursos Windows.

Las verificaciones equivalentes de compilación
y pruebas fueron realizadas localmente.

La ejecución completa del workflow remoto
permanece pendiente de validación.

SonarQube se ejecuta mediante su infraestructura
local independiente.

## 20. Seguridad de la arquitectura

Los controles implementados incluyen:

- Autenticación JWT sin secreto predeterminado.
- Protección de contraseñas mediante Argon2.
- Autorización mediante roles.
- Acceso centralizado a PostgreSQL.
- Validaciones de entrada.
- Helmet y configuración CORS.
- Exclusión de archivos de entorno.
- Separación de volúmenes comerciales y de calidad.
- Protecciones de seguridad de Electron.
- Restricción del puerto SonarQube a localhost.
- Auditorías de dependencias.
- Análisis estático de código.

Los controles pendientes comprenden:

- HTTPS para producción.
- Restricción definitiva de exposición de servicios.
- Respaldo automatizado.
- Pruebas de recuperación.
- Pruebas integrales de autorización.
- Gestión segura de sesiones en los clientes.
- Firma de instaladores.
- Evaluación de vulnerabilidades detectadas.

Consultar la [política de seguridad](backend/SECURITY-POLICY.md).

## 21. Estado de implementación

| Componente | Estado |
|---|---|
| Monorepo multiaplicación | Implementado |
| PostgreSQL desarrollo | Operativo |
| Prisma y migraciones | Validados localmente |
| Backend NestJS | Operativo |
| Autenticación JWT | Validada localmente |
| Configuración JWT compartida | Implementada |
| Independencia del override | Validada |
| TypeScript backend Windows | Validado |
| Interfaz React compartida | Validación tecnológica inicial |
| Integración web | Validada inicialmente |
| Integración Android | Validada en emulador |
| APK debug inicial | Generado y probado |
| Integración Electron | Validada en Windows |
| EXE inicial | Generado e instalado |
| Conectividad de plataformas | Validada inicialmente |
| Configuración Docker producción | Validada |
| Configuración Docker cliente | Validada |
| Despliegue actualizado producción y cliente | Pendiente |
| Infraestructura SonarQube | Operativa |
| Análisis estático multiplataforma | Ejecutado sobre el alcance configurado |
| Análisis posterior a cambios JWT | Ejecutado; Quality Gate Passed |
| GitHub Actions | Configurado |
| Ejecución remota GitHub Actions | Pendiente |
| Interfaces comerciales | Pendientes |
| Pruebas integrales de negocio | Pendientes |
| Instaladores definitivos | Pendientes |

Los resultados corresponden a las verificaciones
tecnológicas realizadas durante el desarrollo.

No representan una certificación de seguridad
ni la aceptación del producto terminado.

## 22. Comandos de administración

| Actividad | Comando |
|---|---|
| Estado desarrollo | docker compose ps |
| Iniciar API y DB | docker compose up -d db api |
| Iniciar web | docker compose up -d web |
| Registros API | docker compose logs -f api |
| Validar configuración | docker compose config --quiet |
| Detener servicios | docker compose stop |
| Retirar contenedores | docker compose down |

Para administrar producción, cliente o calidad
utilizar siempre el archivo Compose correspondiente
y su configuración de entorno.

Conservar el mismo nombre de proyecto Compose
utilizado durante la creación de los servicios.

Evitar comandos destructivos sobre los volúmenes.

## 23. Pendientes de consolidación

- Implementar las interfaces comerciales compartidas.
- Verificar operaciones desde las tres plataformas.
- Ampliar las pruebas automatizadas.
- Incrementar la cobertura de los módulos de negocio.
- Mantener el análisis SonarQube durante el desarrollo funcional.
- Verificar GitHub Actions en el repositorio remoto.
- Configurar las direcciones definitivas de la API.
- Validar los despliegues de producción y cliente.
- Implementar HTTPS.
- Gestionar respaldos y recuperación.
- Evaluar vulnerabilidades de dependencias.
- Generar los instaladores definitivos.
- Consolidar las evidencias académicas.

## 24. Documentación relacionada

- [README principal](../readme.md).
- [Requerimientos funcionales](functional-requirements.md).
- [Documentación backend](backend/README.md).
- [Contratos API](backend/API-ENDPOINTS.md).
- [Modelo de datos](backend/DATABASE-MODEL.md).
- [Plan de calidad](backend/QUALITY-PLAN.md).
- [Plan de pruebas](backend/TEST-PLAN.md).
- [Política de seguridad](backend/SECURITY-POLICY.md).
- [Alineación ISO](backend/ISO-COMPLIANCE.md).
- [SonarQube](sonarqube.md).
- [Aplicación Android](../apps/mobile/README.md).
- [Aplicación Windows](../apps/desktop/README.md).
- [Evidencias E2E](E2E.md).

---

CUNTienda — Arquitectura Docker y multiplataforma.
