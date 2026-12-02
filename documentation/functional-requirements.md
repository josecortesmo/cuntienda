# Requerimientos Funcionales — Cuntienda

> **Estado del documento:** borrador (v0.2)
> **Alcance del documento:** define *qué* debe hacer el sistema. El *cómo* (diseño técnico,
> contratos de API, modelo de datos) se documenta en artefactos separados.
> **Regla de contenido:** aquí solo se registra información confirmada. Toda decisión pendiente
> se marca como `Por definir` y se traslada a la sección [10. Preguntas abiertas](#10-preguntas-abiertas).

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

Cuntienda es una aplicación **multiplataforma** (web, móvil y escritorio) orientada a la
operación de una **tienda rápida**: punto de venta de mostrador, control de productos con sus
costos, precios y stock mínimo, y administración de usuarios del sistema.

El backend es una **API REST** desarrollada con **NestJS** sobre una base de datos
**PostgreSQL**.

| Aspecto | Definición |
|---|---|
| Tipo de producto | Aplicación multiplataforma de gestión comercial (tienda rápida) |
| Plataformas cliente | Web · Móvil · Escritorio |
| Backend | NestJS — API REST |
| Base de datos | PostgreSQL |
| Modelo de venta | Venta de mostrador, sin gestión de clientes |

---

## 2. Alcance

### 2.1 Incluido

- Autenticación de usuarios con contraseña almacenada mediante *hash*.
- Módulo de productos: costos, precios y stock mínimo.
- Módulo de ventas: venta de mostrador (sin clientes) e indicadores.
- Módulo de administración de usuarios del sistema.
- Clientes web, móvil y escritorio.

### 2.2 Excluido (explícito)

- Gestión de clientes y cuentas por cobrar: **fuera de alcance** (la venta es de mostrador).
- Cualquier otro módulo no listado en 2.1 se considera fuera de alcance hasta que se agregue aquí.

### 2.3 Fuera de alcance pendiente de confirmación

Los siguientes temas no están definidos y **no** deben implementarse hasta aclararse:
facturación electrónica, impuestos, medios de pago, multi-sucursal, compras/proveedores,
devoluciones y reportes avanzados. Ver [10. Preguntas abiertas](#10-preguntas-abiertas).

---

## 3. Actores y roles

| Actor | Descripción | Permisos |
|---|---|---|
| Usuario del sistema | Persona que opera la aplicación; se autentica con credenciales propias. | Por definir |
| Administrador | Usuario habilitado para gestionar usuarios del sistema. | Por definir |

> La separación de roles y permisos (administrador, cajero, vendedor, etc.) **no** está definida
> en el borrador original. Ver [P4](#10-preguntas-abiertas).

---

## 4. Módulos funcionales

### 4.1 Autenticación

- Inicio de sesión de usuarios del sistema mediante credenciales.
- Almacenamiento de contraseñas mediante *hash* (nunca en texto plano).
- Algoritmo de *hash* y política de contraseñas: **por definir**.

### 4.2 Productos

- Registro y mantenimiento de productos.
- Cada producto maneja **costo** y **precio**.
- Cada producto maneja **stock mínimo**.
- Campos obligatorios del producto y comportamiento ante datos incompletos: **por definir**
  (ver [P1](#10-preguntas-abiertas)).

### 4.3 Ventas

- Venta de **mostrador**, sin asociar clientes a la operación.
- Registro de la operación de venta y su detalle.
- Indicadores de ventas: **por definir** alcance, métricas y período
  (ver [P3](#10-preguntas-abiertas)).

### 4.4 Usuarios del sistema

- Creación de usuarios que operan el sistema.
- Alta, edición y estado de usuarios, y quién puede ejecutar cada acción: **por definir**
  (ver [P4](#10-preguntas-abiertas)).

---

## 5. Requerimientos funcionales

Convención de identificadores: `RF-<MÓDULO>-<NN>`. La columna **Detalle** indica si el
requerimiento está cerrado o pendiente de definición.

### 5.1 Autenticación (`RF-AUT`)

| ID | Requerimiento | Detalle |
|---|---|---|
| RF-AUT-01 | El sistema debe permitir iniciar sesión con credenciales de usuario del sistema. | Confirmado |
| RF-AUT-02 | El sistema debe almacenar las contraseñas mediante *hash*. | Confirmado — algoritmo por definir |
| RF-AUT-03 | El sistema debe denegar el acceso con credenciales inválidas. | Por definir (mensajes, bloqueos, sesión) |

### 5.2 Productos (`RF-PRO`)

| ID | Requerimiento | Detalle |
|---|---|---|
| RF-PRO-01 | El sistema debe permitir registrar y mantener productos. | Confirmado |
| RF-PRO-02 | Cada producto debe tener costo y precio. | Confirmado — moneda e impuestos por definir |
| RF-PRO-03 | Cada producto debe tener stock mínimo. | Confirmado — uso del umbral por definir |

### 5.3 Ventas (`RF-VEN`)

| ID | Requerimiento | Detalle |
|---|---|---|
| RF-VEN-01 | El sistema debe permitir registrar ventas de mostrador sin asociar clientes. | Confirmado |
| RF-VEN-02 | El sistema debe mostrar indicadores de ventas. | Por definir (métricas, período, agrupación) |

### 5.4 Usuarios (`RF-USU`)

| ID | Requerimiento | Detalle |
|---|---|---|
| RF-USU-01 | El sistema debe permitir crear usuarios del sistema. | Confirmado |
| RF-USU-02 | El sistema debe permitir administrar los usuarios existentes. | Por definir (alcance exacto) |

---

## 6. Arquitectura de la solución

> Sección de estructura. El diseño técnico detallado no forma parte de este documento.

### 6.1 Backend

| Componente | Definición |
|---|---|
| Framework | NestJS |
| Estilo de API | REST |
| Base de datos | PostgreSQL |

### 6.2 Cliente web

| Componente | Definición |
|---|---|
| Stack | React + Vite (TypeScript) |
| Entrega | Build estático servido por nginx |
| Proxy de API | `/api` → servicio `api` (evita CORS) |

### 6.3 Cliente móvil

| Componente | Definición |
|---|---|
| Stack | Expo (React Native) |
| Desarrollo | Metro; los binarios se generan en host/EAS, no en contenedor |

### 6.4 Cliente escritorio

| Componente | Definición |
|---|---|
| Stack | Electron + React + Vite |
| Empaquetado | `electron-builder` en el sistema operativo destino |

### 6.5 Diagrama de contexto (alto nivel)

```
┌──────────┐   ┌────────────┐   ┌─────────────┐
│   Web    │   │   Móvil    │   │  Escritorio │
└────┬─────┘   └─────┬──────┘   └──────┬──────┘
     │               │                 │
     └───────────────┼─────────────────┘
                     │  HTTPS / REST
              ┌──────┴───────┐
              │  API NestJS  │
              └──────┬───────┘
                     │
              ┌──────┴───────┐
              │  PostgreSQL  │
              └──────────────┘
```

---

## 7. Requerimientos no funcionales

`Por definir` en su totalidad. Como mínimo deben cubrirse: rendimiento, disponibilidad,
seguridad, respaldo/recuperación, auditoría, observabilidad, compatibilidad de plataformas,
accesibilidad y soporte *offline* (ver [P7](#10-preguntas-abiertas)).

---

## 8. Supuestos y restricciones

**Supuestos**
- La operación es de una sola tienda (multi-sucursal no está contemplado).
- La venta se cierra en el momento, sin cuentas por cobrar ni clientes.

**Restricciones**
- El backend se implementa con NestJS, expuesto como API REST, y persiste en PostgreSQL.
- Las contraseñas nunca se almacenan ni se registran en texto plano.

> Los supuestos son interpretaciones del borrador y deben validarse (ver P4 y P8).

---

## 9. Glosario

| Término | Definición |
|---|---|
| Tienda rápida | Comercio con operación de venta inmediata en mostrador. |
| Venta de mostrador | Venta presencial no asociada a un cliente identificado. |
| Stock mínimo | Umbral de existencias definido por producto. |
| Hash | Transformación irreversible de la contraseña usada para verificarla sin almacenarla. |
| RF | Requerimiento funcional. |

---

## 10. Preguntas abiertas

| ID | Pregunta | Impacto |
|---|---|---|
| P1 | El borrador dice «datos vacions estok minimo». ¿Se refiere a *datos varios* o a *campos opcionales*? ¿Qué campos del producto son obligatorios? | Modelo de datos de productos |
| P2 | ¿Qué alcance tiene «tienda rápida»: rubro, unidades de medida, variantes, múltiples precios? | Catálogo y venta |
| P3 | ¿Qué indicadores de ventas se requieren (totales, por día, por producto) y con qué período y agrupación? | Módulo de ventas |
| P4 | ¿Qué roles y permisos existen y quién puede administrar usuarios? | Seguridad y módulo de usuarios |
| P5 | ¿Se manejan impuestos, moneda y medios de pago en la venta? | Módulo de ventas |
| P6 | ¿La venta descuenta stock automáticamente? ¿Se permite stock negativo? ¿Qué ocurre al llegar al stock mínimo? | Productos y ventas |
| P7 | ¿Qué stack y alcance tiene cada cliente (web, móvil, escritorio)? ¿Se requiere operación *offline*? | Arquitectura |
| P8 | ¿Es una sola tienda o se prevén varias? ¿Se requiere auditoría de operaciones? | Alcance general |
| P9 | ¿Qué algoritmo de *hash* y política de contraseñas se exige? | Autenticación |
| P10 | ¿Se requiere facturación electrónica o integración con otro sistema? | Alcance legal/fiscal |

---

## 11. Control de cambios

| Versión | Fecha | Cambio |
|---|---|---|
| v0.1 | — | Borrador inicial (texto libre). |
| v0.2 | 2026-12-01 | Reestructuración del documento: visión, alcance, actores, módulos, requerimientos identificados, arquitectura, pendientes y anexo con el texto original. Sin cambios de alcance funcional. |
| v0.3 | 2026-12-01 | Cerrado el stack de clientes por decisión del owner: web React + Vite, móvil Expo, escritorio Electron + React + Vite. |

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
