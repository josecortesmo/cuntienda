# Modelo de datos — Cuntienda

Referencia de la base de datos: convenciones, entidades, relaciones, diagramas, DDL y decisiones.
Coherente con `functional-requirements.md` y `API-ENDPOINTS.md`.

- Motor: PostgreSQL 16
- ORM: Prisma
- Esquema: `apps/api/prisma/schema.prisma`

## 1. Convenciones

| Tema | Convención |
|------|-----------|
| Tablas | plural, `snake_case`: `users`, `products`, `sales`, `sale_items`, `refunds`, `refund_items`, `audit_logs` |
| Columnas | `snake_case`: `password_hash`, `created_at` |
| PK | `id` UUID |
| FK | `<entidad>_id`: `user_id`, `product_id` |
| Dinero | `NUMERIC(12,2)`, nunca `float` |
| Fechas | `TIMESTAMPTZ` |
| Booleanos | prefijo `is_` |
| Enums | MAYÚSCULAS (`ADMIN`, `CASHIER`) |
| Borrado | lógico con `is_active`; nunca físico si hay historial |
| API | `camelCase` en JSON; la base queda en `snake_case` |

## 2. Entidades

| Entidad | Tabla | Propósito |
|---------|-------|-----------|
| `User` | `users` | Usuarios del sistema (admin y cajero) |
| `Product` | `products` | Catálogo con costo, precio, stock y stock mínimo |
| `Sale` | `sales` | Cabecera de la venta de mostrador |
| `SaleItem` | `sale_items` | Detalle: producto, cantidad, costo y precio del momento |
| `AuditLog` | `audit_logs` | Trazabilidad: quién hizo qué y cuándo |
| `Refund` | `refunds` | Devolucion: copia de la venta anulada con consecutivo propio |
| `RefundItem` | `refund_items` | Detalle copiado de la venta anulada |

No existe `Customer`: la venta es de mostrador (fuera de alcance).

## 3. Relaciones

| Relación | Cardinalidad | FK | Borrado |
|----------|--------------|----|---------|
| `users` → `sales` | 1 : N | `sales.user_id` | `RESTRICT` |
| `sales` → `sale_items` | 1 : N (1..*) | `sale_items.sale_id` | `CASCADE` |
| `products` → `sale_items` | 1 : N | `sale_items.product_id` | `RESTRICT` |
| `users` → `products` (crea) | 1 : N | `products.created_by` | `RESTRICT` |
| `users` → `products` (edita) | 1 : N | `products.updated_by` | `SET NULL` |
| `users` → `users` (crea) | 1 : N | `users.created_by` | `SET NULL` |
| `users` → `users` (edita) | 1 : N | `users.updated_by` | `SET NULL` |
| `users` → `sales` (edita) | 1 : N | `sales.updated_by` | `SET NULL` |
| `users` → `audit_logs` | 1 : N | `audit_logs.user_id` | `RESTRICT` |

Los permisos (quién **puede** crear o editar) son lógica de aplicación y se resuelven con roles.
El modelo de datos registra la **autoría** en cada fila:

- `users`: `created_by` y `updated_by`.
- `products`: `created_by` y `updated_by`.
- `sales`: `user_id` es el **creador** (quien registra la venta) y `updated_by` la última modificación.
- `sale_items`: no duplica la autoría; la hereda de su `sale`.

## 4. Diagrama entidad-relación

```mermaid
erDiagram
    USERS ||--o{ SALES : "registra"
    SALES ||--|{ SALE_ITEMS : "contiene"
    PRODUCTS ||--o{ SALE_ITEMS : "se vende en"
    USERS ||--o{ PRODUCTS : "crea"
    USERS ||--o{ PRODUCTS : "edita"
    USERS ||--o{ USERS : "crea"
    USERS ||--o{ USERS : "edita"
    USERS ||--o{ SALES : "edita"
    USERS ||--o{ AUDIT_LOGS : "genera"

    USERS {
        uuid id PK
        text email UK
        text password_hash
        text full_name
        role role
        boolean is_active
        uuid created_by FK
        uuid updated_by FK
        timestamptz created_at
        timestamptz updated_at
    }

    PRODUCTS {
        uuid id PK
        text sku UK
        text name
        numeric cost
        numeric price
        int stock
        int min_stock
        boolean is_active
        uuid created_by FK
        uuid updated_by FK
        timestamptz created_at
        timestamptz updated_at
    }

    SALES {
        uuid id PK
        uuid user_id FK
        uuid updated_by FK
        numeric total
        PaymentMethod payment_method
        text note
        timestamptz created_at
    }

    SALE_ITEMS {
        uuid id PK
        uuid sale_id FK
        uuid product_id FK
        text product_sku
        text product_name
        int quantity
        numeric unit_cost
        numeric unit_price
        numeric subtotal
    }

    AUDIT_LOGS {
        uuid id PK
        uuid user_id FK
        audit_action action
        audit_entity entity
        uuid entity_id
        jsonb details
        timestamptz created_at
    }
```

## 5. Diagrama de clases

```mermaid
classDiagram
    class Role {
        <<enumeration>>
        ADMIN
        CASHIER
    }

    class PaymentMethod {
        <<enumeration>>
        CASH
        TRANSFER
        CARD
    }

    class AuditAction {
        <<enumeration>>
        CREATE
        UPDATE
        DEACTIVATE
        LOGIN
        SALE
    }

    class AuditEntity {
        <<enumeration>>
        USER
        PRODUCT
        SALE
    }

    class User {
        +UUID id
        +string email
        +string passwordHash
        +string fullName
        +Role role
        +boolean isActive
        +UUID createdById
        +UUID updatedById
        +Date createdAt
        +Date updatedAt
        +User createdBy
        +User updatedBy
        +User[] createdUsers
        +User[] updatedUsers
        +Product[] productsCreated
        +Product[] productsUpdated
        +Sale[] sales
        +AuditLog[] auditLogs
        +registerProduct()
        +editProduct()
    }

    class Product {
        +UUID id
        +string sku
        +string name
        +Decimal cost
        +Decimal price
        +int stock
        +int minStock
        +boolean isActive
        +UUID createdById
        +UUID updatedById
        +Date createdAt
        +Date updatedAt
        +User createdBy
        +User updatedBy
        +SaleItem[] saleItems
        +boolean isLowStock()
    }

    class Sale {
        +UUID id
        +UUID userId
        +UUID updatedById
        +Decimal total
        +string note
        +Date createdAt
        +User user
        +User updatedBy
        +SaleItem[] items
    }

    class SaleItem {
        +UUID id
        +UUID saleId
        +UUID productId
        +string productSku
        +string productName
        +int quantity
        +Decimal unitCost
        +Decimal unitPrice
        +Decimal subtotal
        +Sale sale
        +Product product
    }

    class AuditLog {
        +UUID id
        +UUID userId
        +AuditAction action
        +AuditEntity entity
        +UUID entityId
        +object details
        +Date createdAt
        +User user
    }

    User "1" --> "0..*" Sale : registra
    Sale "1" --> "1..*" SaleItem : contiene
    Product "1" --> "0..*" SaleItem : aparece en
    User "1" --> "0..*" Product : crea
    User "1" --> "0..*" Product : edita
    User "1" --> "0..*" User : crea
    User "1" --> "0..*" User : edita
    User "1" --> "0..*" AuditLog : genera
    User ..> Role : usa
```

## 6. Diccionario de datos

### users

| Columna | Tipo | Nulo | Default | Descripción |
|---------|------|------|---------|-------------|
| id | UUID | no | uuid | PK |
| email | TEXT | no | — | Único; login |
| password_hash | TEXT | no | — | Argon2id, nunca en claro |
| full_name | TEXT | no | — | Nombre visible |
| role | role | no | CASHIER | ADMIN o CASHIER |
| is_active | BOOLEAN | no | true | Baja lógica |
| created_by | UUID | sí | null | Usuario que lo creó (null en el primer admin) |
| updated_by | UUID | sí | null | Último usuario que lo editó |
| created_at | TIMESTAMPTZ | no | now() | Alta |
| updated_at | TIMESTAMPTZ | no | now() | Última modificación |

### products

| Columna | Tipo | Nulo | Default | Descripción |
|---------|------|------|---------|-------------|
| id | UUID | no | uuid | PK |
| sku | TEXT | no | — | Único |
| name | TEXT | no | — | Nombre |
| cost | NUMERIC(12,2) | no | — | Costo ≥ 0 |
| price | NUMERIC(12,2) | no | — | Precio ≥ 0 |
| stock | INTEGER | no | 0 | Existencias ≥ 0 |
| min_stock | INTEGER | no | 0 | Umbral de reposición |
| is_active | BOOLEAN | no | true | Baja lógica |
| created_by | UUID | no | — | Usuario que lo registró |
| updated_by | UUID | sí | null | Último usuario que lo editó |
| created_at | TIMESTAMPTZ | no | now() | Alta |
| updated_at | TIMESTAMPTZ | no | now() | Última modificación |

### sales

| Columna | Tipo | Nulo | Default | Descripción |
|---------|------|------|---------|-------------|
| id | UUID | no | uuid | PK |
| user_id | UUID | no | — | Usuario que registró la venta (creador) |
| updated_by | UUID | sí | null | Último usuario que la modificó (no se edita) |
| total | NUMERIC(12,2) | no | — | Suma de subtotales |
| payment_method | PaymentMethod | no | CASH | CASH, TRANSFER o CARD |
| note | TEXT | sí | null | Observación |
| created_at | TIMESTAMPTZ | no | now() | Fecha de la venta |

### sale_items

| Columna | Tipo | Nulo | Default | Descripción |
|---------|------|------|---------|-------------|
| id | UUID | no | uuid | PK |
| sale_id | UUID | no | — | FK → sales.id (cascade) |
| product_id | UUID | no | — | FK → products.id |
| product_sku | TEXT | no | — | SKU del momento |
| product_name | TEXT | no | — | Nombre del momento |
| quantity | INTEGER | no | — | > 0 |
| unit_cost | NUMERIC(12,2) | no | — | Costo del momento |
| unit_price | NUMERIC(12,2) | no | — | Precio del momento |
| subtotal | NUMERIC(12,2) | no | — | quantity × unit_price |

### audit_logs

| Columna | Tipo | Nulo | Default | Descripción |
|---------|------|------|---------|-------------|
| id | UUID | no | uuid | PK |
| user_id | UUID | no | — | Usuario que ejecutó la acción |
| action | audit_action | no | — | CREATE, UPDATE, DEACTIVATE, LOGIN, SALE |
| entity | audit_entity | no | — | USER, PRODUCT, SALE |
| entity_id | UUID | sí | null | Registro afectado |
| details | JSONB | sí | null | Datos adicionales (campos cambiados) |
| created_at | TIMESTAMPTZ | no | now() | Momento |

## 7. Índices y restricciones

| Tabla | Restricción / índice | Motivo |
|-------|----------------------|--------|
| users | `email` UNIQUE | Login y unicidad |
| products | `sku` UNIQUE | Código único |
| sales | `created_at` | Filtros e indicadores por fecha |
| sales | `(user_id, created_at)` | Ventas por usuario y período |
| sale_items | `(sale_id, product_id)` UNIQUE | Evita duplicar producto en la venta |
| sale_items | `product_id` | Ranking de productos |
| audit_logs | `(entity, entity_id)` | Historial de un registro |
| audit_logs | `(user_id, created_at)` | Acciones de un usuario |
| audit_logs | `created_at` | Consulta por período |

## 8. Reglas de integridad

1. `email` y `sku` son únicos.
2. `cost`, `price`, `stock`, `min_stock`, `quantity` y `total` no son negativos.
3. `quantity > 0` y `subtotal = quantity × unit_price`.
4. `total = Σ subtotal`.
5. Una venta no existe sin al menos un ítem.
6. No se vende un producto inactivo ni con stock insuficiente.
7. El stock se descuenta dentro de la transacción; nunca queda negativo.
8. Usuarios y productos usan baja lógica si tienen historial.
9. `sale_items` no se actualiza: cada venta es inmutable.
10. El sistema conserva al menos un `ADMIN` activo.
11. `unit_cost` y `unit_price` provienen del producto en el momento de la venta.
12. Los totales se calculan en el servidor con `Decimal`; el cliente no envía precios.
13. `users.created_by` y `users.updated_by` registran quién creó y quién editó por última vez.
14. `products.created_by` es obligatorio; `updated_by` se actualiza en cada edición.
15. `sales.user_id` es el creador de la venta; `updated_by` permanece nulo mientras no se modifique.
16. `sale_items` no repite autoría: la hereda de su `sale`.
17. Toda acción de creación, edición, baja o login se registra en `audit_logs`.
18. `audit_logs` es de solo inserción: no se actualiza ni se borra.
19. Un usuario no puede desactivarse a sí mismo ni dejar el sistema sin administradores.

## 9. DDL de referencia (PostgreSQL)

```sql
CREATE TYPE role AS ENUM ('ADMIN', 'CASHIER');
CREATE TYPE audit_action AS ENUM ('CREATE', 'UPDATE', 'DEACTIVATE', 'LOGIN', 'SALE');
CREATE TYPE audit_entity AS ENUM ('USER', 'PRODUCT', 'SALE');

CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name     TEXT NOT NULL,
  role          role NOT NULL DEFAULT 'CASHIER',
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_by    UUID REFERENCES users(id) ON DELETE SET NULL,
  updated_by    UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE products (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku        TEXT NOT NULL UNIQUE,
  name       TEXT NOT NULL,
  cost       NUMERIC(12,2) NOT NULL CHECK (cost >= 0),
  price      NUMERIC(12,2) NOT NULL CHECK (price >= 0),
  stock      INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  min_stock  INTEGER NOT NULL DEFAULT 0 CHECK (min_stock >= 0),
  is_active  BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE sales (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
  total      NUMERIC(12,2) NOT NULL CHECK (total >= 0),
  note       TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX sales_created_at_idx ON sales (created_at);
CREATE INDEX sales_user_created_idx ON sales (user_id, created_at);

CREATE TABLE sale_items (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id      UUID NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id   UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  product_sku  TEXT NOT NULL,
  product_name TEXT NOT NULL,
  quantity     INTEGER NOT NULL CHECK (quantity > 0),
  unit_cost    NUMERIC(12,2) NOT NULL CHECK (unit_cost >= 0),
  unit_price   NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0),
  subtotal     NUMERIC(12,2) NOT NULL CHECK (subtotal >= 0),
  CONSTRAINT sale_items_sale_product_key UNIQUE (sale_id, product_id)
);

CREATE INDEX sale_items_product_idx ON sale_items (product_id);

CREATE TABLE audit_logs (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  action     audit_action NOT NULL,
  entity     audit_entity NOT NULL,
  entity_id  UUID,
  details    JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX audit_logs_entity_idx ON audit_logs (entity, entity_id);
CREATE INDEX audit_logs_user_created_idx ON audit_logs (user_id, created_at);
CREATE INDEX audit_logs_created_at_idx ON audit_logs (created_at);
```

> DDL de referencia. La fuente de verdad es `schema.prisma` y sus migraciones.
> No ejecutar a mano sin autorización.

## 10. Mapeo Prisma

| Prisma | Tabla / columna |
|--------|-----------------|
| `model User` | `users` |
| `model Product` | `products` |
| `model Sale` | `sales` |
| `model SaleItem` | `sale_items` |
| `model AuditLog` | `audit_logs` |
| `passwordHash` | `password_hash` |
| `createdById` | `created_by` |
| `updatedById` | `updated_by` |
| `productSku` | `product_sku` |
| `unitCost` | `unit_cost` |
| `createdAt` | `created_at` |

## 11. Decisiones de diseño

| Decisión | Motivo |
|----------|--------|
| UUID como PK | No expone el volumen y facilita réplicas |
| Snapshot en `sale_items` | El histórico no cambia si el catálogo cambia |
| `created_by` / `updated_by` | Trazabilidad de quién registra y edita |
| `audit_logs` | Evidencia de acciones para ISO 27001 (A.8.15) |
| `UNIQUE (sale_id, product_id)` | Impide duplicados a nivel de base |
| `RESTRICT` en usuario/producto | Protege la integridad del histórico |
| `is_active` en lugar de `DELETE` | Conserva referencias y permite reactivar |
| `NUMERIC(12,2)` | Evita errores de coma flotante en dinero |

## 11.1 Devoluciones (`refunds` / `refund_items`)

| Tabla | Columnas relevantes |
|-------|---------------------|
| `refunds` | `id` UUID PK · `number` INTEGER UNIQUE (secuencia `refund_number_seq`) · `sale_id` UUID UNIQUE FK -> `sales` · `user_id` FK -> `users` (dueno de la venta) · `voided_by_id` FK -> `users` (admin que anula) · `total` NUMERIC(12,2) · `payment_method` · `note` · `reason` · `sale_created_at` · `created_at` |
| `refund_items` | `id` UUID PK · `refund_id` FK CASCADE · `product_id` FK RESTRICT · `product_sku` · `product_name` · `quantity` · `unit_cost` · `unit_price` · `subtotal` |

- `sale_id` unico garantiza una sola devolucion por venta.
- El consecutivo `number` lo genera la secuencia `refund_number_seq` creada en la migracion `add_refunds`.
- `AuditAction` agrega el valor `VOID`.

## 12. Recomendaciones futuras (no implementadas)

- Endpoint `GET /audit-logs` para consultar la trazabilidad desde la API.
- Índice `pg_trgm` sobre `products.name` y `users.full_name` si crece la búsqueda.
- `idempotency_key` única en `sales` para evitar ventas duplicadas por reintentos.

- Particionado de `sales` y `audit_logs` por año si el volumen lo exige.
