# Inventario de endpoints — API Cuntienda

Base: `/api` · Auth: `Authorization: Bearer <jwt>`
Montos: `Decimal(12,2)` serializado como **string** (`"12.50"`). Fechas: ISO 8601.

## Convenciones

**Paginación** (query): `page` (≥1, default 1), `limit` (1–100, default 20).

**Booleanos en query:** `true` y `false` se interpretan como booleanos (no como texto).

**Respuesta paginada:**

```json
{ "data": [], "meta": { "page": 1, "limit": 20, "total": 0, "totalPages": 0 } }
```

**Error uniforme:**

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": ["price must not be less than 0"],
  "path": "/api/products",
  "timestamp": "2026-12-05T23:00:00.000Z"
}
```

**Roles:** `ADMIN`, `CASHIER`.

**Orden de rutas:** `/products/low-stock` y `/sales/indicators` deben declararse **antes** de
`/:id` para que Nest no los interprete como identificadores.

## Resumen

| #  | Método | Ruta                    | Rol         | Éxito |
| -- | ------- | ----------------------- | ----------- | ------ |
| 1  | POST    | `/auth/login`         | público    | 200    |
| 2  | GET     | `/auth/me`            | autenticado | 200    |
| 3  | PATCH   | `/auth/password`      | autenticado | 204    |
| 4  | GET     | `/users`              | ADMIN       | 200    |
| 5  | POST    | `/users`              | ADMIN       | 201    |
| 6  | GET     | `/users/:id`          | ADMIN       | 200    |
| 7  | PATCH   | `/users/:id`          | ADMIN       | 200    |
| 8  | PATCH   | `/users/:id/password` | ADMIN       | 204    |
| 9  | DELETE  | `/users/:id`          | ADMIN       | 204    |
| 10 | GET     | `/products`           | autenticado | 200    |
| 11 | POST    | `/products`           | ADMIN       | 201    |
| 12 | GET     | `/products/:id`       | autenticado | 200    |
| 13 | PATCH   | `/products/:id`       | ADMIN       | 200    |
| 14 | DELETE  | `/products/:id`       | ADMIN       | 204    |
| 15 | GET     | `/products/low-stock` | autenticado | 200    |
| 16 | POST    | `/sales`              | autenticado | 201    |
| 17 | GET     | `/sales`              | ADMIN       | 200    |
| 18 | GET     | `/sales/:id`          | ADMIN       | 200    |
| 19 | GET     | `/sales/indicators`   | ADMIN       | 200    |
| 20 | GET     | `/health`             | público    | 200    |
| 21 | POST    | `/sales/:id/void`     | ADMIN       | 201    |
| 22 | GET     | `/refunds`            | ADMIN       | 200    |
| 23 | GET     | `/refunds/indicators` | ADMIN       | 200    |
| 24 | GET     | `/refunds/:id`        | ADMIN       | 200    |

**Total: 24 endpoints.**

---

## Auth

### 1. POST `/auth/login`

Request:

```json
{ "email": "admin@cuntienda.local", "password": "Admin1234" }
```

DTO `LoginDto`: `email` (`@IsEmail`), `password` (`@IsString`, `@MinLength(8)`).

Response 200:

```json
{
  "accessToken": "eyJhbGciOi...",
  "tokenType": "Bearer",
  "expiresIn": 86400,
  "user": { "id": "uuid", "email": "admin@cuntienda.local", "fullName": "Admin", "role": "ADMIN" }
}
```

Errores: 400 validación · 401 credenciales inválidas · 403 usuario inactivo.

### 2. GET `/auth/me`

Response 200:

```json
{
  "id": "uuid",
  "email": "admin@cuntienda.local",
  "fullName": "Admin",
  "role": "ADMIN",
  "isActive": true,
  "createdById": null,
  "updatedById": null,
  "createdAt": "2026-12-05T23:00:00.000Z",
  "updatedAt": "2026-12-05T23:00:00.000Z"
}
```

Errores: 401 sin token o token inválido.

### 3. PATCH `/auth/password`

Request:

```json
{ "currentPassword": "Admin1234", "newPassword": "Nueva1234" }
```

DTO `ChangePasswordDto`: ambos `@IsString`, `@MinLength(8)`.

Response: 204 sin cuerpo.
Errores: 400 · 401 token inválido · 403 contraseña actual incorrecta.

---

## Users (ADMIN)

### 4. GET `/users`

Query: `page`, `limit`, `search` (email o nombre), `role`, `isActive`.

Response 200: `Paginated<UserResponse>`.

```json
{
  "data": [
    { "id": "uuid", "email": "cajero@cuntienda.local", "fullName": "Cajero 1",
      "role": "CASHIER", "isActive": true,
      "createdById": "uuid-admin", "updatedById": null,
      "createdAt": "2026-12-05T23:00:00.000Z", "updatedAt": "2026-12-05T23:00:00.000Z" }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
}
```

Errores: 401 · 403.

### 5. POST `/users`

Request:

```json
{ "email": "cajero@cuntienda.local", "password": "Cajero1234", "fullName": "Cajero 1", "role": "CASHIER" }
```

DTO `CreateUserDto`: `email` (`@IsEmail`), `password` (`@MinLength(8)`), `fullName`
(`@Length(3,120)`), `role` (`@IsEnum(Role)`, opcional, default `CASHIER`).

Response 201: `UserResponse` (sin `passwordHash`).
Errores: 400 · 401 · 403 · 409 email duplicado.

### 6. GET `/users/:id`

Response 200: `UserResponse`.
Errores: 401 · 403 · 404.

### 7. PATCH `/users/:id`

Request:

```json
{ "fullName": "Cajero Principal", "role": "ADMIN", "isActive": false }
```

DTO `UpdateUserDto` (`PartialType`): `fullName?`, `role?`, `isActive?`. No permite email ni contraseña.

Response 200: `UserResponse`.
Errores: 400 · 401 · 403 · 404 · 409 (dejar el sistema sin administradores activos).

### 8. PATCH `/users/:id/password`

Request:

```json
{ "newPassword": "Reset1234" }
```

DTO `ResetPasswordDto`: `newPassword` (`@MinLength(8)`).

Response: 204.
Errores: 400 · 401 · 403 · 404.

### 9. DELETE `/users/:id`

Baja lógica (`isActive = false`). No borra filas ni ventas asociadas.

Response: 204.
Errores: 401 · 403 · 404 · 409 (el propio usuario).

---

## Products

### 10. GET `/products`

Query: `page`, `limit`, `search` (sku o nombre), `isActive`, `lowStock` (`true|false`),
`sortBy` (`name|price|stock|createdAt`), `sortOrder` (`asc|desc`).

Response 200: `Paginated<ProductResponse>`.

```json
{
  "data": [
    { "id": "uuid", "sku": "CAF-001", "name": "Café 500 g",
      "cost": "8000.00", "price": "12000.00", "stock": 25, "minStock": 10,
      "lowStock": false, "isActive": true,
      "createdById": "uuid-admin", "updatedById": null,
      "createdAt": "2026-12-05T23:00:00.000Z", "updatedAt": "2026-12-05T23:00:00.000Z" }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
}
```

`lowStock` es calculado (`stock <= minStock`), no una columna.

Errores: 400 · 401.

### 11. POST `/products`

Request:

```json
{ "sku": "CAF-001", "name": "Café 500 g", "cost": 8000, "price": 12000, "stock": 25, "minStock": 10 }
```

DTO `CreateProductDto`:

| Campo        | Validación                                         |
| ------------ | --------------------------------------------------- |
| `sku`      | `@IsString`, `@Length(3,40)`                    |
| `name`     | `@IsString`, `@Length(3,120)`                   |
| `cost`     | `@IsNumber({ maxDecimalPlaces: 2 })`, `@Min(0)` |
| `price`    | `@IsNumber({ maxDecimalPlaces: 2 })`, `@Min(0)` |
| `stock`    | `@IsInt`, `@Min(0)`                             |
| `minStock` | `@IsInt`, `@Min(0)`                             |

Response 201: `ProductResponse`.
Errores: 400 · 401 · 403 · 409 SKU duplicado · 422 `price < cost` (regla opcional).

### 12. GET `/products/:id`

Response 200: `ProductResponse`.
Errores: 401 · 404.

### 13. PATCH `/products/:id`

Request (todos opcionales):

```json
{ "name": "Café 500 g premium", "cost": 8500, "price": 13000, "stock": 30, "minStock": 12, "isActive": true }
```

DTO `UpdateProductDto`: `PartialType(CreateProductDto)`.

Response 200: `ProductResponse`.
Errores: 400 · 401 · 403 · 404 · 409 SKU duplicado.

### 14. DELETE `/products/:id`

Baja lógica (`isActive = false`).

Response: 204.
Errores: 401 · 403 · 404 · 409 (producto con ventas: se conserva el histórico).

### 15. GET `/products/low-stock`

Productos con `stock <= minStock` y `isActive = true`.

Query: `page`, `limit`.

Response 200: `Paginated<ProductResponse>`.
Errores: 401.

---

## Sales

### 16. POST `/sales`

Request:

```json
{
  "items": [
    { "productId": "uuid-1", "quantity": 2 },
    { "productId": "uuid-2", "quantity": 1 }
  ],
  "note": "Venta de mostrador",
  "paymentMethod": "TRANSFER"
}
```

DTO `CreateSaleDto`:

| Campo                 | Validación                                                                      |
| --------------------- | -------------------------------------------------------------------------------- |
| `items`             | `@ArrayMinSize(1)`, `@ArrayMaxSize(50)`, `@ValidateNested({ each: true })` |
| `items[].productId` | `@IsUUID`                                                                      |
| `items[].quantity`  | `@IsInt`, `@Min(1)`, `@Max(999)`                                           |
| `note`              | `@IsOptional`, `@MaxLength(200)`                                             |
| `paymentMethod`     | `@IsOptional`, `@IsEnum(PaymentMethod)`: `CASH` \| `TRANSFER` \| `CARD`. Default `CASH` |

El `unitPrice` **no** lo envía el cliente: se toma del producto en la transacción.

Response 201:

```json
{
  "id": "uuid-sale",
  "userId": "uuid-user",
  "total": "36000.00",
  "paymentMethod": "TRANSFER",
  "note": "Venta de mostrador",
  "createdAt": "2026-12-05T23:00:00.000Z",
  "updatedById": null,
  "items": [
    { "id": "uuid-item-1", "productId": "uuid-1", "productSku": "CAF-001", "productName": "Café 500 g",
      "quantity": 2, "unitPrice": "12000.00", "subtotal": "24000.00" },
    { "id": "uuid-item-2", "productId": "uuid-2", "productSku": "AZU-001", "productName": "Azúcar 1 kg",
      "quantity": 1, "unitPrice": "12000.00", "subtotal": "12000.00" }
  ]
}
```

El `unitCost` se guarda en la base pero **no se expone** en la venta (dato de margen).
El método de pago es una lista fija (`CASH`, `TRANSFER`, `CARD`); si se omite, la base aplica `CASH`. La UI los rotula Efectivo, Transferencia y Tarjeta.
Si el mismo `productId` llega repetido, el servicio consolida cantidades o responde 400.

Errores: 400 · 401 · 404 producto inexistente o inactivo · 409 stock insuficiente.

### 17. GET `/sales`

Query: `from`, `to` (ISO 8601), `userId`, `page`, `limit`.

Response 200:

```json
{
  "data": [
    { "id": "uuid-sale", "userId": "uuid-user", "userName": "Cajero 1",
      "total": "36000.00", "paymentMethod": "TRANSFER", "itemsCount": 2,
      "createdAt": "2026-12-05T23:00:00.000Z" }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 },
  "totals": { "count": 1, "amount": "36000.00" }
}
```

Errores: 401 · 403 · 400 rango de fechas inválido.

### 18. GET `/sales/:id`

Response 200: `SaleResponse` completa (cabecera + ítems).
Errores: 401 · 403 · 404.

### 19. GET `/sales/indicators`

Query: `from`, `to`, `groupBy` (`day|month`, default `day`), `topLimit` (default 5, máx. 20).

Response 200:

```json
{
  "from": "2026-12-01T00:00:00.000Z",
  "to": "2026-12-31T23:59:59.999Z",
  "salesCount": 42,
  "totalAmount": "1250000.00",
  "averageTicket": "29761.90",
  "topProducts": [
    { "productId": "uuid-1", "name": "Café 500 g", "quantity": 80, "amount": "960000.00" }
  ],
  "series": [
    { "date": "2026-12-01", "salesCount": 5, "amount": "140000.00" }
  ]
}
```

Errores: 400 rango inválido · 401 · 403.

---

## Health

### 20. GET `/health`

Público. Comprueba la conexión con `prisma.$queryRaw`.

Response 200:

```json
{ "status": "ok", "api": "up", "db": "up", "timestamp": "2026-12-05T23:00:00.000Z" }
```

Response 503 si la base no responde.

---


## Refunds

Anulacion de facturas (ventas). La venta original no se modifica ni se borra: se copia completa
en `refunds` + `refund_items` con consecutivo propio (`number` + `code` = `DEV-000001`).
El **motivo (`reason`) es opcional** (max. 200 caracteres).

Cambios aditivos en ventas: `GET /sales` y `GET /sales/:id` agregan `voided` (y `refundCode` en detalle);
`GET /sales/indicators` excluye ventas anuladas y agrega `voidedCount` y `voidedAmount`.

### 21. POST `/sales/:id/void` (ADMIN)

Request:

```json
{ "reason": "Cliente devuelve la compra" }
```

Response 201:

```json
{
  "id": "uuid-refund",
  "number": 1,
  "code": "DEV-000001",
  "saleId": "uuid-sale",
  "userId": "uuid-owner",
  "userName": "Administrador",
  "voidedById": "uuid-admin",
  "voidedByName": "Administrador",
  "total": "12500.00",
  "paymentMethod": "CARD",
  "note": "para anular",
  "reason": "Cliente devuelve la compra",
  "saleCreatedAt": "2026-12-15T20:10:10.292Z",
  "createdAt": "2026-12-15T20:10:10.588Z",
  "itemsCount": 1,
  "items": [
    {
      "id": "uuid-refund-item",
      "productId": "uuid-product",
      "productSku": "CAF-001",
      "productName": "Cafe 500g",
      "quantity": 1,
      "unitPrice": "12500.00",
      "subtotal": "12500.00"
    }
  ]
}
```

Errores: 400 motivo > 200 · 401 · 403 no ADMIN · 404 venta inexistente · 409 la venta ya fue anulada.
En una transaccion repone el stock de cada item, copia la venta y registra auditoria `VOID`.

### 22. GET `/refunds` (ADMIN)

Query: `from`, `to` (ISO 8601), `page`, `limit`. Response 200:

```json
{
  "data": [
    {
      "id": "uuid-refund", "number": 1, "code": "DEV-000001",
      "saleId": "uuid-sale", "userId": "uuid-owner", "userName": "Administrador",
      "voidedByName": "Administrador", "total": "12500.00", "paymentMethod": "CARD",
      "reason": "Cliente devuelve la compra",
      "createdAt": "2026-12-15T20:10:10.588Z", "itemsCount": 1
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 },
  "totals": { "count": 1, "amount": "12500.00" }
}
```

### 23. GET `/refunds/indicators` (ADMIN)

Query: `from`, `to`, `groupBy` (`day|month`, default `day`). Response 200:

```json
{
  "from": "2026-11-15T00:00:00.000Z",
  "to": "2026-12-15T23:59:59.999Z",
  "refundsCount": 1,
  "totalAmount": "12500.00",
  "averageAmount": "12500.00",
  "byPaymentMethod": [ { "paymentMethod": "CARD", "count": 1, "amount": "12500.00" } ],
  "series": [ { "date": "2026-12-15", "refundsCount": 1, "amount": "12500.00" } ]
}
```

### 24. GET `/refunds/:id` (ADMIN)

Detalle con items (mismo formato del 201). Errores: 401 · 403 · 404.

---

## DTOs compartidos

| DTO                                      | Uso                                              |
| ---------------------------------------- | ------------------------------------------------ |
| `PaginationQueryDto`                   | `page`, `limit` (hereda el resto de queries) |
| `UserResponseDto`                      | salida de usuario (sin hash)                     |
| `ProductResponseDto`                   | salida de producto con `lowStock`              |
| `SaleResponseDto` / `SaleSummaryDto` | salida de venta                                  |
| `IndicatorsResponseDto`                | salida de indicadores                            |
| `PaginatedDto<T>`                      | `data` + `meta`                              |
| `VoidSaleDto`                          | `reason` opcional (max. 200)                       |
| `QueryRefundsDto` / `RefundIndicatorsQueryDto` | filtros de devoluciones                     |
| `RefundResponseDto` / `RefundSummaryDto` | salida de devolucion (con `code`)             |

## Matriz de permisos

| Acción                             | ADMIN | CASHIER |
| ----------------------------------- | ----- | ------- |
| Login / me / cambiar su contraseña | sí   | sí     |
| Listar y consultar productos        | sí   | sí     |
| Crear / editar / borrar productos   | sí   | no      |
| Registrar venta                     | sí   | sí     |
| Listar ventas e indicadores         | sí   | no      |
| Anular venta                       | sí   | no      |
| Consultar devoluciones e indicadores | sí   | no      |
| Gestionar usuarios                  | sí   | no      |
