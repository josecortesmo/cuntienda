
# Requerimientos Funcionales — CUNTienda

> **Estado del documento:** borrador (v0.4).
>
> **Alcance del documento:** define qué debe hacer el sistema.
> El diseño técnico, los contratos de API y el modelo de datos
> se documentan en artefactos separados.
>
> **Regla de contenido:** las decisiones funcionales pendientes
> se identifican como Por definir y se trasladan a la sección
> de preguntas abiertas.

---

## Índice

1. [Visión general](#1-visión-general)
2. [Alcance](#2-alcance)
3. [Actores y roles](#3-actores-y-roles)
4. [Módulos funcionales](#4-módulos-funcionales)
5. [Requerimientos funcionales](#5-requerimientos-funcionales)
6. [Arquitectura de la solución](#6-arquitectura-de-la-solución)
7. [Requerimientos no funcionales](#7-requerimientos-no-funcionales)
8. [Supuestos y restricciones](#8-supuestos-y-restricciones)
9. [Glosario](#9-glosario)
10. [Preguntas abiertas](#10-preguntas-abiertas)
11. [Control de cambios](#11-control-de-cambios)
12. [Anexo A — Texto original del borrador](#anexo-a--texto-original-del-borrador)

---

## 1. Visión general

CUNTienda es una aplicación multiplataforma (web, móvil y
escritorio) orientada a la operación de una tienda rápida:
punto de venta de mostrador, control de productos con sus
costos, precios y stock mínimo, y administración de usuarios
del sistema.

El caso de aplicación del proyecto corresponde a la
salsamentaria La Granja, ubicada en el sector de Santa Cecilia,
Modelia, Bogotá, Colombia.

El backend es una API REST desarrollada con NestJS,
utilizando Prisma y una base de datos PostgreSQL.

| Aspecto | Definición |
|---|---|
| Tipo de producto | Aplicación multiplataforma de gestión comercial |
| Caso de aplicación | Salsamentaria La Granja |
| Plataformas cliente | Web, Android y Windows |
| Backend | NestJS — API REST |
| ORM | Prisma |
| Base de datos | PostgreSQL |
| Modelo de venta | Venta de mostrador, sin gestión de clientes |
| Arquitectura | Monorepo multiaplicación |

---

## 2. Alcance

### 2.1 Incluido

- Autenticación de usuarios con contraseña almacenada mediante hash.
- Módulo de productos: costos, precios y stock mínimo.
- Módulo de ventas: venta de mostrador sin clientes e indicadores.
- Módulo de administración de usuarios del sistema.
- Clientes web, móvil y escritorio.

### 2.2 Excluido explícitamente

- Gestión de clientes y cuentas por cobrar.
- Cualquier módulo no listado en la sección 2.1, hasta que
  sea aprobado e incorporado formalmente al alcance.

### 2.3 Fuera de alcance pendiente de confirmación

Los siguientes temas no están definidos y no deben incorporarse
sin una decisión del equipo:

- Facturación electrónica.
- Impuestos.
- Medios de pago.
- Multi-sucursal.
- Compras y proveedores.
- Devoluciones.
- Reportes avanzados.

Consultar la sección 10, Preguntas abiertas.

---

## 3. Actores y roles

| Actor | Descripción | Permisos |
|---|---|---|
| Usuario del sistema | Persona que opera la aplicación y se autentica con credenciales propias. | Por definir funcionalmente |
| Administrador | Usuario habilitado para gestionar usuarios del sistema. | Por definir funcionalmente |

La separación definitiva de roles y permisos debe verificarse
con los contratos y las restricciones implementadas en el
backend, y validarse con el equipo.

Consultar la pregunta P4.

---

## 4. Módulos funcionales

### 4.1 Autenticación

- Inicio de sesión mediante credenciales de usuario.
- Almacenamiento de contraseñas mediante hash.
- Denegación de acceso con credenciales inválidas.
- Algoritmo de hash y política de contraseñas: sujetos a
  verificación de la implementación y aprobación funcional.

### 4.2 Productos

- Registro y mantenimiento de productos.
- Cada producto maneja costo y precio.
- Cada producto maneja stock mínimo.
- Campos obligatorios del producto y comportamiento ante
  datos incompletos: por definir funcionalmente.

Consultar la pregunta P1.

### 4.3 Ventas

- Venta de mostrador, sin asociar clientes a la operación.
- Registro de la operación de venta y su detalle.
- Indicadores de ventas.
- Alcance, métricas y períodos de los indicadores:
  por definir funcionalmente.

Consultar la pregunta P3.

### 4.4 Usuarios del sistema

- Creación de usuarios que operan el sistema.
- Administración de los usuarios existentes.
- Alta, edición, estado de usuarios y permisos asociados:
  por definir funcionalmente.

Consultar la pregunta P4.

---

## 5. Requerimientos funcionales

Convención de identificadores:

RF-MÓDULO-NN

La columna Detalle indica el estado de definición funcional
del requerimiento.

La existencia de una implementación técnica no implica
automáticamente la aprobación de un requerimiento pendiente.

### 5.1 Autenticación (RF-AUT)

| ID | Requerimiento | Detalle |
|---|---|---|
| RF-AUT-01 | El sistema debe permitir iniciar sesión con credenciales de usuario del sistema. | Confirmado |
| RF-AUT-02 | El sistema debe almacenar las contraseñas mediante hash. | Confirmado; algoritmo por definir funcionalmente |
| RF-AUT-03 | El sistema debe denegar el acceso con credenciales inválidas. | Por definir: mensajes, bloqueos y sesión |

### 5.2 Productos (RF-PRO)

| ID | Requerimiento | Detalle |
|---|---|---|
| RF-PRO-01 | El sistema debe permitir registrar y mantener productos. | Confirmado |
| RF-PRO-02 | Cada producto debe tener costo y precio. | Confirmado; moneda e impuestos por definir |
| RF-PRO-03 | Cada producto debe tener stock mínimo. | Confirmado; uso del umbral por definir |

### 5.3 Ventas (RF-VEN)

| ID | Requerimiento | Detalle |
|---|---|---|
| RF-VEN-01 | El sistema debe permitir registrar ventas de mostrador sin asociar clientes. | Confirmado |
| RF-VEN-02 | El sistema debe mostrar indicadores de ventas. | Por definir: métricas, período y agrupación |

### 5.4 Usuarios (RF-USU)

| ID | Requerimiento | Detalle |
|---|---|---|
| RF-USU-01 | El sistema debe permitir crear usuarios del sistema. | Confirmado |
| RF-USU-02 | El sistema debe permitir administrar los usuarios existentes. | Por definir: alcance exacto |

---

## 6. Arquitectura de la solución

Esta sección presenta la arquitectura de alto nivel.

El diseño técnico detallado se mantiene en la documentación
de arquitectura y en los contratos del backend.

### 6.1 Backend

| Componente | Definición |
|---|---|
| Framework | NestJS |
| Lenguaje | TypeScript |
| Estilo de API | REST |
| ORM | Prisma |
| Base de datos | PostgreSQL |
| Documentación de API | Swagger |
| Orquestación | Docker Compose |

### 6.2 Cliente web

| Componente | Definición |
|---|---|
| Stack | React + Vite + TypeScript |
| Código fuente | apps/web/src |
| Entrega | Compilación estática servida por nginx en producción |
| Proxy de API | Rutas /api dirigidas al servicio api |
| Desarrollo | Host o Docker Compose |

### 6.3 Cliente móvil

| Componente | Definición |
|---|---|
| Stack | React + Vite + TypeScript + Capacitor |
| Plataforma inicial | Android |
| Código fuente de interfaz | Compartido desde apps/web/src |
| Proyecto nativo | apps/mobile/android |
| Compilación | Android Studio, Android SDK y Gradle |
| Artefacto | APK |
| Comunicación | API REST compartida |

### 6.4 Cliente de escritorio

| Componente | Definición |
|---|---|
| Stack | React + Vite + TypeScript + Electron |
| Plataforma inicial | Windows x64 |
| Código fuente de interfaz | Compartido desde apps/web/src |
| Proyecto | apps/desktop |
| Empaquetado | Electron Builder + NSIS |
| Artefacto | Instalador EXE |
| Comunicación | API REST compartida mediante el proceso principal |

### 6.5 Diagrama de contexto

```text
              INTERFAZ COMPARTIDA
          React + Vite + TypeScript
                       |
        +--------------+--------------+
        |              |              |
       WEB          ANDROID         WINDOWS
      Vite         Capacitor        Electron
        |              |              |
        +--------------+--------------+
                       |
                   API REST
                       |
                   NestJS
                       |
                    Prisma
                       |
                  PostgreSQL
```

La comunicación de producción deberá realizarse mediante HTTPS.

Las pruebas iniciales de integración se realizaron utilizando
el backend local.

### 6.6 Monorepo multiaplicación

El proyecto se organiza en un único repositorio con
aplicaciones diferenciadas:

| Aplicación | Responsabilidad |
|---|---|
| apps/api | Backend, reglas de negocio y persistencia |
| apps/web | Interfaz web y código fuente compartido |
| apps/mobile | Configuración, compilación y ejecución Android |
| apps/desktop | Configuración, compilación y ejecución Windows |

Cada aplicación mantiene su propio package.json,
dependencias y proceso de compilación.

Las interfaces de Android y Windows reutilizan el código
fuente de React, evitando duplicar funcionalidades.

El backend y la base de datos son compartidos por los
tres clientes.

### 6.7 Estado de integración tecnológica

| Verificación | Estado |
|---|---|
| Compilación web | Validada |
| Compilación Android | Validada |
| Generación APK debug | Validada |
| Ejecución en emulador Android | Validada |
| Compilación Electron | Validada |
| Generación EXE Windows | Validada |
| Instalación Windows | Validada |
| Comunicación con NestJS | Validada en las tres plataformas |
| Conexión con PostgreSQL mediante el backend | Validada |
| Operaciones comerciales multiplataforma | Pendientes de validación |
| Instaladores de producción | Pendientes |

Estas verificaciones corresponden a la integración tecnológica
inicial y no representan la aceptación funcional del
producto terminado.

---

## 7. Requerimientos no funcionales

Los requerimientos no funcionales y sus criterios medibles
de aceptación permanecen pendientes de definición.

Como mínimo deben considerarse los siguientes aspectos:

| Aspecto | Estado |
|---|---|
| Rendimiento | Por definir |
| Disponibilidad | Por definir |
| Seguridad | Por definir criterios de aceptación |
| Respaldo y recuperación | Por definir |
| Auditoría | Por definir |
| Observabilidad | Por definir |
| Compatibilidad de plataformas | Por definir versiones soportadas |
| Accesibilidad | Por definir |
| Operación offline | Por definir |

El proyecto académico contempla la utilización de SonarQube
como herramienta de análisis estático, junto con pruebas
automatizadas y evidencias de calidad de software.

La definición de métricas, umbrales y criterios de aceptación
se complementará mediante el plan de calidad y el plan
de pruebas del proyecto.

Consultar:

- [Plan de calidad](backend/QUALITY-PLAN.md).
- [Plan de pruebas](backend/TEST-PLAN.md).
- [Alineación ISO](backend/ISO-COMPLIANCE.md).

---

## 8. Supuestos y restricciones

### Supuestos

- La operación corresponde a una sola tienda.
- No se contempla inicialmente una operación multi-sucursal.
- La venta se cierra en el momento, sin cuentas por cobrar
  ni clientes asociados.

Estos supuestos deben validarse con el equipo.

### Restricciones

- El backend se implementa con NestJS.
- La comunicación se realiza mediante una API REST.
- La persistencia utiliza PostgreSQL.
- Las contraseñas nunca se almacenan ni se registran en
  texto plano.
- La interfaz de los clientes reutiliza React + Vite.
- Los clientes no acceden directamente a PostgreSQL.
- Los secretos y credenciales privadas no deben incorporarse
  al código fuente ni a los instaladores.

---

## 9. Glosario

| Término | Definición |
|---|---|
| Tienda rápida | Comercio con operación de venta inmediata en mostrador. |
| Venta de mostrador | Venta presencial no asociada a un cliente identificado. |
| Stock mínimo | Umbral de existencias definido por producto. |
| Hash | Transformación irreversible de la contraseña utilizada para verificarla sin almacenarla en texto plano. |
| RF | Requerimiento funcional. |
| API REST | Interfaz de comunicación entre los clientes y el backend. |
| Monorepo | Repositorio que contiene varias aplicaciones relacionadas. |
| Multiaplicación | Organización de aplicaciones con configuraciones y procesos de compilación propios. |
| Capacitor | Tecnología que permite incorporar aplicaciones web en aplicaciones móviles nativas. |
| Electron | Framework para desarrollar aplicaciones de escritorio mediante tecnologías web. |
| APK | Paquete instalable de una aplicación Android. |
| EXE | Formato ejecutable utilizado en Windows. |
| SonarQube | Plataforma de análisis estático de calidad del código. |

---

## 10. Preguntas abiertas

| ID | Pregunta | Impacto |
|---|---|---|
| P1 | El borrador dice «datos vacions estok minimo». ¿Se refiere a datos varios o a campos opcionales? ¿Qué campos del producto son obligatorios? | Modelo de datos de productos |
| P2 | ¿Qué alcance tiene tienda rápida: rubro, unidades de medida, variantes, múltiples precios? | Catálogo y venta |
| P3 | ¿Qué indicadores de ventas se requieren y con qué período y agrupación? | Módulo de ventas |
| P4 | ¿Qué roles y permisos existen y quién puede administrar usuarios? | Seguridad y módulo de usuarios |
| P5 | ¿Se manejan impuestos, moneda y medios de pago en la venta? | Módulo de ventas |
| P6 | ¿La venta descuenta stock automáticamente? ¿Se permite stock negativo? ¿Qué ocurre al llegar al stock mínimo? | Productos y ventas |
| P7 | ¿Qué alcance funcional tiene cada cliente y se requiere operación offline? | Arquitectura y experiencia de usuario |
| P8 | ¿Es una sola tienda o se prevén varias? ¿Se requiere auditoría de operaciones? | Alcance general |
| P9 | ¿Qué algoritmo de hash y política de contraseñas se exige? | Autenticación |
| P10 | ¿Se requiere facturación electrónica o integración con otro sistema? | Alcance legal y fiscal |

### Estado de la pregunta P7

La selección tecnológica se encuentra definida e implementada
en la integración inicial:

- Web: React + Vite + TypeScript.
- Móvil: Capacitor para Android.
- Escritorio: Electron para Windows.

La definición del alcance funcional por plataforma y la
necesidad de funcionamiento offline permanecen pendientes.

### Validación de las preguntas abiertas

Las preguntas deben revisarse con el equipo y contrastarse
con los contratos y las reglas de negocio ya implementados
en el backend.

Las decisiones definitivas deberán documentarse antes de
modificar o ampliar el alcance comercial.

---

## 11. Control de cambios

| Versión | Fecha | Cambio |
|---|---|---|
| v0.1 | — | Borrador inicial (texto libre). |
| v0.2 | 2026-12-01 | Reestructuración del documento: visión, alcance, actores, módulos, requerimientos identificados, arquitectura, pendientes y anexo con el texto original. Sin cambios de alcance funcional. |
| v0.3 | 2026-12-01 | Cerrado el stack de clientes por decisión del owner: web React + Vite, móvil Expo, escritorio Electron + React + Vite. |
| v0.4 | 2026-12-08 | Actualización de la arquitectura tecnológica: sustitución de Expo por Capacitor, reutilización del código React, consolidación del monorepo multiaplicación, incorporación de Prisma y registro de las pruebas iniciales de integración web, Android y Windows. Se conserva el alcance funcional y las preguntas comerciales pendientes. |

---

## Anexo A — Texto original del borrador

Se conserva textualmente para trazabilidad:

```text
Aqui van a ir los requerimientos.

instroduccion:
sera aplicacion multiplataforma para una tienda rapida con login shash, modulo de productos con costos y precions y datos vacions estok minimo ,
uno modulo de ventas s in clientes si no venta mostrador, con indicadores,

y un modulo para crear unsiarios del sistema ..

va ha ser una aplciacion multiplataforma con backend en nestjs api restfull base de datos postgres..


aqui va architectura- web

aqui va arcquitectura mobile

aqui va arqutectura escritorio.
```
