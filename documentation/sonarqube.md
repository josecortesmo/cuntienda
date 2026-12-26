
# CUNTienda — Análisis de calidad con SonarQube

## 1. Identificación

| Aspecto | Información |
|---|---|
| Proyecto | CUNTienda |
| Asignatura | Calidad de Software |
| Arquitectura | Monorepo multiaplicación |
| Plataformas | Web, Android y Windows |
| Versión del proyecto | 0.1.0 |
| Actualización | 2026-12-08 |

## 2. Objetivo

Evaluar la calidad del código fuente de CUNTienda
mediante análisis estático, pruebas automatizadas,
medición de cobertura e identificación de incidencias.

Los resultados permiten orientar las acciones correctivas
y aportar evidencias al proceso de aseguramiento
de calidad del software.

## 3. Herramientas

| Herramienta | Versión o tecnología |
|---|---|
| SonarQube | Community Build 26.11.0.134175 |
| SonarScanner CLI | 8.5.0 |
| PostgreSQL | 16 |
| Docker Engine | 27.2.0 |
| Docker Compose | 2.29.2-desktop.2 |
| Pruebas automatizadas | Jest |
| Reporte de cobertura | LCOV |
| Validación de código | ESLint |
| Integración continua | GitHub Actions |

Las versiones corresponden al entorno utilizado
durante las verificaciones iniciales.

## 4. Alcance del análisis

| Componente | Código analizado |
|---|---|
| Backend | apps/api/src |
| Interfaz React compartida | apps/web/src |
| Configuración web | apps/web/vite.config.ts |
| Compilación Android | apps/mobile/build.cjs |
| Proceso principal Electron | apps/desktop/main.cjs |
| Compilación Windows | apps/desktop/build.cjs |
| Pruebas backend | apps/api/test |

La interfaz React se analiza una sola vez porque
su código fuente es compartido por las tres plataformas.

Se excluyen las dependencias instaladas, compilaciones,
instaladores y directorios de cobertura conforme
a sonar/*.properties.

El análisis actual no comprende la totalidad del
código nativo Android ni constituye una auditoría
integral de los instaladores generados.

La cobertura disponible corresponde a las pruebas
automatizadas del backend.

## 5. Arquitectura de calidad

```text
Codigo fuente CUNTienda
          |
          +--------------------+
          |                    |
         Jest             SonarScanner
          |                    |
         LCOV -----------------+
                               |
                           SonarQube
                               |
                      PostgreSQL calidad
                               |
                       Reporte de calidad
```

La infraestructura de calidad utiliza servicios
independientes de la base de datos comercial.

| Componente | Identificador |
|---|---|
| Proyecto Docker Compose | cuntienda-quality |
| Contenedor SonarQube | cuntienda-sonarqube |
| Contenedor PostgreSQL | cuntienda-sonar-db |
| Red Docker | cuntienda-quality_default |
| Volumen PostgreSQL | cuntienda_sonar_pgdata |
| Volumen de datos | cuntienda_sonar_data |
| Volumen de extensiones | cuntienda_sonar_extensions |
| Volumen de registros | cuntienda_sonar_logs |
| Puerto local | 9000 |

## 6. Archivos de configuración

- docker-compose.sonar.yml
- sonar/*.properties
- scripts/sonar-scan.sh

Las credenciales privadas de PostgreSQL para SonarQube
se almacenan en .env.sonar.

Este archivo está excluido del control de versiones.

Los tokens de análisis no deben incorporarse
al código fuente ni al historial de Git.

## 7. Requisitos iniciales

- Docker Desktop operativo.
- Docker Compose v2.
- Git Bash.
- Node.js disponible en el host.
- Aproximadamente 6 GB de RAM asignados a Docker.
- Preferiblemente cuatro procesadores disponibles.

Se recomienda evitar la ejecución simultánea
del emulador Android durante los análisis cuando
los recursos del equipo sean limitados.

El backend debe estar configurado según el
[README principal](../readme.md), incluyendo:

- Variables de entorno privadas.
- JWT_SECRET válido.
- Dependencias del backend.
- PostgreSQL operativo.
- Configuración inicial de Prisma.

## 8. Configuración inicial de SonarQube

Ejecutar los siguientes comandos desde la raíz
del repositorio.

### 8.1. Verificar la imagen PostgreSQL

```bash
docker image inspect postgres:16-alpine >/dev/null 2>&1 \
  || docker pull postgres:16-alpine
```

### 8.2. Verificar parámetros del kernel Linux

```bash
docker run --rm --pull never --network none \
  --entrypoint sysctl postgres:16-alpine \
  -n vm.max_map_count
```

Si el valor es inferior a 524288, ejecutar:

```bash
docker run --rm --pull never --network none --privileged \
  --entrypoint sysctl postgres:16-alpine \
  -w vm.max_map_count=524288
```

Este procedimiento modifica un parámetro del kernel
Linux utilizado por Docker Desktop.

El ajuste puede perderse al reiniciar Docker Desktop
y deberá verificarse nuevamente cuando corresponda.

El comando privilegiado se utiliza exclusivamente
para realizar este ajuste administrativo.

### 8.3. Crear las credenciales privadas

```bash
node -e "const fs=require('node:fs'); const crypto=require('node:crypto'); if(fs.existsSync('.env.sonar') === false) { fs.writeFileSync('.env.sonar','SONAR_DB_PASSWORD='+crypto.randomBytes(32).toString('hex')+'\n',{flag:'wx'}); console.log('Archivo .env.sonar creado.'); } else { console.log('El archivo .env.sonar ya existe.'); }"
```

El comando no sobrescribe credenciales existentes.

### 8.4. Verificar las exclusiones Git

```bash
git check-ignore -v .env.sonar
```

El archivo debe estar excluido mediante .gitignore.

### 8.5. Validar la configuración Docker

```bash
docker compose --env-file .env.sonar \
  -f docker-compose.sonar.yml config --quiet
```

No imprimir la configuración completa cuando
pueda contener credenciales privadas.

## 9. Iniciar los servicios

### 9.1. Backend y base de datos comercial

Una vez completada la instalación inicial
descrita en el README principal:

```bash
docker compose up -d db api
```

Verificar:

```bash
curl --noproxy '*' --max-time 30 \
  http://127.0.0.1:3100/api/health
```

La API y PostgreSQL deben encontrarse operativos.

### 9.2. Infraestructura SonarQube

```bash
docker compose --env-file .env.sonar \
  -f docker-compose.sonar.yml up -d
```

Consultar el estado:

```bash
docker compose --env-file .env.sonar \
  -f docker-compose.sonar.yml ps
```

Verificar la disponibilidad de SonarQube:

```bash
curl --noproxy '*' --max-time 30 \
  http://127.0.0.1:9000/api/system/status
```

El estado esperado es UP.

El primer inicio puede requerir varios minutos
debido a la inicialización de sus componentes.

Si es necesario consultar los registros:

```bash
docker compose --env-file .env.sonar \
  -f docker-compose.sonar.yml logs --tail=100 sonarqube
```

## 10. Configuración del proyecto SonarQube

Acceder desde el navegador:

http://localhost:9000

En una instalación nueva, iniciar sesión con
las credenciales iniciales de SonarQube y
cambiar inmediatamente la contraseña.

Crear un proyecto local con la siguiente
configuración de referencia:

| Parámetro | Valor |
|---|---|
| Nombre | CUNTienda |
| Project key | cuntienda |
| Rama principal de análisis | develop |
| Visibilidad recomendada | Private |
| New Code Definition | Previous version |
| Método de análisis | Locally |

La rama principal configurada en SonarQube es
una referencia lógica del proyecto de análisis.

No significa que el código analizado corresponda
automáticamente al contenido remoto de develop.

## 11. Generación del token

Generar un Project Analysis Token asociado
exclusivamente al proyecto CUNTienda.

Configuración recomendada:

- Nombre: cuntienda-sonar-local.
- Tipo: Project Analysis Token.
- Proyecto: CUNTienda.
- Vigencia: 90 días.

Los tokens pueden administrarse desde:

http://localhost:9000/account/security

No compartir el token ni incorporarlo a archivos
versionados.

En caso de exposición accidental, revocar
el token y generar uno nuevo.

Cada integrante puede utilizar su propia
instalación local y sus propias credenciales.

## 12. Ejecutar el análisis automatizado

Desde Git Bash, ubicado en la raíz del repositorio:

```bash
bash scripts/sonar-scan.sh
```

El script realiza las siguientes actividades:

1. Verificar la disponibilidad de SonarQube.
2. Obtener el token de análisis.
3. Ejecutar las pruebas Jest.
4. Generar el reporte LCOV.
5. Adaptar las rutas de cobertura al monorepo.
6. Validar las rutas incluidas en el reporte.
7. Ejecutar SonarScanner mediante Docker.
8. Enviar los resultados a SonarQube.

El token se solicita de forma oculta cuando
no está disponible mediante la variable SONAR_TOKEN.

Los reportes de cobertura se generan en:

```text
apps/api/coverage/lcov.info
apps/api/coverage/lcov-root.info
```

Estos archivos generados no deben incorporarse
al historial del repositorio.

## 13. Consultar los resultados

Panel del proyecto:

http://localhost:9000/dashboard?id=cuntienda

Revisar los siguientes indicadores:

- Quality Gate.
- Incidencias abiertas.
- Seguridad.
- Fiabilidad.
- Mantenibilidad.
- Security Hotspots.
- Cobertura de código.
- Duplicación de código.
- Deuda técnica.

El envío satisfactorio del análisis no significa
necesariamente que el Quality Gate haya sido aprobado.

Debe verificarse el resultado del procesamiento
en el panel de SonarQube.

## 14. Resultados históricos

Fecha de ejecución: 8 de diciembre de 2026.

Rama de trabajo: feature/cristian-hernandez.

| Indicador | Primer análisis | Segundo análisis |
|---|---:|---:|
| Quality Gate | Passed | Passed |
| Incidencias abiertas | 3 | 0 |
| Incidencias de fiabilidad | 3 | 0 |
| Incidencias de seguridad | 0 | 0 |
| Cobertura global | 2.6% | 2.6% |
| Duplicaciones | 3.0% | 3.0% |
| Pruebas Jest aprobadas | 2/2 | 2/2 |

Los resultados corresponden a las ejecuciones
realizadas antes de las últimas modificaciones
de seguridad JWT.

### 14.1. Cobertura inicial del backend

| Métrica | Resultado |
|---|---:|
| Instrucciones | 5.06% |
| Líneas | 4.98% |
| Funciones | 3.57% |
| Ramas | 0% |

Las métricas del backend provienen de Jest.

La cobertura global de SonarQube utiliza
un alcance de código diferente y no debe
confundirse con la cobertura exclusiva del backend.

### 14.2. Acciones correctivas realizadas

| Componente | Hallazgo | Acción |
|---|---|---|
| Electron | Promesa sin manejo de rechazo | Incorporar manejo de errores |
| Electron | Promesa sin manejo de rechazo | Controlar errores de inicialización |
| Web | Expresión regular con riesgo de rendimiento | Reemplazar por procesamiento controlado de cadenas |

Las tres incidencias iniciales fueron corregidas
y verificadas mediante el segundo análisis.

Posteriormente se corrigió una recomendación
S6582 de SonarQube for IDE en auth.module.ts,
utilizando encadenamiento opcional.

Esta última modificación fue validada mediante
ESLint y compilación NestJS.

El tercer análisis incorporó esta modificación y finalizó sin incidencias abiertas.

### 14.3. Tercer análisis — Cierre de integración tecnológica

Fecha: 2026-12-08.

Rama de trabajo: feature/cristian-hernandez.

Identificador de procesamiento:

c9f55963-2c14-4cc2-b0f2-38874523e5b3

| Indicador | Resultado |
|---|---|
| Quality Gate | Passed |
| Incidencias abiertas | 0 |
| Incidencias de seguridad | 0 |
| Incidencias de fiabilidad | 0 |
| Incidencias de mantenibilidad | 0 |
| Incidencias nuevas | 0 |
| Incidencias de fiabilidad cerradas | 3 |
| Tiempo medio de resolución reportado | 35 minutos |
| Security Hotspots en código nuevo | 0 |
| Cobertura global SonarQube | 2.6% |
| Duplicación global | 3.0% |
| Cobertura de código nuevo | 0.0% |
| Duplicación de código nuevo | 0.0% |
| Archivos indexados | 39 |
| Archivos JS/TS/CSS analizados | 37/37 |
| Suites Jest aprobadas | 1/1 |
| Pruebas Jest aprobadas | 2/2 |

#### Cobertura actualizada del backend

| Métrica | Resultado |
|---|---:|
| Instrucciones | 5.01% |
| Líneas | 4.92% |
| Funciones | 3.52% |
| Ramas | 0% |

#### Advertencias y limitaciones

- Siete archivos sin información completa de autoría Git.
- Cambios locales pendientes de commit.
- Análisis de dependencias SCA no ejecutado.
- Limitaciones de seguridad de Community Build.
- Cobertura automatizada insuficiente.
- Duplicación superior o igual al límite interno establecido.

El análisis posterior a las modificaciones JWT
terminó satisfactoriamente sin incidencias abiertas.

La aprobación del Quality Gate no representa
el cumplimiento de todos los objetivos internos
ni una certificación de seguridad.

## 15. Evaluación de los objetivos de calidad

| Indicador | Objetivo | Resultado histórico | Evaluación |
|---|---|---|---|
| Quality Gate | Passed | Passed | Alcanzado |
| Incidencias abiertas | 0 | 0 | Alcanzado en segundo análisis |
| Duplicación | Menor a 3% | 3.0% | No alcanzado |
| Cobertura de módulos de negocio | Mayor o igual a 60% | Sin medición específica | Pendiente |
| Pruebas ejecutadas aprobadas | 100% | 2/2 | Alcanzado para los casos existentes |
| Vulnerabilidades altas | 0 | Hallazgos en dependencias | Pendiente de gestión |
| Deuda técnica | Menor a 5 días | Sin registro consolidado | Pendiente de verificar |

Los objetivos corresponden al plan de calidad
interno del proyecto.

El cumplimiento de una métrica individual
no constituye aprobación integral del producto.

## 16. Integración con GitHub Actions

El workflow se encuentra en:

.github/workflows/ci.yml

GitHub Actions incorpora verificaciones del backend,
compilaciones de clientes y auditorías de dependencias.

La cobertura LCOV del backend se genera como
artefacto del workflow.

Las verificaciones equivalentes se han realizado
localmente.

La ejecución completa del workflow en GitHub
permanece pendiente de validación remota.

SonarQube se ejecuta localmente mediante Docker.

El workflow remoto no depende de la disponibilidad
del servidor SonarQube instalado en el computador
de un integrante.

## 17. Limitaciones

- Community Build no proporciona análisis independiente
  de múltiples ramas como las ediciones comerciales.
- El análisis local no certifica el contenido remoto
  de develop.
- Los análisis realizados sobre cambios sin commit
  pueden presentar advertencias de autoría Git.
- La cobertura actual del frontend es insuficiente.
- El análisis estático no sustituye las pruebas
  funcionales ni las pruebas de seguridad.
- La gestión de dependencias requiere complementar
  los resultados con npm audit.
- Un Quality Gate aprobado no garantiza la ausencia
  de vulnerabilidades.
- Los resultados no constituyen una certificación ISO.

## 18. Trabajo pendiente

- Análisis posterior a las correcciones JWT: ejecutado satisfactoriamente.
- Resultados del análisis actualizado: registrados en la sección 14.3.
- Ampliar las pruebas automatizadas del backend.
- Incorporar las pruebas automatizadas del frontend.
- Incrementar la cobertura de los módulos de negocio.
- Revisar duplicaciones y deuda técnica.
- Gestionar las vulnerabilidades de dependencias.
- Consolidar las evidencias para la entrega académica.

## 19. Detener la infraestructura de calidad

Para liberar recursos del computador:

```bash
docker compose --env-file .env.sonar \
  -f docker-compose.sonar.yml stop
```

Para iniciar nuevamente:

```bash
docker compose --env-file .env.sonar \
  -f docker-compose.sonar.yml up -d
```

Los resultados permanecen almacenados en los
volúmenes persistentes.

No ejecutar down -v sin evaluar previamente
la eliminación de los datos de SonarQube.

## 20. Documentación relacionada

- [README principal](../readme.md).
- [Plan de calidad](backend/QUALITY-PLAN.md).
- [Plan de pruebas](backend/TEST-PLAN.md).
- [Política de seguridad](backend/SECURITY-POLICY.md).
- [Alineación ISO](backend/ISO-COMPLIANCE.md).
- [Arquitectura Docker](docker-architecture.md).
- [Evidencias de integración](E2E.md).

---

CUNTienda — Análisis y aseguramiento de calidad del software.

## 21. Configuración aplicada localmente (2026-12-11)

| Elemento | Valor |
|---|---|
| Servidor | SonarQube Community 26.11 + PostgreSQL 16 (`docker-compose.sonar.yml`) |
| URL | http://localhost:9000 (solo `127.0.0.1`) |
| Proyectos | `cuntienda-api`, `cuntienda-web`, `cuntienda-mobile`, `cuntienda-desktop` |
| Configuración | `sonar/api.properties`, `sonar/web.properties`, `sonar/mobile.properties`, `sonar/desktop.properties` |
| Credenciales privadas | `.env.sonar` con `SONAR_DB_PASSWORD` y `SONAR_TOKEN` (no versionado) |
| Cobertura | Jest del backend y Vitest del frontend, convertidos a `lcov-root.info` |

### Quality Gate «CUNTienda ACA»

| Métrica | Condición | API | Web | Android | Windows |
|---|---|---|---|---|---|
| Duplicación | ≤ 5 % | 0,0 % | 0,5 % | 0,0 % | 0,0 % |
| Bugs | 0 | 0 | 0 | 0 | 0 |
| Vulnerabilidades | 0 | 0 | 0 | 0 | 0 |
| Code smells | ≤ 15 | 0 | 5 | 0 | 0 |
| Veredicto | — | **OK** | **OK** | **OK** | **OK** |

La cobertura se reporta como métrica informativa pero no condiciona el gate: la API tiene 3,1 % (2 pruebas unitarias) y Android/Windows son scripts sin pruebas. Cuando la cobertura suba se podrá añadir la condición.

### Hallazgos del último análisis

| Proyecto | Archivo | Regla | Hallazgo |
|---|---|---|---|
| web | `shared/validation.ts:96` | S8786 | Expresión regular con retroceso superlineal |
| web | `shared/api/client.ts:31` | S8786 | Expresión regular con retroceso superlineal |
| web | `shared/lib.ts:78` | S8786 | Expresión regular con retroceso superlineal |
| web | `shared/ui.tsx:233` | S9379 | `autoFocus` reduce accesibilidad |
| web | `shared/ui.tsx:279` | S9379 | `autoFocus` reduce accesibilidad |

### Comandos

```bash
# levantar el servidor
docker compose --env-file .env.sonar -f docker-compose.sonar.yml up -d

# ejecutar pruebas y analisis de las cuatro aplicaciones
SONAR_TOKEN=<token> bash scripts/sonar-scan.sh

# detener
docker compose --env-file .env.sonar -f docker-compose.sonar.yml stop
```

Los servicios usan `restart: "no"`: tras reiniciar Docker hay que levantarlos de nuevo.