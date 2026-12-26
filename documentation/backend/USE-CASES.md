# Casos de uso — Backend Cuntienda

Alcance: API REST (`apps/api`). Actores: **Administrador** (`ADMIN`), **Cajero** (`CASHIER`) y
**Sistema** (actor secundario que calcula totales, descuenta stock y registra auditoría).

## 1. Actores

| Actor | Descripción |
|-------|-------------|
| Administrador | Gestiona usuarios y productos; consulta ventas e indicadores |
| Cajero | Consulta productos y registra ventas |
| Sistema | Ejecuta cálculos, controla stock y escribe la auditoría |

## 2. Diagrama de casos de uso

```mermaid
flowchart LR
    ADM((Administrador))
    CAJ((Cajero))

    subgraph AUT[Autenticación]
        UC1(Iniciar sesión)
        UC2(Consultar perfil)
        UC3(Cambiar contraseña)
    end

    subgraph USU[Usuarios]
        UC4(Gestionar usuarios)
        UC5(Restablecer contraseña)
    end

    subgraph PRO[Productos]
        UC6(Consultar productos)
        UC7(Registrar producto)
        UC8(Editar producto)
        UC9(Desactivar producto)
        UC10(Consultar stock bajo)
    end

    subgraph VEN[Ventas]
        UC11(Registrar venta)
        UC12(Consultar ventas)
        UC13(Consultar detalle)
        UC14(Consultar indicadores)
    end

    ADM --> UC1
    ADM --> UC2
    ADM --> UC3
    ADM --> UC4
    ADM --> UC5
    ADM --> UC6
    ADM --> UC7
    ADM --> UC8
    ADM --> UC9
    ADM --> UC10
    ADM --> UC12
    ADM --> UC13
    ADM --> UC14

    CAJ --> UC1
    CAJ --> UC2
    CAJ --> UC3
    CAJ --> UC6
    CAJ --> UC10
    CAJ --> UC11
```

## 3. Casos de uso

### UC-AUT-01 — Iniciar sesión

| Campo | Valor |
|-------|-------|
| Actor | Administrador, Cajero |
| Precondición | Usuario registrado y activo |
| Flujo principal | 1. Envía email y contraseña. 2. El sistema verifica el hash. 3. Devuelve JWT y datos del usuario. 4. Registra el acceso en auditoría. |
| Alternativos | Credenciales inválidas → 401. Usuario inactivo → 403. |
| Postcondición | Sesión iniciada con token válido |
| RF | RF-AUT-01 |
| Endpoint | `POST /auth/login` |

### UC-AUT-02 — Consultar perfil

| Campo | Valor |
|-------|-------|
| Actor | Administrador, Cajero |
| Precondición | Token válido |
| Flujo principal | 1. Solicita `/auth/me`. 2. El sistema devuelve los datos del token. |
| Alternativos | Token ausente o expirado → 401 |
| RF | RF-AUT-01 |
| Endpoint | `GET /auth/me` |

### UC-AUT-03 — Cambiar contraseña

| Campo | Valor |
|-------|-------|
| Actor | Administrador, Cajero |
| Precondición | Sesión activa |
| Flujo principal | 1. Envía contraseña actual y nueva. 2. El sistema valida la actual. 3. Guarda el nuevo hash. 4. Audita el cambio. |
| Alternativos | Contraseña actual incorrecta → 403. Nueva contraseña débil → 400. |
| RF | RF-AUT-02 |
| Endpoint | `PATCH /auth/password` |

### UC-USU-01 — Listar usuarios

| Campo | Valor |
|-------|-------|
| Actor | Administrador |
| Precondición | Rol ADMIN |
| Flujo principal | 1. Solicita la lista con filtros. 2. El sistema devuelve la página. |
| Alternativos | Sin permiso → 403 |
| RF | RF-USU-02 |
| Endpoint | `GET /users` |

### UC-USU-02 — Crear usuario

| Campo | Valor |
|-------|-------|
| Actor | Administrador |
| Precondición | Rol ADMIN; email no registrado |
| Flujo principal | 1. Envía email, contraseña, nombre y rol. 2. El sistema hashea la contraseña. 3. Crea el usuario con `created_by`. 4. Audita. |
| Alternativos | Email duplicado → 409. Datos inválidos → 400. |
| Postcondición | Usuario activo y capaz de iniciar sesión |
| RF | RF-USU-01 |
| Endpoint | `POST /users` |

### UC-USU-03 — Consultar usuario

| Campo | Valor |
|-------|-------|
| Actor | Administrador |
| Precondición | Rol ADMIN |
| Flujo principal | 1. Solicita el usuario por id. 2. El sistema devuelve sus datos sin hash. |
| Alternativos | No existe → 404 |
| RF | RF-USU-02 |
| Endpoint | `GET /users/:id` |

### UC-USU-04 — Editar usuario

| Campo | Valor |
|-------|-------|
| Actor | Administrador |
| Precondición | Rol ADMIN; usuario existente |
| Flujo principal | 1. Envía nombre, rol o estado. 2. El sistema actualiza `updated_by`. 3. Audita el cambio. |
| Alternativos | Dejar el sistema sin administradores → 409 |
| RF | RF-USU-02 |
| Endpoint | `PATCH /users/:id` |

### UC-USU-05 — Restablecer contraseña

| Campo | Valor |
|-------|-------|
| Actor | Administrador |
| Precondición | Rol ADMIN; usuario existente |
| Flujo principal | 1. Envía la nueva contraseña. 2. El sistema guarda el hash. 3. Audita. |
| Alternativos | Contraseña débil → 400 |
| RF | RF-USU-02 |
| Endpoint | `PATCH /users/:id/password` |

### UC-USU-06 — Desactivar usuario

| Campo | Valor |
|-------|-------|
| Actor | Administrador |
| Precondición | Rol ADMIN; no ser el propio usuario |
| Flujo principal | 1. Solicita desactivar. 2. El sistema marca `is_active = false`. 3. Audita. |
| Alternativos | Intento de autodesactivación → 409 |
| Postcondición | El usuario no puede iniciar sesión; sus ventas se conservan |
| RF | RF-USU-02 |
| Endpoint | `DELETE /users/:id` |

### UC-PRO-01 — Consultar productos

| Campo | Valor |
|-------|-------|
| Actor | Administrador, Cajero |
| Precondición | Sesión válida |
| Flujo principal | 1. Solicita lista o detalle. 2. El sistema aplica filtros y paginación. |
| Alternativos | Producto inexistente → 404 |
| RF | RF-PRO-01 |
| Endpoints | `GET /products`, `GET /products/:id` |

### UC-PRO-02 — Registrar producto

| Campo | Valor |
|-------|-------|
| Actor | Administrador |
| Precondición | Rol ADMIN; SKU único |
| Flujo principal | 1. Envía SKU, nombre, costo, precio, stock y stock mínimo. 2. El sistema valida. 3. Guarda con `created_by`. 4. Audita. |
| Alternativos | SKU duplicado → 409. Valores negativos → 400. |
| RF | RF-PRO-01, RF-PRO-02 |
| Endpoint | `POST /products` |

### UC-PRO-03 — Editar producto

| Campo | Valor |
|-------|-------|
| Actor | Administrador |
| Precondición | Rol ADMIN; producto existente |
| Flujo principal | 1. Envía los campos a cambiar. 2. El sistema actualiza `updated_by`. 3. Audita. |
| Alternativos | Producto inexistente → 404 |
| RF | RF-PRO-01 |
| Endpoint | `PATCH /products/:id` |

### UC-PRO-04 — Desactivar producto

| Campo | Valor |
|-------|-------|
| Actor | Administrador |
| Precondición | Rol ADMIN |
| Flujo principal | 1. Solicita desactivar. 2. El sistema marca `is_active = false`. 3. Audita. |
| Alternativos | Producto con ventas: se conserva el histórico → 204 |
| Postcondición | El producto no se puede vender |
| RF | RF-PRO-01 |
| Endpoint | `DELETE /products/:id` |

### UC-PRO-05 — Consultar stock bajo

| Campo | Valor |
|-------|-------|
| Actor | Administrador, Cajero |
| Precondición | Sesión válida |
| Flujo principal | 1. Solicita el listado de stock bajo. 2. El sistema devuelve productos con `stock <= min_stock`. |
| RF | RF-PRO-03 |
| Endpoint | `GET /products/low-stock` |

### UC-VEN-01 — Registrar venta

| Campo | Valor |
|-------|-------|
| Actor | Cajero, Administrador |
| Precondición | Sesión válida; productos activos con stock |
| Disparador | El cajero confirma la venta |
| Flujo principal | 1. Envía los ítems (producto y cantidad). 2. El sistema abre transacción. 3. Verifica y descuenta stock. 4. Copia precio y costo del momento. 5. Calcula subtotales y total. 6. Guarda cabecera y detalle. 7. Audita. |
| Alternativos | Stock insuficiente → 409 y rollback. Producto inactivo o inexistente → 404. Ítems vacíos → 400. Producto repetido → 400. |
| Postcondición | Venta registrada y stock actualizado |
| RF | RF-VEN-01 |
| Endpoint | `POST /sales` |

### UC-VEN-02 — Consultar ventas

| Campo | Valor |
|-------|-------|
| Actor | Administrador |
| Precondición | Rol ADMIN |
| Flujo principal | 1. Solicita ventas con rango de fechas y usuario. 2. El sistema devuelve la página y los totales. |
| Alternativos | Rango inválido → 400 |
| RF | RF-VEN-02 |
| Endpoint | `GET /sales` |

### UC-VEN-03 — Consultar detalle de venta

| Campo | Valor |
|-------|-------|
| Actor | Administrador |
| Precondición | Rol ADMIN |
| Flujo principal | 1. Solicita la venta por id. 2. El sistema devuelve cabecera e ítems con los datos del momento. |
| Alternativos | No existe → 404 |
| RF | RF-VEN-01 |
| Endpoint | `GET /sales/:id` |

### UC-VEN-04 — Consultar indicadores

| Campo | Valor |
|-------|-------|
| Actor | Administrador |
| Precondición | Rol ADMIN |
| Flujo principal | 1. Solicita indicadores por período. 2. El sistema calcula ventas, monto, ticket promedio, top de productos y serie por día. |
| Alternativos | Rango inválido → 400 |
| RF | RF-VEN-02 |
| Endpoint | `GET /sales/indicators` |

### UC-VEN-05 - Anular venta

| Campo | Valor |
|-------|-------|
| Actor | Administrador |
| Precondicion | Rol ADMIN; venta existente y no anulada |
| Flujo principal | 1. Envia `POST /sales/:id/void` con motivo opcional. 2. El sistema repone stock, copia la venta en `refunds` con consecutivo y registra auditoria `VOID`. |
| Alternativos | Venta inexistente 404; ya anulada 409; motivo > 200 400 |
| RF | Devoluciones |
| Endpoint | `POST /sales/:id/void` |

### UC-VEN-06 - Consultar devoluciones e indicadores

| Campo | Valor |
|-------|-------|
| Actor | Administrador |
| Precondicion | Rol ADMIN |
| Flujo principal | 1. Consulta listado (`GET /refunds`), detalle (`GET /refunds/:id`) o indicadores (`GET /refunds/indicators`). 2. El sistema devuelve cantidad, montos, promedio, desglose por metodo de pago y serie. |
| Alternativos | Devolucion inexistente 404 |
| RF | Devoluciones |
| Endpoint | `GET /refunds`, `GET /refunds/:id`, `GET /refunds/indicators` |

## 4. Trazabilidad

| Caso de uso | RF | Endpoint | Caso de prueba |
|-------------|----|----------|----------------|
| UC-AUT-01 | RF-AUT-01 | `POST /auth/login` | TC-AUT-01, TC-AUT-02, TC-AUT-03 |
| UC-AUT-02 | RF-AUT-01 | `GET /auth/me` | — |
| UC-AUT-03 | RF-AUT-02 | `PATCH /auth/password` | TC-AUT-04 |
| UC-USU-01 | RF-USU-02 | `GET /users` | — |
| UC-USU-02 | RF-USU-01 | `POST /users` | TC-USU-01, TC-USU-02 |
| UC-USU-03 | RF-USU-02 | `GET /users/:id` | — |
| UC-USU-04 | RF-USU-02 | `PATCH /users/:id` | — |
| UC-USU-05 | RF-USU-02 | `PATCH /users/:id/password` | — |
| UC-USU-06 | RF-USU-02 | `DELETE /users/:id` | TC-USU-03 |
| UC-PRO-01 | RF-PRO-01 | `GET /products` | TC-PRO-01 |
| UC-PRO-02 | RF-PRO-01 | `POST /products` | TC-PRO-01, TC-PRO-03 |
| UC-PRO-03 | RF-PRO-01 | `PATCH /products/:id` | — |
| UC-PRO-04 | RF-PRO-01 | `DELETE /products/:id` | — |
| UC-PRO-05 | RF-PRO-03 | `GET /products/low-stock` | TC-PRO-04 |
| UC-VEN-01 | RF-VEN-01 | `POST /sales` | TC-VEN-01 a TC-VEN-04 |
| UC-VEN-02 | RF-VEN-02 | `GET /sales` | — |
| UC-VEN-03 | RF-VEN-01 | `GET /sales/:id` | TC-VEN-03 |
| UC-VEN-04 | RF-VEN-02 | `GET /sales/indicators` | TC-VEN-05 |
| UC-VEN-05 | Devoluciones | `POST /sales/:id/void` | TC-VEN-06, TC-VEN-07 |
| UC-VEN-06 | Devoluciones | `GET /refunds`, `GET /refunds/:id`, `GET /refunds/indicators` | TC-VEN-08, TC-VEN-09 |

## 5. Reglas transversales

1. Toda operación exige token válido, salvo `POST /auth/login` y `GET /health`.
2. Solo `ADMIN` gestiona usuarios y productos.
3. `CASHIER` solo consulta productos y registra ventas.
4. Toda acción de escritura deja registro en `audit_logs`.
5. Los errores usan el formato uniforme definido en `API-ENDPOINTS.md`.
