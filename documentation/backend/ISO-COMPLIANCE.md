
# Alineación con ISO — CUNTienda

> Proyecto académico de Calidad de Software.
>
> Este documento evalúa la alineación del proyecto con las
> normas seleccionadas y registra las evidencias disponibles.
> No constituye una certificación ni sustituye una auditoría.

## Identificación

| Aspecto | Información |
|---|---|
| Proyecto | CUNTienda |
| Caso de aplicación | Salsamentaria La Granja |
| Arquitectura | Monorepo multiaplicación |
| Plataformas | Web, Android y Windows |
| Evaluación inicial | 2026-12-05 |
| Última actualización | 2026-12-26 |
| Rama de integración | la-rama-de-angel (integración a develop) |
| Estado | Implementado y verificado localmente; evaluación académica vigente en la Parte V |

## Metodología

La evaluación se realiza mediante la identificación de
artefactos, prácticas, verificaciones y evidencias del proyecto.

La presencia de una herramienta no implica por sí sola
el cumplimiento de una norma.

### Leyenda

| Estado | Significado |
|---|---|
| Cumple | Existe evidencia verificable para el criterio evaluado. |
| Parcial | Existe implementación o evidencia inicial, pero es insuficiente. |
| No cumple | No se dispone de evidencia suficiente. |
| N/A | No aplica al alcance evaluado. |
| Pendiente de verificar | Requiere comprobación adicional. |

Los estados históricos se conservan para trazabilidad.

Los porcentajes originales corresponden a estimaciones
registradas por el equipo y no a resultados de auditoría.

Su metodología de cálculo deberá revisarse antes de
presentarlos como indicadores definitivos.

---

# Parte I — Evaluación histórica

Evaluación original realizada el 2026-12-05 sobre
la rama la-rama-de-angel.

Las siguientes tablas corresponden a la línea base previa
a la primera implementación de herramientas de calidad.

## 1. Resumen histórico

| Norma | Cumple | Parcial | No cumple | Alineación reportada |
|---|---|---|---|---|
| ISO 9001 | 0 | 5 | 4 | 56 % |
| ISO/IEC 27001 | 0 | 6 | 8 | 43 % |
| ISO/IEC 25010 | 0 | 6 | 2 | 75 % |
| ISO/IEC 29119 | 0 | 2 | 4 | 33 % |

Estos valores se conservan como registro histórico.

Se identificaron diferencias entre algunos conteos del
resumen y las tablas detalladas. Por tanto, los porcentajes
no deben considerarse resultados definitivos ni utilizarse
para calcular nuevos avances sin revisar la metodología.

## 2. ISO 9001 — Gestión de la calidad

| Cláusula | Requisito | Evidencia histórica | Estado original |
|---|---|---|---|
| 4.1–4.3 | Contexto, partes interesadas, alcance | functional-requirements.md, secciones 1 y 2 | Parcial |
| 5.2 | Política de calidad | Sin evidencia | No cumple |
| 6.1 | Riesgos y oportunidades | PLAN.md, sección 9 | Parcial |
| 6.2 | Objetivos de calidad medibles | Sin evidencia | No cumple |
| 7.5 | Información documentada | documentation/, README y Git | Parcial |
| 8.2 | Requisitos del cliente | Requerimientos funcionales | Cumple |
| 8.3 | Diseño y desarrollo | API-ENDPOINTS.md, DATABASE-MODEL.md y PLAN.md | Cumple |
| 8.5 | Producción y provisión | Docker Compose | Parcial |
| 9.1–9.3 | Seguimiento, auditoría y revisión | Sin evidencia | No cumple |
| 10.2 | No conformidades y acción correctiva | Issues y Pull Requests | Parcial |

Brechas originales:

- Política y objetivos de calidad.
- Registro de riesgos.
- Auditoría interna simulada.
- Registro de no conformidades.

## 3. ISO/IEC 27001 — Seguridad de la información

Evaluación histórica de controles del Anexo A, edición 2022.

| Control | Requisito | Evidencia histórica | Estado original |
|---|---|---|---|
| A.5.1 | Políticas de seguridad | Sin evidencia | No cumple |
| A.5.9 | Inventario de activos | Repositorio, documentación y Compose | Parcial |
| A.5.15 | Control de acceso | Diseño JWT y roles | Parcial |
| A.8.2 | Acceso privilegiado | Rol ADMIN en el modelo | Parcial |
| A.8.8 | Gestión de vulnerabilidades | Sin npm audit en CI | No cumple |
| A.8.9 | Configuración segura | .env.example y CORS | Parcial |
| A.8.12 | Prevención de fuga de datos | .gitignore y .env excluido | Parcial |
| A.8.13 | Copias de seguridad | Pendiente | No cumple |
| A.8.15 | Registro de eventos | Sin evidencia | No cumple |
| A.8.16 | Monitoreo | /api/health | Parcial |
| A.8.24 | Uso de criptografía | Argon2id y JWT planificados | Parcial |
| A.8.25 | Ciclo de vida seguro | Ramas y Pull Requests | Parcial |
| A.8.28 | Codificación segura | Sin lint ni SAST | No cumple |
| A.8.32 | Gestión de cambios | Git y Pull Requests | Parcial |
| A.6 | Concientización del personal | Sin evidencia | No cumple |
| A.7 | Seguridad física | Despliegue local | N/A |

Brechas originales:

- Política de seguridad.
- Inventario de activos.
- Registro de riesgos.
- Registro de eventos.
- Helmet.
- Gestión de vulnerabilidades.
- Backups.
- Análisis estático.

## 4. ISO/IEC 25010 — Calidad del producto

| Característica | Evidencia histórica | Estado original |
|---|---|---|
| Adecuación funcional | RF identificados, módulos pendientes | Parcial |
| Eficiencia de desempeño | Sin pruebas de carga | No cumple |
| Compatibilidad | Docker y clientes previstos | Parcial |
| Usabilidad | Sin interfaz comercial implementada | N/A |
| Fiabilidad | Healthcheck y transacción diseñada | Parcial |
| Seguridad | Diseño de autenticación y roles | Parcial |
| Mantenibilidad | Estructura modular y TypeScript | Parcial |
| Portabilidad | Docker Compose | Parcial |

Brechas originales:

- Pruebas automatizadas.
- Análisis estático.
- Métricas de desempeño.

Se conserva la clasificación de características utilizada
en la evaluación académica original. La edición normativa
de referencia deberá identificarse expresamente antes
de consolidar la evaluación definitiva.

## 5. ISO/IEC 29119 — Pruebas de software

| Proceso | Evidencia histórica | Estado original |
|---|---|---|
| Política y organización de pruebas | Sin evidencia | No cumple |
| Plan de pruebas | E2E.md | Parcial |
| Diseño de casos | Sin evidencia | No cumple |
| Ejecución de pruebas | Verificación manual documentada | Parcial |
| Informe de resultados | E2E.md | Parcial |
| Trazabilidad requisito a caso | Sin evidencia | No cumple |

Brechas originales:

- Plan de pruebas.
- Catálogo de casos.
- Matriz de trazabilidad.
- Informe por release.

## 6. Herramientas de la propuesta original

| Herramienta | Estado histórico |
|---|---|
| ESLint | No |
| Prettier | No |
| SonarQube | No |
| Jest | No |
| Supertest | No |
| Playwright | No |
| React Native Testing Library | No |
| Postman | No |
| GitHub Actions | No |
| GitHub Projects / Issues / PR | Parcial |
| Swagger / OpenAPI | No |
| PlantUML | Parcial, diagramas Mermaid |
| Helmet | No |
| Argon2 | Planificado |
| Prisma | Decidido, no instalado |
| DBeaver | Herramienta local |

Esta tabla representa exclusivamente el estado histórico
previo a las implementaciones posteriores.

## 7. Plan original para cerrar brechas

### P0 — Obligatorio para el ACA

1. ESLint y Prettier.
2. Jest y Supertest.
3. GitHub Actions.
4. SonarQube.
5. Plan de pruebas y matriz de trazabilidad.
6. Política de seguridad.
7. Helmet, validación y logging.
8. Actualización del README.

### P1 — Recomendado

9. Swagger/OpenAPI.
10. Backups documentados y probados.
11. Registro de no conformidades.
12. Métricas de desempeño.

### P2 — Opcional

13. GitHub Projects.
14. Release versionado y changelog.
15. Auditoría interna simulada.

---

# Parte II — Primera fase de calidad del backend

## 8. Implementación reportada el 2026-12-05

| Herramienta | Estado reportado | Evidencia |
|---|---|---|
| ESLint | Funcionando | npm run lint, 0 errores |
| Prettier | Configurado | .prettierrc |
| Jest | Funcionando | 2 pruebas satisfactorias |
| Supertest | Instalado | Pruebas de API previstas |
| GitHub Actions | Configurado | .github/workflows/ci.yml |
| SonarQube | Configurado | sonar-project.properties |
| Plan de pruebas | Creado | TEST-PLAN.md |
| Política de seguridad | Creada | SECURITY-POLICY.md |
| npm audit | Configurado en CI | Paso no bloqueante reportado |

### Resultados históricos

```text
npm run lint   → exit 0
npm test       → 2 passed
npm run build  → exit 0
```

Estos resultados corresponden a la ejecución original
documentada por el equipo.

No representan una nueva ejecución sobre el estado actual.

## 9. Alineación histórica reportada después de la fase inicial

| Norma | Antes | Después |
|---|---|---|
| ISO 9001 | 56 % | 67 % |
| ISO/IEC 27001 | 43 % | 57 % |
| ISO/IEC 25010 | 75 % | 81 % |
| ISO/IEC 29119 | 33 % | 67 % |

Los valores anteriores se mantienen para trazabilidad.

No se recalculan ni se validan en esta actualización.

## 10. Pendientes identificados en la primera fase

- Implementar y verificar los módulos comerciales.
- Ejecutar SonarQube y adjuntar el reporte.
- Verificar los mecanismos de seguridad del backend.
- Implementar respaldos y restauración.
- Realizar una auditoría interna simulada.
- Consolidar el registro de no conformidades.

---

# Parte III — Integración multiplataforma

## 11. Actualización del 2026-12-08

Rama: feature/cristian-hernandez.

La arquitectura tecnológica incorpora:

- NestJS y TypeScript.
- PostgreSQL y Prisma.
- React, Vite y TypeScript.
- Capacitor para Android.
- Electron para Windows.
- Docker Compose.
- GitHub y GitHub Actions.
- SonarQube como herramienta de análisis estático.

Las tres aplicaciones cliente reutilizan el código fuente
de la interfaz React y mantienen configuraciones y
compilaciones independientes.

Todas consumen la misma API REST.

Las verificaciones realizadas corresponden a la
integración tecnológica inicial.

## 12. Evidencias actuales

| ID | Evidencia | Ubicación o referencia |
|---|---|---|
| EV-01 | Arquitectura multiplataforma | ../docker-architecture.md |
| EV-02 | Requerimientos funcionales v0.4 | ../functional-requirements.md |
| EV-03 | Verificaciones manuales de integración | ../E2E.md |
| EV-04 | Configuración Docker consolidada | ../../docker-compose.yml |
| EV-05 | Configuración Android | ../../apps/mobile/capacitor.config.json |
| EV-06 | Automatización Android | ../../apps/mobile/build.cjs |
| EV-07 | Configuración Electron | ../../apps/desktop/main.cjs |
| EV-08 | Automatización Windows | ../../apps/desktop/build.cjs |
| EV-09 | Documentación Android | ../../apps/mobile/README.md |
| EV-10 | Documentación Windows | ../../apps/desktop/README.md |
| EV-11 | Documentación general | ../../readme.md |
| EV-12 | Configuración Sonar | ../../sonar-project.properties |
| EV-13 | Integración continua | ../../.github/workflows/ci.yml |
| EV-14 | Plan de pruebas del backend | TEST-PLAN.md |
| EV-15 | Política de seguridad | SECURITY-POLICY.md |
| EV-16 | Infraestructura independiente de SonarQube | ../../docker-compose.sonar.yml |
| EV-17 | Automatización del análisis estático | ../../scripts/sonar-scan.sh |
| EV-18 | Resultados históricos de SonarQube y cobertura | ../sonarqube.md |
| EV-19 | Validaciones de autenticación JWT y TypeScript | ../E2E.md |
| EV-20 | Separación de ambientes Docker | ../docker-architecture.md |
| EV-21 | Objetivos e indicadores de calidad | QUALITY-PLAN.md |
| EV-22 | Configuración de producción y cliente | ../../docker-compose.prod.yml y ../../docker-compose.client.yml |

Las nuevas evidencias de integración se encuentran
documentadas en la rama de trabajo.

Su incorporación definitiva al historial del repositorio
se realizará mediante commit y Pull Request.

### 12.1 Evidencias gráficas históricas

Se confirmó mediante git ls-files la existencia de:

- ../evidence/e2e-desktop-1440.png
- ../evidence/e2e-dev-desktop-1440.png
- ../evidence/e2e-dev-mobile-390.png
- ../evidence/e2e-dev-tablet-768.png
- ../evidence/e2e-mobile-390.png
- ../evidence/e2e-prod-1440.png
- ../evidence/e2e-tablet-768.png

La existencia de los archivos fue comprobada.
Su contenido no fue inspeccionado en esta actualización.

Las capturas de las nuevas aplicaciones Android y Windows
deberán incorporarse como evidencias adicionales.

### 12.2 Inventario del backend implementado

El backend es el único componente que expone las reglas
de negocio; los tres clientes consumen la misma API REST.

| Elemento | Estado | Evidencia |
|---|---|---|
| Modelo de datos | 4 entidades (`User`, `Product`, `Sale`, `SaleItem`) y `AuditLog` | `DATABASE-MODEL.md` |
| Migración inicial | `20261206013827_init` aplicada | `../../apps/api/prisma/migrations/` |
| Endpoints | 20: 3 de autenticación, 6 de usuarios, 6 de productos, 4 de ventas y 1 de salud | `API-ENDPOINTS.md` |
| Casos de uso | Requisitos funcionales cubiertos por módulo | `USE-CASES.md` |
| Datos iniciales | Usuario administrador de seed | `../../apps/api/prisma/seed.ts` |
| Verificación funcional | 33 de 33 pruebas E2E y 45 de 45 validaciones de contrato | `TEST-PLAN.md`, `E2E-API.md` |
| Regla de negocio crítica | La venta valida stock dentro de una transacción; no admite stock negativo | `../../apps/api/src/sales/` |

La documentación del contrato se publica con Swagger en
`/api/docs` cuando la API está en ejecución.

## 13. Aportes a ISO 9001

| Aspecto evaluado | Avance actual | Estado |
|---|---|---|
| Contexto y alcance | Caso de aplicación y requerimientos documentados | Parcial |
| Información documentada | README y documentos técnicos actualizados | Parcial |
| Diseño y desarrollo | Arquitectura multiplataforma implementada | Parcial |
| Control de cambios | Rama de trabajo y modificaciones identificadas mediante Git | Parcial |
| Seguimiento de resultados | Verificaciones de integración, Jest y métricas históricas de SonarQube | Parcial |
| Acciones correctivas | Defectos técnicos y correcciones de SonarQube documentados en E2E.md | Parcial |

### Pendientes

- Validación del alcance con las partes interesadas.
- Validar y evaluar los objetivos medibles establecidos en QUALITY-PLAN.md.
- Evaluar y aprobar el registro preliminar de riesgos de SECURITY-POLICY.md.
- Aprobación de cambios mediante Pull Request.
- Registro de no conformidades.
- Evaluación académica del proceso de calidad.

## 14. Aportes a ISO/IEC 27001

| Aspecto evaluado | Evidencia actual | Estado |
|---|---|---|
| Autenticación | Inicio de sesión ADMIN, generación JWT, acceso autenticado y rechazo HTTP 401 verificados | Parcial |
| Control de acceso | Roles implementados en el backend | Parcial |
| Protección de credenciales | Archivos de entorno excluidos de Git | Parcial |
| Configuración segura | JWT_SECRET obligatorio de 64 caracteres hexadecimales y rechazo del inicio con secreto vacío | Parcial |
| Seguridad de Electron | Sandbox, context isolation y web security | Parcial |
| Navegación de Electron | Restricción de navegación externa | Parcial |
| Seguridad del contenido | CSP en la aplicación de escritorio | Parcial |
| Gestión de vulnerabilidades | Auditorías npm ejecutadas y análisis estático mediante SonarQube | Parcial |
| Monitoreo | Endpoint /api/health operativo | Parcial |
| Gestión de cambios | Git, rama de trabajo y workflow de integración continua | Parcial |
| Separación de ambientes | Nombres de contenedores y volúmenes PostgreSQL independientes | Parcial |
| Gestión de secretos | Archivos privados excluidos de Git y configuración compartida sin dependencia del override | Parcial |
| Registro de eventos | Servicio de auditoría del backend; cobertura completa pendiente de comprobar | Parcial |
| Análisis estático | SonarQube operativo sobre el alcance configurado | Parcial |
| Comunicación HTTPS | Pendiente de despliegue definitivo | No cumple |
| Copias de seguridad | Sin nueva evidencia de restauración | Pendiente de verificar |

### 14.1 Vulnerabilidades de dependencias

Resultados observados durante la instalación de las
herramientas de compilación:

| Aplicación | Vulnerabilidades reportadas | Estado |
|---|---|---|
| Android | 1 alta | Pendiente de evaluación |
| Windows | 11 moderadas y 1 alta | Pendiente de evaluación |

Los hallazgos corresponden al árbol de dependencias
analizado durante la preparación del entorno.

Se verificó que npm audit --omit=dev no reportó
vulnerabilidades en las dependencias clasificadas
como producción en esos análisis.

Esto no garantiza que los instaladores estén libres
de vulnerabilidades.

No se aplicaron actualizaciones forzadas que pudieran
introducir cambios incompatibles.

### 14.2 Pendientes de seguridad

- Evaluar y gestionar las vulnerabilidades identificadas.
- Ampliar las pruebas de JWT_SECRET inválido, tokens expirados y autorización por roles.
- Configurar HTTPS para producción.
- Verificar el control de acceso en las tres plataformas.
- Revisar el algoritmo y la política de contraseñas.
- Revisar exposición de puertos.
- Implementar respaldo y restauración.
- Evaluar la firma de los instaladores.
- Consolidar inventario de activos y registro de riesgos.

## 15. Aportes a ISO/IEC 25010

| Característica | Evidencia actual | Estado |
|---|---|---|
| Adecuación funcional | Backend implementado e integración inicial de clientes | Parcial |
| Eficiencia de desempeño | Tiempos de compilación registrados, sin pruebas de carga del producto | Pendiente de verificar |
| Compatibilidad | Web, Android y Windows conectados a la misma API | Parcial |
| Usabilidad | Interfaz inicial compartida; pruebas comerciales pendientes | Parcial |
| Fiabilidad | Healthchecks y recuperación de conectividad | Parcial |
| Seguridad | Autenticación JWT validada, gestión de secretos y protecciones de Electron | Parcial |
| Mantenibilidad | Código React compartido, TypeScript, ESLint, scripts independientes y análisis SonarQube | Parcial |
| Portabilidad | APK Android y EXE Windows generados y ejecutados | Parcial |

### 15.1 Compatibilidad

Se verificó la conectividad de:

- Aplicación web.
- Aplicación Android en emulador.
- Aplicación Electron instalada en Windows.

Las tres aplicaciones utilizaron el mismo backend local.

No se han completado las pruebas de transacciones
comerciales entre las tres plataformas.

### 15.2 Mantenibilidad

La arquitectura evita mantener tres implementaciones
independientes de la interfaz comercial.

Cada cliente dispone de su propia configuración
y proceso de compilación.

El código compartido se mantiene en apps/web/src.

### 15.3 Portabilidad

Se verificó la generación de:

- Aplicación web compilada.
- APK debug para Android.
- Instalador EXE para Windows x64.

No se ha validado todavía una matriz completa de
dispositivos, versiones de sistemas operativos y
condiciones de instalación.

## 16. Aportes a ISO/IEC 29119

| Aspecto | Evidencia actual | Estado |
|---|---|---|
| Planificación de pruebas | TEST-PLAN.md | Parcial |
| Diseño de casos | Casos de integración identificados en E2E.md | Parcial |
| Ejecución | Verificaciones manuales multiplataforma | Parcial |
| Informe de resultados | E2E.md | Parcial |
| Registro de defectos | Defectos y acciones correctivas documentados | Parcial |
| Pruebas automatizadas | Jest operativo, 2 pruebas iniciales aprobadas y reporte LCOV generado | Parcial |
| Trazabilidad funcional | Pendiente de consolidación | Parcial |

### 16.1 Resultados de integración registrados

| Indicador | Resultado documentado |
|---|---|
| Plataformas conectadas | 3 de 3 |
| Instaladores nativos generados | 2 de 2 |
| Casos manuales de integración documentados como satisfactorios | 16 de 16 |
| Defectos nuevos de integración resueltos | 3 |
| Cobertura global histórica SonarQube | 2.6% |
| Cobertura histórica de líneas del backend | 4.98% |
| Pruebas automatizadas Jest | 2 de 2 aprobadas |
| Autenticación JWT directamente contra la API | Validada localmente |
| Medición posterior a las modificaciones JWT | Ejecutada; Quality Gate Passed |
| Pruebas comerciales multiplataforma | Pendientes |

Los resultados corresponden a las verificaciones manuales
registradas en E2E.md.

No equivalen a cobertura de código, cobertura de
requerimientos ni aceptación del producto terminado.

---

# Parte IV — Herramientas y aseguramiento de calidad

## 17. Estado de las herramientas

| Herramienta | Alcance | Estado |
|---|---|---|
| Git | Control de versiones | En uso |
| GitHub | Repositorio y colaboración | En uso |
| GitHub Actions | Integración continua | Configurado para backend y clientes; ejecución remota pendiente |
| SonarQube | Análisis estático | Operativo sobre backend, React y scripts propios de clientes |
| SonarScanner CLI | Automatización del análisis | Operativo |
| LCOV | Reportes de cobertura | Operativo |
| ESLint | Calidad de código | Configurado en backend |
| Prettier | Formato de código | Configurado en backend |
| Jest | Pruebas unitarias | Operativo, 2 pruebas iniciales aprobadas |
| Supertest | Pruebas de API | Instalado según registro histórico |
| TypeScript | Verificación de tipos | Validado en clientes y backend Windows/Docker |
| Swagger | Documentación de API | Operativo |
| Prisma | Persistencia y migraciones | Operativo |
| npm audit | Revisión de dependencias | Ejecutado |
| Vitest | Pruebas del frontend | Previsto |
| React Testing Library | Pruebas de componentes React | Previsto |
| MSW | Simulación de servicios para pruebas | Previsto |
| Playwright | Pruebas E2E de interfaz web | Previsto |
| Android Studio | Compilación y pruebas Android | En uso |
| Electron Builder | Empaquetado Windows | En uso |

React Native Testing Library deja de formar parte
del stack previsto, debido a la adopción de Capacitor
con una interfaz React compartida.

Las herramientas previstas no se consideran instaladas
ni operativas hasta verificar su implementación.

## 18. Indicadores de calidad y resultados iniciales

Fecha de referencia: 2026-12-08.

Los resultados de SonarQube corresponden a los análisis
locales realizados antes de las últimas modificaciones
de seguridad JWT.

| Indicador | Fuente | Resultado registrado |
|---|---|---|
| Errores ESLint | ESLint | 0 |
| Errores TypeScript backend Windows | TypeScript | 0 |
| Pruebas automatizadas aprobadas | Jest | 2/2 |
| Cobertura de instrucciones backend | Jest | 5.06% |
| Cobertura de líneas backend | Jest | 4.98% |
| Cobertura de funciones backend | Jest | 3.57% |
| Cobertura de ramas backend | Jest | 0% |
| Cobertura global histórica | SonarQube | 2.6% |
| Duplicación global histórica | SonarQube | 3.0% |
| Incidencias abiertas iniciales | SonarQube | 3 |
| Incidencias abiertas segundo análisis | SonarQube | 0 |
| Incidencias de fiabilidad segundo análisis | SonarQube | 0 |
| Incidencias de seguridad segundo análisis | SonarQube | 0 |
| Quality Gate histórico | SonarQube | Passed |
| Configuraciones Docker comerciales | Docker Compose | 3/3 válidas |
| Plataformas conectadas inicialmente | E2E.md | 3/3 |
| Instaladores iniciales generados | E2E.md | 2/2 |
| Casos manuales de integración inicial | E2E.md | 16/16 |
| Vulnerabilidades de dependencias | npm audit | Pendientes de tratamiento |
| Complejidad del código | SonarQube | Pendiente de consolidar |
| Deuda técnica | SonarQube | Pendiente de consolidar |
| Rendimiento de API | Pruebas de desempeño | Pendiente |
| Cumplimiento de requisitos | Matriz de trazabilidad | Pendiente |
| Ejecución remota de CI | GitHub Actions | Pendiente |

El tercer análisis realizado después de los cambios JWT
confirmó cero incidencias abiertas y Quality Gate Passed.

La cobertura global se mantuvo en 2.6% y la duplicación
global en 3.0%. Jest registró dos pruebas aprobadas y
una cobertura de líneas del backend de 4.92%.

El registro actualizado se encuentra en sonarqube.md,
sección 14.3.

### 18.1. Evaluación de objetivos internos

| Indicador | Objetivo | Evaluación |
|---|---|---|
| Errores ESLint | 0 | Alcanzado en la ejecución registrada |
| Errores TypeScript | 0 | Alcanzado en las verificaciones registradas |
| Pruebas ejecutadas aprobadas | 100% | Alcanzado para los casos existentes |
| Cobertura de módulos de negocio | Mayor o igual a 60% | Pendiente de demostrar |
| Incidencias abiertas SonarQube | 0 | Alcanzado en el segundo análisis |
| Duplicación | Menor a 3% | No alcanzado |
| Vulnerabilidades altas | 0 | Pendiente |
| Deuda técnica | Menor a 5 días | Pendiente de verificar |
| Quality Gate | Passed | Alcanzado históricamente |
| Casos funcionales críticos | 100% aprobados | Pendiente |

Los objetivos se encuentran definidos en QUALITY-PLAN.md
y corresponden a criterios internos del proyecto.

La cobertura global de SonarQube no equivale a la
cobertura exclusiva del backend ni demuestra el
cumplimiento de los requisitos funcionales.

Un Quality Gate aprobado no garantiza la ausencia
de vulnerabilidades ni el cumplimiento integral ISO.

### 18.2. Acciones correctivas verificadas

| Componente | Hallazgo | Resultado |
|---|---|---|
| Electron | Dos promesas sin manejo de rechazo | Corregidas y verificadas en SonarQube |
| Web | Expresión regular con riesgo de rendimiento | Corregida y verificada en SonarQube |
| Backend | Secreto JWT predeterminado | Eliminado |
| Backend | Validación obligatoria de JWT_SECRET | Implementada |
| Backend | Recomendación S6582 | Corregida; tercer análisis sin incidencias abiertas |
| Docker | Dependencia del override local | Eliminada de la configuración activa |
| Docker | Volumen compartido entre desarrollo y producción | Configuración separada y validada |
| Windows | Diagnósticos por dependencias ausentes | Resueltos mediante preparación local y tsc |

Consultar E2E.md para conocer los procedimientos,
resultados y registros de las verificaciones.

### 18.3. Metodología de evaluación normativa

Los indicadores anteriores no deben convertirse
automáticamente en porcentajes de cumplimiento ISO.

Para una evaluación definitiva será necesario:

1. Identificar la edición normativa aplicable.
2. Delimitar los requisitos y controles evaluados.
3. Establecer criterios verificables de evaluación.
4. Asociar cada criterio con evidencias.
5. Determinar el estado de cada criterio.
6. Revisar los resultados con el equipo.
7. Documentar las limitaciones y acciones pendientes.

Los porcentajes históricos se conservan únicamente
para trazabilidad y no se recalculan en esta actualización.

## 19. Plan de acción actualizado

### Prioridad alta

1. Mantener la configuración multiplataforma consolidada.
2. Verificar GitHub Actions en el repositorio remoto.
3. Mantener el análisis SonarQube durante el desarrollo funcional.
4. Ampliar las verificaciones automatizadas del backend.
5. Implementar las interfaces comerciales.
6. Incorporar pruebas automatizadas del frontend.
7. Verificar las operaciones comerciales desde las
   tres plataformas.
8. Consolidar la matriz de trazabilidad.

### Prioridad media

9. Evaluar las vulnerabilidades identificadas.
10. Realizar pruebas de rendimiento.
11. Realizar pruebas responsive y de accesibilidad.
12. Configurar HTTPS.
13. Verificar respaldo y restauración.
14. Generar los instaladores definitivos.

### Cierre académico

15. Consolidar los informes de calidad.
16. Adjuntar evidencias de GitHub Actions y SonarQube.
17. Registrar métricas de proceso y producto.
18. Revisar la alineación con las normas seleccionadas.
19. Incorporar evidencias al documento académico.

## 20. Evidencias para la sustentación

- Repositorio y estructura multiaplicación.
- Historial de commits y Pull Requests.
- Requerimientos funcionales.
- Diagramas de arquitectura.
- Contratos de API y modelo de datos.
- Aplicación web operativa.
- Aplicación Android instalada.
- Aplicación Windows instalada.
- Operaciones sobre una misma base de datos.
- Plan de pruebas y matriz de trazabilidad.
- Resultados de pruebas automatizadas.
- Reporte de GitHub Actions.
- Reporte de SonarQube.
- Registro de defectos y acciones correctivas.
- Indicadores medidos de calidad.

Las evidencias pendientes deberán generarse y
verificarse antes de la sustentación.

## 21. Conclusión

CUNTienda presenta avances verificables en la
integración tecnológica, documentación, configuración
del entorno y reutilización del código fuente.

La arquitectura multiplataforma proporciona una base
para fortalecer la mantenibilidad, compatibilidad
y portabilidad del producto.

La infraestructura de análisis estático se encuentra
operativa y dispone de resultados históricos medidos.

Las modificaciones de seguridad JWT fueron verificadas
mediante compilación, ESLint y pruebas manuales de API.

La evaluación definitiva requiere completar las
funcionalidades comerciales, ampliar las pruebas
automatizadas, incrementar la cobertura y verificar
los controles de seguridad pendientes.

La ejecución remota de GitHub Actions, el despliegue
actualizado de producción y cliente, y las pruebas
de aceptación permanecen pendientes.

No se declara certificación ni cumplimiento total
de las normas ISO.

## 22. Control de actualizaciones

| Fecha | Actualización |
|---|---|
| 2026-12-05 | Evaluación inicial de alineación ISO. |
| 2026-12-05 | Incorporación de la primera fase de herramientas de calidad del backend. |
| 2026-12-08 | Actualización de evidencias de integración multiplataforma con React, Capacitor y Electron. Se conservan los resultados históricos sin recalcular porcentajes. |
| 2026-12-08 | Incorporación de SonarQube, Jest, LCOV, validaciones JWT, TypeScript Windows, separación de ambientes y objetivos de calidad. |

## 23. Documentación relacionada

- [README principal](../../readme.md).
- [Arquitectura técnica](../docker-architecture.md).
- [Requerimientos funcionales](../functional-requirements.md).
- [Evidencias E2E](../E2E.md).
- [Plan de calidad](QUALITY-PLAN.md).
- [Plan de pruebas](TEST-PLAN.md).
- [Política de seguridad](SECURITY-POLICY.md).
- [Contratos de API](API-ENDPOINTS.md).
- [Modelo de datos](DATABASE-MODEL.md).
- [SonarQube y resultados de calidad](../sonarqube.md).
- [Reporte métrico](../metrics-report.md).
- [Diagramas UML](../uml/diagramas.md).

---

# Parte V — Estado actual (2026-12-26)

Las Partes I a IV conservan el registro histórico. Esta parte resume la
evidencia vigente tras completar las funcionalidades, las pruebas y el
análisis de calidad.

## 24. Resumen de evidencias actuales

| Hecho verificado | Resultado |
|---|---|
| Módulos funcionales | Auth (JWT + Argon2), usuarios, productos, ventas, devoluciones, auditoría, indicadores, health |
| Aplicaciones funcionales | Web (React/Vite), Android (Capacitor + APK debug), Windows (Electron + instalador NSIS) |
| Pruebas automatizadas | Web 342, API 184, Android 5, Windows 17 (548 en total) |
| Cobertura | 100 % en líneas, ramas y funciones en las 4 aplicaciones |
| SonarQube | 4 Quality Gates aprobados; 0 bugs, 0 vulnerabilidades, 0 code smells, 0 % duplicación |
| Código nuevo | Cobertura 100 %; 0 líneas y 0 condiciones sin cubrir |
| Integración continua | Workflow `ci.yml` (jobs `api` y `clients`); ejecución local verificada, ejecución remota pendiente |
| Documentación | README con arquitectura e instalación, UML, modelo de datos, endpoints, plan de pruebas, E2E, reporte métrico |
| Seguridad | Helmet, CORS, JWT obligatorio (≥32 caracteres), Argon2, validación con `ValidationPipe`, CSP y sandbox en Electron, `.env` excluido de Git, `npm audit` en CI |
| Evidencias gráficas | `documentation/evidence/` (web responsive y escritorio) |

## 25. ISO 9001 — Gestión de la calidad

| Cláusula | Evidencia vigente | Estado |
|---|---|---|
| 4.1–4.3 Contexto y alcance | `functional-requirements.md`, `readme.md` §1–2 | Cumple |
| 5.2 Política de calidad | Objetivos de calidad en `QUALITY-PLAN.md`; calidad como prioridad en el proyecto | Parcial |
| 6.1 Riesgos | Riesgos técnicos en `E2E.md` §15.4 y `SECURITY-POLICY.md` | Parcial |
| 6.2 Objetivos medibles | `QUALITY-PLAN.md`, resultados en `metrics-report.md` | Cumple |
| 7.5 Información documentada | `documentation/`, README, Git y Pull Requests | Cumple |
| 8.2 Requisitos del cliente | `functional-requirements.md` y casos de uso | Cumple |
| 8.3 Diseño y desarrollo | `ARCHITECTURE.md`, `docker-architecture.md`, `uml/diagramas.md` | Cumple |
| 8.5 Producción y provisión | `docker-compose*.yml`, `scripts/` | Cumple |
| 9.1 Seguimiento y medición | SonarQube, cobertura, pruebas automatizadas, reporte métrico | Cumple |
| 10.2 No conformidades y acción correctiva | Correcciones registradas en `E2E.md` §15 y §18.2, y en este documento | Cumple |

Pendiente: auditoría interna formal y registro de no conformidades como proceso.

## 26. ISO/IEC 27001 — Seguridad de la información

| Control | Evidencia vigente | Estado |
|---|---|---|
| A.5.1 Políticas de seguridad | `SECURITY-POLICY.md` | Cumple |
| A.5.9 Inventario de activos | `docker-architecture.md`, repositorio, documentación | Cumple |
| A.5.15 Control de acceso | JWT + roles ADMIN/CASHIER; `JwtAuthGuard` y `RolesGuard` | Cumple |
| A.8.2 Acceso privilegiado | Endpoints de usuarios restringidos a ADMIN | Cumple |
| A.8.8 Gestión de vulnerabilidades | `npm audit` en CI (no bloqueante) y SonarQube (0 vulnerabilidades) | Parcial |
| A.8.9 Configuración segura | `.env.example`, CORS restringido, Helmet, HSTS pendiente de HTTPS | Parcial |
| A.8.12 Prevención de fuga de datos | `.gitignore`, secretos fuera de Git, CSP en Electron | Cumple |
| A.8.13 Copias de seguridad | Sin evidencia de restauración | Pendiente |
| A.8.15 Registro de eventos | Módulo `audit` y logging con `x-correlation-id` | Cumple |
| A.8.16 Monitoreo | `/api/health` y healthchecks de contenedores | Cumple |
| A.8.24 Criptografía | Argon2id para contraseñas y JWT firmado | Cumple |
| A.8.25 Ciclo de vida seguro | Ramas, Pull Requests y CI | Parcial |
| A.8.28 Codificación segura | ESLint, SonarQube, validación de DTOs, `ValidationPipe` | Cumple |
| A.8.32 Gestión de cambios | Git, ramas y PRs | Cumple |
| A.6 Concientización | Documentación de seguridad del proyecto | Parcial |

Pendiente: HTTPS en producción, respaldos probados y firma de instaladores.

## 27. ISO/IEC 25010 — Calidad del producto

| Característica | Evidencia vigente | Estado |
|---|---|---|
| Adecuación funcional | Módulos completos (auth, usuarios, productos, ventas, devoluciones, indicadores); 24 endpoints; 548 pruebas | Cumple |
| Eficiencia de desempeño | Consultas optimizadas (`LEFT JOIN`, índices `pg_trgm` en migración), compilación Vite ~1,5 s; sin pruebas de carga | Parcial |
| Compatibilidad | Web, Android y Windows consumen la misma API; responsive 390/768/1440 | Cumple |
| Usabilidad | Interfaz uniforme, accesibilidad (aria, foco, touch 44 px), iconografía consistente | Cumple |
| Fiabilidad | Healthchecks, manejo de errores de dominio, transacciones de venta y anulación | Cumple |
| Seguridad | Ver ISO 27001 | Cumple |
| Mantenibilidad | Arquitectura hexagonal + features, TypeScript estricto, 0 code smells, 0 % duplicación, cobertura 100 % | Cumple |
| Portabilidad | Instalador NSIS Windows y APK debug Android; Docker Compose | Cumple |

## 28. ISO/IEC 29119 — Pruebas de software

| Proceso | Evidencia vigente | Estado |
|---|---|---|
| Planificación de pruebas | `documentation/backend/TEST-PLAN.md` | Cumple |
| Diseño de casos | Pruebas unitarias y de integración por app; casos E2E en `E2E.md` | Cumple |
| Ejecución de pruebas | Vitest (web), Jest (API), Node test runner (Android/Windows), Playwright (escritorio) | Cumple |
| Informe de resultados | `documentation/E2E.md`, reporte métrico y cobertura LCOV | Cumple |
| Trazabilidad | Requerimientos → módulos → pruebas → evidencias | Parcial |
| Automatización y CI | 548 pruebas, cobertura 100 %; CI configurado, ejecución remota pendiente | Cumple / parcial |

## 29. Conclusión de la evaluación actual

El proyecto cumple los criterios evaluados en las cuatro normas con evidencia
verificable local: funcionalidad completa en tres entornos, pruebas y cobertura
100 %, análisis estático sin incidencias y documentación trazable. Las brechas
residuales son: HTTPS y respaldos en producción, firma del instalador, auditoría
interna formal y ejecución remota de CI.
