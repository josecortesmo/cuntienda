
# Política de seguridad — CUNTienda

## 1. Identificación

| Aspecto | Información |
|---|---|
| Proyecto | CUNTienda |
| Caso de aplicación | Salsamentaria La Granja |
| Arquitectura | Monorepo multiaplicación |
| Plataformas | Web, Android y Windows |
| Referente | ISO/IEC 27001:2022 |
| Actualización | 2026-12-08 |
| Responsables | Equipo de desarrollo |

Esta política establece los controles de seguridad
aplicables al proyecto académico CUNTienda.

No constituye una certificación ISO ni garantiza
la ausencia de vulnerabilidades.

## 2. Objetivo

Proteger la confidencialidad, integridad y disponibilidad
de la información mediante controles de autenticación,
autorización, configuración segura, gestión de riesgos
y mejora continua.

## 3. Alcance

- Backend NestJS.
- API REST.
- Base de datos PostgreSQL.
- Persistencia mediante Prisma.
- Aplicación web React.
- Aplicación Android mediante Capacitor.
- Aplicación Windows mediante Electron.
- Infraestructura Docker.
- Repositorio GitHub.
- Integración continua.
- Infraestructura SonarQube.
- Credenciales e instaladores.

## 4. Inventario de activos

| Activo | Clasificación | Responsable |
|---|---|---|
| Código fuente | Información interna | Equipo de desarrollo |
| Base de datos comercial | Información confidencial | Administrador |
| Datos de usuarios | Información confidencial | Administrador |
| Contraseñas de usuarios | Información sensible | Cada usuario |
| JWT_SECRET | Secreto | Administrador |
| Credenciales PostgreSQL | Secreto | Administrador |
| Tokens de SonarQube | Secreto | Responsable de calidad |
| API REST | Servicio | Equipo de desarrollo |
| Infraestructura Docker | Servicio | Equipo de desarrollo |
| Repositorio GitHub | Servicio | Owner del repositorio |
| Instaladores APK y EXE | Artefactos de distribución | Equipo de desarrollo |
| Reportes de calidad | Información interna | Responsable de calidad |
| Credenciales de firma | Secreto | Responsable de distribución |

## 5. Roles y control de acceso

| Rol | Responsabilidad |
|---|---|
| ADMIN | Gestión administrativa según permisos de la API |
| CASHIER | Operaciones comerciales autorizadas |
| Owner del repositorio | Administración del repositorio y sus accesos |
| Desarrollador | Implementación, pruebas y mantenimiento |
| Responsable de calidad | Seguimiento de resultados e incidencias |

Los permisos funcionales específicos se encuentran
documentados en API-ENDPOINTS.md y USE-CASES.md.

Se aplicarán los siguientes principios:

- Mínimo privilegio.
- Credenciales individuales.
- Separación de responsabilidades.
- Autorización de operaciones desde el backend.
- Protección de rutas mediante guards.
- Revisión de accesos privilegiados.

Ocultar una opción en la interfaz no sustituye
la validación de permisos en el backend.

## 6. Autenticación y gestión de sesiones

El backend utiliza JWT para autenticar las solicitudes
a las rutas protegidas.

Las aplicaciones cliente utilizan tokens Bearer.

El secreto de firma JWT permanece exclusivamente
en el entorno del backend.

### 6.1. Configuración JWT

JWT_SECRET debe tener al menos 32 caracteres y se
recomienda generarlo con 32 bytes aleatorios
(64 caracteres hexadecimales).

NestJS rechaza el inicio cuando el secreto:

- No está configurado.
- Está vacío.
- Tiene menos de 32 caracteres.

No se permite utilizar un secreto predeterminado
conocido como alternativa.

Los archivos Docker Compose transmiten JWT_SECRET
al backend mediante variables de entorno.

La configuración no depende de un archivo
docker-compose.override.yml.

La duración predeterminada del token es de un día.

Cualquier modificación de la duración deberá revisar
la coherencia entre la expiración efectiva y la
información devuelta por la API.

### 6.2. Gestión de sesiones

- No compartir tokens de autenticación.
- No registrar tokens completos en logs.
- Gestionar correctamente la expiración.
- Eliminar la sesión local al cerrar sesión.
- Requerir autenticación en operaciones protegidas.
- Aplicar autorización por roles desde el backend.

El almacenamiento seguro de tokens en los clientes
deberá definirse durante la implementación de
las interfaces comerciales.

La rotación del secreto JWT invalida los tokens
firmados con el secreto anterior.

El cierre de sesión local no implica por sí solo
la revocación inmediata del token en el servidor.

### 6.3. Validaciones realizadas

| Verificación | Resultado |
|---|---|
| Inicio con JWT_SECRET válido | Satisfactorio |
| Inicio con JWT_SECRET vacío | Rechazado correctamente |
| Inicio de sesión ADMIN | Satisfactorio |
| Generación del token JWT | Satisfactorio |
| Acceso autenticado a /api/auth/me | Satisfactorio |
| Identificación del rol ADMIN | Satisfactorio |
| Acceso sin token | Rechazado mediante HTTP 401 |

Estas verificaciones fueron realizadas localmente
el 8 de diciembre de 2026.

Las pruebas de autorización de todos los roles
y los escenarios adicionales de autenticación
continúan pendientes.

## 7. Protección de contraseñas

Las contraseñas se almacenan con Argon2id mediante la
librería `argon2`; los hashes persistidos tienen el
prefijo `$argon2id$`.

Se establecen las siguientes disposiciones:

- No almacenar contraseñas en texto plano.
- No devolver hashes en las respuestas de la API.
- No registrar contraseñas en logs.
- Exigir la contraseña actual para el cambio propio.
- Restringir el restablecimiento administrativo
  a los usuarios autorizados.
- Utilizar contraseñas individuales y seguras.
- Cambiar las credenciales iniciales antes de producción.

La política establece un mínimo de ocho caracteres
y recomienda doce o más.

La aplicación efectiva de estas condiciones deberá
verificarse mediante pruebas de los DTO y servicios.

## 8. Gestión de secretos

Los siguientes archivos son privados:

- .env
- .env.sonar
- Archivos de entorno de producción y cliente.
- Configuraciones Docker locales.
- Credenciales y archivos de firma.

Las plantillas compartidas no deben contener
contraseñas ni tokens reales.

DB_PASSWORD y JWT_SECRET se generan mediante
mecanismos criptográficamente seguros.

Cada ambiente deberá disponer de credenciales
independientes.

Los tokens de SonarQube se generan con alcance
de proyecto y vigencia limitada.

Si una credencial se expone accidentalmente,
deberá revocarse o rotarse.

No imprimir configuraciones Docker completas
cuando puedan contener información confidencial.

Las variables incorporadas en las compilaciones
React son públicas y no deben contener secretos.

## 9. Seguridad de la API

| Control | Estado |
|---|---|
| Autenticación JWT | Implementada y validada inicialmente |
| Guard global de autenticación | Implementado |
| Autorización por roles | Implementada; pruebas completas pendientes |
| Validación de DTO | Implementada |
| Helmet | Configurado |
| CORS | Configurado |
| Desactivación de x-powered-by | Implementada |
| Manejo global de excepciones | Implementado |
| Protección de contraseñas | Implementada |
| Persistencia mediante Prisma | Implementada |
| HTTPS | Pendiente de despliegue definitivo |
| Pruebas integrales de seguridad | Pendientes |

La API valida las solicitudes independientemente
de la plataforma cliente.

La utilización de Prisma y validadores no sustituye
las pruebas de seguridad de los endpoints.

## 10. Seguridad de clientes multiplataforma

### 10.1. Aplicación web

- No incorporar secretos al código React.
- Validar los datos enviados por formularios.
- Gestionar correctamente los errores de la API.
- Evitar la ejecución de contenido no confiable.
- Utilizar HTTPS en producción.

La implementación y verificación de los controles
propios de las interfaces comerciales continúa
durante el desarrollo funcional.

### 10.2. Aplicación Android

Android utiliza Capacitor y reutiliza la interfaz React.

En desarrollo se utiliza ADB Reverse para comunicar
el dispositivo con la API local.

Esta configuración corresponde exclusivamente
al entorno de desarrollo.

Antes de distribuir la aplicación se deberá:

- Configurar el backend definitivo.
- Utilizar HTTPS.
- Revisar los permisos nativos.
- Evaluar el almacenamiento de sesiones.
- Revisar la política de tráfico no cifrado.
- Proteger las credenciales de firma.
- Verificar el APK definitivo.

### 10.3. Aplicación Windows

Electron incorpora las siguientes configuraciones:

- nodeIntegration deshabilitado.
- contextIsolation habilitado.
- sandbox habilitado.
- webSecurity habilitado.
- Restricción de nuevas ventanas.
- Restricción de navegación externa.
- Rechazo de permisos no autorizados.
- Content Security Policy.
- Comunicación controlada con la API.

Los recursos React se incorporan a la aplicación
mediante un protocolo interno.

La configuración del backend de producción,
la firma del instalador y las pruebas integrales
de seguridad permanecen pendientes.

## 11. Seguridad de la infraestructura

Los ambientes Docker disponen de nombres
de contenedores y volúmenes independientes.

| Ambiente | Volumen PostgreSQL |
|---|---|
| Desarrollo | cuntienda_pgdata |
| Producción | cuntienda_prod_pgdata |
| Cliente | cuntienda_client_pgdata |
| Calidad | cuntienda_sonar_pgdata |

La separación reduce el riesgo de afectar datos
de producción mediante pruebas de desarrollo.

La infraestructura de SonarQube utiliza su propia
base de datos y configuración de credenciales.

El puerto de SonarQube se limita a la interfaz local.

Los puertos de desarrollo de la API y PostgreSQL
se encuentran publicados en el host.

No deben exponerse directamente a Internet.

Los ambientes de producción y cliente fueron
validados a nivel de configuración.

Su ejecución y endurecimiento definitivo requieren
verificaciones adicionales.

## 12. Registro y auditoría

El backend dispone de un servicio de auditoría.

El inicio de sesión satisfactorio genera un registro
de auditoría según la implementación del servicio.

La política establece registrar:

- Accesos satisfactorios.
- Intentos fallidos de autenticación.
- Cambios de usuarios.
- Operaciones comerciales relevantes.
- Errores de seguridad.
- Errores del servicio.

La cobertura efectiva de estos eventos deberá
comprobarse mediante pruebas específicas.

No se deben registrar contraseñas, tokens completos
ni datos personales innecesarios.

La retención de registros se definirá según
las necesidades del ambiente de despliegue.

## 13. Gestión de vulnerabilidades

Se utiliza npm audit para evaluar las dependencias
de las aplicaciones.

El workflow de GitHub Actions incorpora auditorías
para backend, web, Android y Windows.

Actualmente las auditorías son no bloqueantes.

Esta configuración no implica aceptar automáticamente
las vulnerabilidades identificadas.

Cada hallazgo debe evaluarse considerando:

- Severidad.
- Dependencia afectada.
- Uso en desarrollo o ejecución.
- Impacto en el producto.
- Disponibilidad de corrección compatible.
- Riesgo residual.
- Acción correctiva.

No aplicar actualizaciones forzadas sin evaluar
su impacto en la arquitectura.

### 13.1. SonarQube

SonarQube Community Build realiza análisis estático
del backend, código React y scripts propios de
Capacitor y Electron.

En los dos primeros análisis se registró una
reducción de tres incidencias abiertas a cero.

Las tres incidencias correspondían a problemas
de fiabilidad detectados por la herramienta.

Estos resultados son históricos y anteriores
a los últimos cambios de configuración JWT.

La edición Community Build tiene limitaciones
en el análisis de seguridad y dependencias.

Un Quality Gate aprobado no garantiza que el
software esté libre de vulnerabilidades.

## 14. Copias de seguridad y recuperación

Para el ambiente de producción se establece:

- Realizar respaldos diarios de PostgreSQL.
- Proteger el acceso a los respaldos.
- Almacenar copias fuera del servidor principal.
- Verificar periódicamente la restauración.
- Documentar los procedimientos de recuperación.

Estas actividades corresponden a controles
planificados, pendientes de implementación
y verificación integral.

La persistencia mediante volúmenes Docker
no sustituye una copia de seguridad.

## 15. Gestión de riesgos

| ID | Riesgo | Nivel preliminar | Tratamiento |
|---|---|---|---|
| R-01 | Exposición de credenciales | Alto | Exclusiones Git, rotación y gestión de secretos |
| R-02 | Acceso no autorizado | Alto | JWT, roles y pruebas de autorización |
| R-03 | Pérdida de información | Alto | Respaldos y pruebas de restauración |
| R-04 | Dependencias vulnerables | Alto | Auditorías y correcciones compatibles |
| R-05 | Exposición de servicios | Alto | Restricción de puertos, firewall y HTTPS |
| R-06 | Manipulación de instaladores | Medio | Firma y distribución controlada |
| R-07 | Fallos en operaciones comerciales | Alto | Validaciones, transacciones y pruebas |
| R-08 | Cambios de código no revisados | Medio | Ramas, Pull Requests y CI |
| R-09 | Robo de tokens de sesión | Alto | Almacenamiento seguro, expiración y HTTPS |

Los niveles indicados corresponden a una evaluación
preliminar cualitativa.

El equipo deberá evaluar la probabilidad,
impacto y riesgo residual de cada escenario.

## 16. Controles relacionados con ISO/IEC 27001:2022

| Control | Aplicación en CUNTienda | Estado |
|---|---|---|
| A.5.9 | Inventario de activos | Documentado inicialmente |
| A.5.15 | Control de acceso | Implementación parcial |
| A.8.2 | Accesos privilegiados | Implementación parcial |
| A.8.8 | Gestión de vulnerabilidades | Implementación parcial |
| A.8.9 | Configuración segura | Implementación parcial |
| A.8.13 | Copias de seguridad | Pendiente de verificación |
| A.8.15 | Registro de eventos | Implementación parcial |
| A.8.16 | Monitoreo | Healthcheck operativo |
| A.8.24 | Uso de criptografía | Argon2id en contraseñas y JWT HS256 |
| A.8.25 | Ciclo de vida seguro | Implementación parcial |
| A.8.28 | Codificación segura | Implementación parcial |
| A.8.32 | Gestión de cambios | Implementación parcial |

La evaluación corresponde exclusivamente a los
controles seleccionados para el alcance académico.

## 17. Respuesta a incidentes

1. Identificar y registrar el incidente.
2. Evaluar su alcance e impacto.
3. Contener los servicios afectados.
4. Revocar o rotar credenciales comprometidas.
5. Identificar y corregir la causa.
6. Recuperar los servicios.
7. Verificar el funcionamiento.
8. Documentar las acciones y lecciones aprendidas.

## 18. Gestión de cambios

Los cambios deberán realizarse mediante ramas
de trabajo y Pull Requests.

Antes de integrar modificaciones se deberá:

- Revisar el impacto en seguridad.
- Ejecutar las pruebas correspondientes.
- Verificar que no se incluyan secretos.
- Revisar los hallazgos de SonarQube.
- Evaluar los resultados de npm audit.
- Confirmar la compilación.
- Actualizar la documentación cuando corresponda.

## 19. Pendientes antes de producción

- Verificar la autorización de todos los roles.
- Ampliar las pruebas de autenticación.
- Implementar la gestión segura de sesiones.
- Evaluar los hallazgos de dependencias.
- Configurar HTTPS.
- Restringir la exposición de servicios.
- Verificar respaldos y restauración.
- Cambiar las credenciales iniciales.
- Evaluar la firma de instaladores.
- Realizar pruebas integrales de seguridad.
- Consolidar los riesgos y controles aplicados.

## 20. Revisión de la política

La política se revisará durante cada entrega
académica y cuando cambien la arquitectura,
los requisitos o las condiciones de seguridad.

## 21. Documentación relacionada

- [README principal](../../readme.md).
- [Plan de calidad](QUALITY-PLAN.md).
- [Plan de pruebas](TEST-PLAN.md).
- [Alineación ISO](ISO-COMPLIANCE.md).
- [Contratos API](API-ENDPOINTS.md).
- [Casos de uso](USE-CASES.md).
- [Arquitectura Docker](../docker-architecture.md).
- [Evidencias de integración](../E2E.md).
- [SonarQube](../sonarqube.md).

---

CUNTienda — Política de seguridad de la información.
