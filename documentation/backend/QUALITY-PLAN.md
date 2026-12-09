
# Plan de calidad — CUNTienda

## 1. Identificación

| Aspecto | Información |
|---|---|
| Proyecto | CUNTienda |
| Caso de aplicación | Salsamentaria La Granja |
| Asignatura | Calidad de Software |
| Arquitectura | Monorepo multiaplicación |
| Plataformas | Web, Android y Windows |
| Actualización | 2026-12-08 |
| Responsables | Equipo de desarrollo |

## 2. Objetivo

Establecer criterios, actividades, herramientas e indicadores
para evaluar la calidad del proceso de desarrollo y del
producto software CUNTienda.

La calidad debe demostrarse mediante evidencias verificables,
pruebas, resultados de herramientas y documentación técnica.

## 3. Alcance

El plan comprende los siguientes componentes:

- Backend NestJS y TypeScript.
- Base de datos PostgreSQL y Prisma.
- Interfaz compartida React, Vite y TypeScript.
- Aplicación Android mediante Capacitor.
- Aplicación Windows mediante Electron.
- Infraestructura Docker.
- Integración continua mediante GitHub Actions.
- Análisis estático mediante SonarQube.
- Documentación técnica y funcional.

La interfaz React se mantiene en un único código fuente.
Las aplicaciones cuentan con configuraciones y procesos
de compilación independientes.

## 4. Referentes de calidad

| Norma | Aplicación en el proyecto |
|---|---|
| ISO 9001 | Gestión de calidad, documentación, seguimiento y mejora continua |
| ISO/IEC 25010 | Evaluación de características de calidad del producto |
| ISO/IEC 27001 | Gestión de riesgos y controles de seguridad |
| ISO/IEC/IEEE 29119 | Planificación, diseño, ejecución y documentación de pruebas |

La aplicación de estos referentes tiene alcance académico.

La existencia de herramientas o documentos no constituye
por sí sola cumplimiento integral ni certificación normativa.

Consultar ISO-COMPLIANCE.md para conocer la evaluación
de alineación y las evidencias disponibles.

## 5. Herramientas de calidad

| Herramienta | Finalidad | Estado |
|---|---|---|
| ESLint | Validación estática del backend | Operativo |
| Prettier | Formato consistente del código | Configurado |
| TypeScript | Verificación de tipos | Operativo |
| Jest | Pruebas automatizadas del backend | Operativo |
| Supertest | Pruebas de integración HTTP | Instalado |
| LCOV | Reportes de cobertura | Operativo |
| SonarQube Community Build | Análisis estático y métricas | Operativo |
| SonarScanner CLI | Automatización del análisis | Operativo |
| GitHub Actions | Integración continua | Configurado |
| npm audit | Auditoría de dependencias | Operativo |
| Swagger | Documentación de contratos API | Operativo |
| Android Studio | Verificación y compilación Android | Operativo |
| Electron Builder | Empaquetado Windows | Operativo |
| Vitest | Pruebas unitarias del frontend | Previsto |
| React Testing Library | Pruebas de componentes | Previsto |
| MSW | Simulación de servicios HTTP | Previsto |
| Playwright | Pruebas E2E de interfaz | Previsto |

Las herramientas previstas deberán incorporarse conforme
avance la implementación de las funcionalidades.

### 5.1. Verificación ejecutable

Una norma solo se marca como cumplida cuando su evidencia
existe en el repositorio y se puede ejecutar. Los comandos
de verificación del backend son:

| Comando | Directorio | Resultado esperado |
|---|---|---|
| `npm run lint` | `apps/api` | 0 errores |
| `npm test` | `apps/api` | pruebas en verde |
| `npm run build` | `apps/api` | compilación correcta |
| `npm run prisma:generate` | `apps/api` | cliente generado sin errores |
| `npm run build` | `apps/web` | bundle en `dist/` |
| Workflow `ci` | GitHub Actions | jobs de backend y clientes en verde |

Un documento que describe la práctica no sustituye
la práctica: si el comando no se ejecutó, el criterio
no se considera cumplido.

## 6. Principios de desarrollo

- Aplicar principios de código limpio.
- Evitar duplicación innecesaria mediante DRY.
- Mantener soluciones simples mediante KISS.
- Evitar funcionalidades innecesarias mediante YAGNI.
- Aplicar separación de responsabilidades.
- Utilizar nombres descriptivos.
- Gestionar correctamente excepciones y errores.
- Evitar secretos y credenciales en el código fuente.
- Mantener las dependencias registradas en package-lock.json.
- Documentar las decisiones técnicas relevantes.
- Revisar los cambios mediante Pull Requests.

## 7. Estrategia de pruebas

### 7.1. Pruebas unitarias

Evaluar componentes y servicios de manera aislada.

Backend:

- Autenticación.
- Usuarios.
- Productos.
- Inventario.
- Ventas.
- Indicadores.
- Validaciones y manejo de errores.

Frontend:

- Componentes React.
- Formularios.
- Validaciones.
- Gestión de sesión.
- Presentación de información.
- Manejo de estados y errores.

### 7.2. Pruebas de integración

Verificar la interacción entre:

- API y PostgreSQL.
- Servicios y controladores NestJS.
- Autenticación y autorización.
- Interfaz React y API REST.
- Registro de ventas y actualización de inventario.

### 7.3. Pruebas de extremo a extremo

Validar los flujos comerciales desde la perspectiva
del usuario final.

Las pruebas deberán contemplar las plataformas web,
Android y Windows.

### 7.4. Pruebas no funcionales

- Seguridad.
- Rendimiento.
- Compatibilidad.
- Usabilidad.
- Accesibilidad.
- Fiabilidad.
- Recuperación ante fallos.
- Instalación y portabilidad.

Los casos específicos se registrarán en el plan de pruebas
y en la matriz de trazabilidad.

## 8. Integración continua

El workflow se encuentra en:

.github/workflows/ci.yml

Se ejecuta ante cambios en main, develop, ramas feature,
Pull Requests y ejecuciones manuales.

Verificaciones del backend:

1. Instalación reproducible de dependencias.
2. Generación de Prisma Client.
3. Auditoría npm.
4. Validación ESLint.
5. Pruebas Jest y cobertura.
6. Almacenamiento del reporte LCOV.
7. Compilación NestJS.

Verificaciones de clientes:

1. Instalación reproducible de dependencias.
2. Auditoría npm.
3. Verificación TypeScript.
4. Compilación React y Vite.
5. Sincronización Capacitor.
6. Validación de scripts Electron.
7. Compilación de recursos de escritorio.

Las verificaciones de compilación y pruebas han sido
realizadas localmente.

La ejecución completa de GitHub Actions permanece
pendiente de validación remota.

Las auditorías npm son actualmente no bloqueantes.
Los hallazgos deben revisarse y gestionarse antes
del despliegue definitivo.

## 9. Análisis estático mediante SonarQube

Se utiliza SonarQube Community Build mediante Docker.

El alcance comprende:

- Código fuente del backend.
- Código React compartido.
- Configuración Vite.
- Script de compilación Capacitor.
- Proceso principal Electron.
- Script de compilación Electron.

El análisis se ejecuta desde la raíz del repositorio:

```bash
bash scripts/sonar-scan.sh
```

El procedimiento genera la cobertura de Jest, adapta
las rutas LCOV, ejecuta SonarScanner y envía los
resultados a SonarQube.

Consultar la guía:

[Configuración SonarQube](../sonarqube.md).

El análisis local complementa GitHub Actions.

## 10. Indicadores y objetivos de calidad

Los objetivos constituyen criterios internos del proyecto
y no requisitos numéricos impuestos por las normas ISO.

| Indicador | Objetivo | Fuente |
|---|---|---|
| Errores ESLint | 0 | ESLint |
| Errores TypeScript | 0 | TypeScript |
| Pruebas ejecutadas satisfactoriamente | 100% | Jest y herramientas de pruebas |
| Cobertura de módulos de negocio | Mayor o igual a 60% | Jest y pruebas frontend |
| Incidencias abiertas de SonarQube | 0 como objetivo | SonarQube |
| Duplicación de código | Menor a 3% | SonarQube |
| Deuda técnica | Menor a 5 días | SonarQube |
| Vulnerabilidades altas | 0 | npm audit |
| Quality Gate | Passed | SonarQube |
| Compilaciones satisfactorias | 3 de 3 clientes | Verificaciones de compilación |
| Casos funcionales críticos aprobados | 100% | Plan de pruebas |
| Requisitos funcionales trazables | 100% | Matriz de trazabilidad |
| Integración continua | Ejecución satisfactoria | GitHub Actions |

Los objetivos de cobertura, duplicación, vulnerabilidades
y deuda técnica se conservan del plan original.

Su cumplimiento deberá verificarse antes de la entrega final.

## 11. Línea base de calidad

Resultados obtenidos el 8 de diciembre de 2026.

| Indicador | Segundo análisis | Tercer análisis |
|---|---:|---:|
| Pruebas Jest aprobadas | 2/2 | 2/2 |
| Cobertura de instrucciones backend | 5.06% | 5.01% |
| Cobertura de líneas backend | 4.98% | 4.92% |
| Cobertura de ramas backend | 0% | 0% |
| Cobertura de funciones backend | 3.57% | 3.52% |
| Cobertura global SonarQube | 2.6% | 2.6% |
| Duplicación global SonarQube | 3.0% | 3.0% |
| Incidencias abiertas | 0 | 0 |
| Quality Gate | Passed | Passed |

### 11.1. Indicadores complementarios

| Indicador | Resultado |
|---|---|
| Incidencias iniciales SonarQube | 3 |
| Incidencias iniciales corregidas | 3 de 3 |
| Reducción de incidencias abiertas | 100% |
| Incidencias de seguridad actuales | 0 |
| Incidencias de fiabilidad actuales | 0 |
| Incidencias de mantenibilidad actuales | 0 |
| Cobertura de código nuevo | 0.0% |
| Duplicación de código nuevo | 0.0% |
| Archivos indexados | 39 |
| Archivos JS/TS/CSS analizados | 37/37 |
| Compilaciones de clientes | 3 de 3 satisfactorias |
| TypeScript backend en Windows | Sin errores |
| Autenticación JWT | Validada manualmente |
| Documentos revisados | 16 |
| Enlaces internos válidos | 119 |
| Enlaces internos incorrectos | 0 |

El tercer análisis incorpora las modificaciones
finales de seguridad JWT y corresponde al cierre
de la integración tecnológica inicial.

Los resultados de Jest y SonarQube corresponden
a diferentes alcances y métodos de medición.

La cobertura y la duplicación todavía no alcanzan
los objetivos internos establecidos.

La aprobación del Quality Gate no garantiza la
ausencia de vulnerabilidades ni la aceptación
funcional del producto.

La ejecución remota de GitHub Actions permanece
pendiente de verificación.

Consultar la [guía SonarQube](../sonarqube.md)
para conocer los resultados completos y las
limitaciones del análisis.

## 12. Gestión de incidencias

Cada incidencia identificada deberá registrar:

- Identificador.
- Fecha de detección.
- Componente afectado.
- Descripción del problema.
- Severidad.
- Responsable.
- Acción correctiva.
- Evidencia de verificación.
- Estado.

Estados:

- Abierta.
- En análisis.
- En corrección.
- En validación.
- Cerrada.

Una incidencia se considera cerrada cuando la corrección
ha sido implementada y comprobada.

## 13. Criterios de aceptación

### 13.1. Infraestructura inicial

- Backend y base de datos operativos.
- Compilaciones web, Android y Windows satisfactorias.
- Conectividad de los clientes con la API.
- Autenticación JWT funcional.
- Configuración compartida reproducible.
- Documentación técnica actualizada.
- SonarQube operativo.

### 13.2. Cambios funcionales

- Requerimiento identificado.
- Implementación funcional.
- Validaciones de entrada.
- Manejo adecuado de errores.
- Pruebas correspondientes al cambio.
- Compilación satisfactoria.
- Revisión de impactos de seguridad.
- Documentación actualizada cuando corresponda.

### 13.3. Integración hacia develop

- Cambios revisados mediante Pull Request.
- Verificaciones de integración continua satisfactorias.
- Ausencia de errores de compilación.
- Pruebas correspondientes aprobadas.
- Resultados de análisis estático revisados.
- Hallazgos de seguridad evaluados.
- Ausencia de credenciales privadas en el repositorio.

### 13.4. Entrega final

- Requerimientos funcionales aprobados.
- Flujos comerciales críticos verificados.
- Operaciones comprobadas en las tres plataformas.
- Objetivos de calidad evaluados.
- Incidencias críticas resueltas.
- Instaladores finales disponibles.
- Configuración definitiva de despliegue.
- Evidencias académicas consolidadas.

Las desviaciones de los objetivos deberán documentarse
y evaluarse antes de aprobar la entrega.

## 14. Responsabilidades

| Responsable | Actividad |
|---|---|
| Equipo de desarrollo | Implementación y pruebas |
| Responsable de cada componente | Corrección de incidencias |
| Equipo de calidad | Seguimiento de métricas y evidencias |
| Owner del repositorio | Gestión de accesos e integración |
| Equipo del proyecto | Revisión de requisitos y aceptación |

La asignación individual de responsabilidades se realizará
de acuerdo con la distribución de trabajo del equipo.

## 15. Mejora continua

El ciclo de calidad comprende:

1. Planificar los cambios.
2. Implementar las funcionalidades.
3. Ejecutar las pruebas.
4. Analizar el código.
5. Identificar incidencias.
6. Aplicar correcciones.
7. Verificar nuevamente.
8. Documentar los resultados.

El plan deberá revisarse durante cada entrega académica
y cuando existan cambios significativos en el proyecto.

## 16. Documentación relacionada

- [README principal](../../readme.md).
- [Requerimientos funcionales](../functional-requirements.md).
- [Arquitectura Docker](../docker-architecture.md).
- [Evidencias de integración](../E2E.md).
- [Plan de pruebas](TEST-PLAN.md).
- [Política de seguridad](SECURITY-POLICY.md).
- [Alineación ISO](ISO-COMPLIANCE.md).
- [SonarQube](../sonarqube.md).

---

CUNTienda — Plan de aseguramiento de calidad.
