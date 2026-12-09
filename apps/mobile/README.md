
# CUNTienda — Aplicación Android

## 1. Descripción

Aplicación Android desarrollada mediante Capacitor,
reutilizando la interfaz React + Vite + TypeScript
de CUNTienda.

Forma parte del monorepo multiaplicación y dispone
de su propia configuración, dependencias y proceso
de compilación.

## 2. Tecnologías

| Componente | Tecnología o versión |
|---|---|
| Interfaz | React + Vite + TypeScript |
| Capacitor | 8.6.3 |
| Entorno Android | Android Studio |
| Android SDK de compilación | API 36 |
| Android mínimo configurado | API 24 |
| Emulador utilizado | API 37 |
| Java para Gradle | 21 |
| Gradle | 8.14.3 |
| Android Gradle Plugin | 8.13.0 |
| Node.js del host | 26.14.0 |
| npm del host | 12.2.3 |
| Backend | NestJS |
| Comunicación | API REST |
| Autenticación | JWT |
| Base de datos | PostgreSQL 16 |
| ORM | Prisma |

Las versiones corresponden al entorno utilizado
durante la integración tecnológica inicial.

## 3. Arquitectura

```text
       apps/web/src
  React + Vite + TypeScript
             |
       Compilacion Vite
             |
     apps/mobile/dist
             |
         Capacitor
             |
   apps/mobile/android
             |
         APK Android
             |
         API REST
             |
          NestJS
             |
     Prisma + PostgreSQL
```

La aplicación móvil reutiliza el código fuente
de la interfaz web.

No se mantienen implementaciones independientes
de las funcionalidades comerciales.

No requiere Expo, React Native ni un contenedor
Docker propio.

La aplicación se comunica con PostgreSQL
exclusivamente mediante la API REST.

## 4. Estructura

```text
apps/mobile/
├── android/
├── build.cjs
├── capacitor.config.json
├── package.json
├── package-lock.json
└── README.md
```

Directorios generados:

- dist/: compilación de React para Android.
- node_modules/: dependencias locales.
- android/app/build/: artefactos Android.

El proyecto nativo Android y Gradle Wrapper
forman parte del código versionado.

Las dependencias, compilaciones, configuraciones
locales y archivos APK no deben incorporarse a Git.

## 5. Requisitos

- Git y Git Bash.
- Node.js y npm.
- Docker Desktop.
- Android Studio.
- Android SDK 36.
- Java 21 configurado para Gradle.
- Android SDK Platform-Tools.
- Emulador o dispositivo Android con depuración USB.

El backend debe estar configurado y operativo.

Consultar el [README principal](../../readme.md)
para realizar la instalación inicial, configurar
las variables de entorno privadas, generar JWT_SECRET
y aplicar las migraciones de Prisma.

## 6. Instalación inicial

Desde la raíz del repositorio:

```bash
npm --prefix apps/web ci
npm --prefix apps/mobile ci
```

Las dependencias se instalan únicamente al preparar
un entorno nuevo o cuando cambien los archivos
de dependencias.

No es necesario reinstalarlas antes de cada
compilación.

Una vez completada la configuración inicial
del backend:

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

El resultado debe indicar:

- status: ok.
- api: up.
- db: up.

La aplicación Android no requiere que el servidor
Vite esté ejecutándose.

## 8. Configuración de Android Studio

Abrir la configuración de Gradle en Android Studio
y seleccionar un JDK compatible con Java 21.

El entorno de compilación validado utiliza:

- Java 21.
- Gradle 8.14.3.
- Android Gradle Plugin 8.13.0.
- Android SDK 36.

Utilizar el Gradle Wrapper incluido en el proyecto.

No actualizar automáticamente Gradle, Java o Android
Gradle Plugin sin verificar su compatibilidad.

## 9. Compilar y sincronizar Android

Desde la raíz del repositorio:

```bash
npm --prefix apps/mobile run sync
```

Este comando:

1. Verifica TypeScript.
2. Compila la interfaz React mediante Vite.
3. Genera los recursos en apps/mobile/dist.
4. Sincroniza los recursos con Capacitor.
5. Actualiza el proyecto nativo Android.

Debe ejecutarse después de modificar el código
fuente compartido cuando se requiera comprobar
los cambios en Android.

## 10. Abrir Android Studio

```bash
npm --prefix apps/mobile run open
```

Seleccionar un emulador o dispositivo físico.

La configuración de ejecución corresponde
a la aplicación app.

## 11. Conexión local con el backend

La dirección predeterminada de desarrollo es:

http://127.0.0.1:3100

ADB Reverse permite redirigir las solicitudes
del dispositivo hacia el backend del host.

### 11.1. Verificar dispositivos

```bash
adb devices -l
```

### 11.2. Configurar la redirección

```bash
adb reverse tcp:3100 tcp:3100
adb reverse --list
```

Cuando existan varios dispositivos conectados,
especificar su identificador:

```bash
adb -s emulator-5554 reverse tcp:3100 tcp:3100
```

El identificador emulator-5554 corresponde
al emulador utilizado durante las pruebas iniciales.

Debe sustituirse si el dispositivo tiene
un identificador diferente.

### 11.3. ADB desde Windows

Si ADB no está disponible en PATH:

```bash
"$LOCALAPPDATA/Android/Sdk/platform-tools/adb.exe" devices -l
```

```bash
"$LOCALAPPDATA/Android/Sdk/platform-tools/adb.exe" \
  -s emulator-5554 reverse tcp:3100 tcp:3100
```

La redirección puede perderse al reiniciar,
desconectar o reconectar el dispositivo.

Debe restablecerse cuando corresponda.

## 12. Ejecutar la aplicación

Desde Android Studio:

1. Seleccionar la configuración app.
2. Seleccionar el dispositivo.
3. Presionar Run.
4. Verificar la instalación.
5. Comprobar la comunicación con el backend.

La aplicación incorpora los archivos compilados
de React y no depende de un servidor Vite activo.

## 13. Scripts disponibles

Ejecutar desde la raíz del repositorio:

| Comando | Función |
|---|---|
| `npm --prefix apps/mobile run build` | Compilar la interfaz para Android |
| `npm --prefix apps/mobile run sync` | Compilar y sincronizar Capacitor |
| `npm --prefix apps/mobile run open` | Abrir Android Studio |
| `npm --prefix apps/mobile run dev` | Compilar, sincronizar y abrir Android Studio |

## 14. Generación del APK

Compilar la variante debug desde Android Studio.

También puede utilizarse Gradle Wrapper desde
Git Bash en Windows:

```bash
cd apps/mobile/android
./gradlew.bat assembleDebug
```

La ubicación habitual del APK generado es:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

Durante las verificaciones iniciales se localizó
un APK intermedio en:

```text
android/app/build/intermediates/apk/debug/app-debug.apk
```

Desde apps/mobile pueden localizarse los archivos
generados mediante:

```bash
find android/app/build -type f -iname "*.apk"
```

### 14.1. Artefacto inicial verificado

| Aspecto | Resultado |
|---|---|
| Archivo | app-debug.apk |
| Tamaño registrado | 4.1 MB |
| Variante | Debug |
| Compilación Gradle | Satisfactoria |
| Instalación en emulador | Satisfactoria |
| Comunicación con NestJS | Satisfactoria |

El tamaño corresponde al artefacto inicial
y puede cambiar durante el desarrollo.

El APK debug no corresponde a la versión
definitiva de distribución.

## 15. Configuración de la API

La dirección predeterminada es:

http://127.0.0.1:3100

El script build.cjs configura la compilación
mediante VITE_PUBLIC_API_ORIGIN.

Para utilizar una dirección diferente:

```bash
VITE_PUBLIC_API_ORIGIN=https://api.example.com \
  npm --prefix apps/mobile run sync
```

La dirección anterior es únicamente un ejemplo.

CapacitorHttp permite realizar solicitudes HTTP
mediante la implementación nativa.

Las variables incorporadas en la compilación
son públicas y no deben contener secretos.

La aplicación no debe recibir JWT_SECRET
ni credenciales directas de PostgreSQL.

## 16. Seguridad y distribución

- La conexión HTTP mediante ADB Reverse es exclusiva
  del desarrollo y las pruebas locales.
- La distribución definitiva deberá utilizar HTTPS.
- La autorización debe verificarse desde NestJS.
- La gestión segura de sesiones deberá implementarse
  durante el desarrollo funcional.
- Las credenciales de firma no deben almacenarse en Git.
- Las configuraciones locales de Android deben excluirse.
- Las vulnerabilidades de dependencias deben evaluarse.
- El APK definitivo deberá generarse y probarse
  con la configuración final del backend.

Consultar la
[política de seguridad](../../documentation/backend/SECURITY-POLICY.md).

## 17. Integración continua y calidad

### 17.1. GitHub Actions

El workflow se encuentra en:

```text
.github/workflows/ci.yml
```

Las verificaciones correspondientes a Android
incluyen:

- Instalación reproducible de dependencias.
- Auditoría npm.
- Validación del script de compilación.
- Compilación de React y TypeScript.
- Sincronización de Capacitor.
- Verificación de los recursos generados.

El workflow actual no genera automáticamente
el APK nativo definitivo.

Las verificaciones equivalentes de compilación
fueron ejecutadas satisfactoriamente en local.

La ejecución remota del workflow permanece
pendiente de validación.

### 17.2. SonarQube

El análisis estático incluye:

- apps/web/src.
- apps/web/vite.config.ts.
- apps/mobile/build.cjs.

La interfaz React se analiza una sola vez
porque es compartida entre plataformas.

El análisis no comprende la totalidad
del código nativo Android.

Desde la raíz del repositorio y con SonarQube
previamente configurado:

```bash
bash scripts/sonar-scan.sh
```

Consultar la
[guía SonarQube](../../documentation/sonarqube.md).

### 17.3. Auditoría de dependencias

Durante la preparación inicial se reportó
una vulnerabilidad alta en las dependencias
de las herramientas de compilación Android.

En esa ejecución, npm audit --omit=dev
no reportó vulnerabilidades.

El hallazgo permanece pendiente de evaluación
y tratamiento.

No se aplicaron actualizaciones forzadas
que pudieran introducir incompatibilidades.

Estos resultados no garantizan que el APK
esté libre de vulnerabilidades.

## 18. Estado de implementación

| Componente | Estado |
|---|---|
| Arquitectura Capacitor | Implementada |
| Interfaz React compartida | Validada inicialmente |
| Compilación TypeScript y Vite | Validada |
| Sincronización Capacitor | Validada |
| Proyecto nativo Android | Configurado |
| Compilación Gradle inicial | Validada |
| Generación APK debug inicial | Validada |
| Instalación en emulador | Validada |
| Comunicación con NestJS | Validada |
| Comunicación indirecta con PostgreSQL | Validada |
| Autenticación JWT directamente contra API | Validada |
| SonarQube | Operativo sobre el alcance configurado |
| GitHub Actions | Configurado |
| Ejecución remota GitHub Actions | Pendiente |
| Inicio de sesión desde Android | Pendiente |
| Funcionalidades comerciales | Pendientes |
| Pruebas automatizadas de interfaz | Pendientes |
| HTTPS de producción | Pendiente |
| APK definitivo | Pendiente |

La integración tecnológica inicial fue validada.

El producto comercial y su distribución definitiva
continúan en desarrollo.

## 19. Solución de problemas

| Síntoma | Verificación o acción |
|---|---|
| Failed to fetch | Verificar API y ADB Reverse |
| Emulador offline | Revisar estado del dispositivo y conexión ADB |
| Cambios no visibles | Ejecutar nuevamente npm run sync y compilar |
| Error de compatibilidad Gradle | Verificar Java 21 y versiones configuradas |
| API no disponible | Verificar Docker Compose y endpoint de salud |
| Varios dispositivos conectados | Utilizar adb -s con el identificador correcto |
| Error de dependencias | Revisar package-lock.json y mensajes de npm |

No reinstalar todas las dependencias ni actualizar
las herramientas sin identificar previamente
la causa del problema.

## 20. Documentación relacionada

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

CUNTienda — Aplicación Android mediante Capacitor.
