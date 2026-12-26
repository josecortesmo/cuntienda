# Verificación E2E del backend — 2026-12-05

Entorno: API local en `http://localhost:3100/api`, PostgreSQL 16 en Docker (`localhost:5435`).
Fecha: 2026-12-05, 20:46–20:52 (America/Bogota).

## Comandos ejecutados

```bash
cd apps/api
npx prisma migrate dev --name init
npx prisma db seed
npm run build
node dist/main.js
```

## Resultado

**33 de 33 verificaciones en PASS.**

| # | Caso | Esperado | Obtenido |
|---|------|----------|----------|
| 1 | POST /auth/login | 200 + token | PASS |
| 2 | Login con contraseña incorrecta | 401 | PASS |
| 3 | GET /users sin token | 401 | PASS |
| 4 | GET /auth/me | 200 | PASS |
| 5 | POST /users | 201 | PASS |
| 6 | POST /users duplicado | 409 | PASS |
| 7 | GET /users con búsqueda y paginación | 200 | PASS |
| 8 | GET /users/:id | 200 | PASS |
| 9 | PATCH /users/:id | 200 | PASS |
| 10 | PATCH /users/:id/password | 204 | PASS |
| 11 | Login del cajero con la nueva contraseña | 200 | PASS |
| 12 | GET /users como cajero | 403 | PASS |
| 13 | POST /products | 201 | PASS |
| 14 | POST /products (segundo) | 201 | PASS |
| 15 | POST /products con SKU duplicado | 409 | PASS |
| 16 | POST /products con costo negativo | 400 | PASS |
| 17 | GET /products como cajero | 200 | PASS |
| 18 | GET /products/:id | 200 | PASS |
| 19 | PATCH /products/:id | 200 | PASS |
| 20 | GET /products/low-stock | 200 con el producto bajo | PASS |
| 21 | POST /sales | 201 | PASS |
| 22 | Total de la venta | 31000.00 | PASS |
| 23 | Stock descontado | 25 → 23 | PASS |
| 24 | POST /sales sin stock | 409 | PASS |
| 25 | POST /sales con producto repetido | 409 | PASS |
| 26 | GET /sales | 200 | PASS |
| 27 | GET /sales como cajero | 403 | PASS |
| 28 | GET /sales/:id | 200 con 2 ítems | PASS |
| 29 | GET /sales/indicators | 200 con totales | PASS |
| 30 | DELETE /users/:id | 204 | PASS |
| 31 | DELETE /products/:id | 204 | PASS |
| 32 | PATCH /auth/password | 204 | PASS |
| 33 | Validaciones y permisos | 400/401/403/409 | PASS |

## Evidencia técnica

- Migración aplicada: `prisma/migrations/20261206013827_init`.
- Cliente Prisma generado: 6.19.3.
- `npm run lint` → 0 errores.
- `npm test` → 2/2 en verde.
- `npm run build` → correcto.
- Script reproducible: `apps/api/test/api.e2e.ps1`.

## Notas

- La venta usa transacción y `updateMany` condicional: no deja stock negativo.
- La respuesta de venta copia `productSku`, `productName`, `unitPrice` y calcula `subtotal`.
- El costo (`unitCost`) se guarda pero no se expone.
- Los endpoints de administración rechazan al rol `CASHIER` con 403.
- El health verifica la base con `$queryRaw`.

---

## Validación de contrato (2026-12-06)

Verificación campo por campo del request y response de **cada endpoint** contra
`API-ENDPOINTS.md`.

```bash
pwsh apps/api/test/contract.e2e.ps1
```

Resultado: **45 de 45 verificaciones PASS**.

| Grupo | Qué se validó |
|-------|---------------|
| Auth | 200 con token, 401 inválido, campos de `user`, ausencia de `passwordHash` |
| Users | paginación, meta, campos de auditoría, filtro `isActive=false`, 409 al borrarse a sí mismo |
| Products | `cost`/`price` como string decimal, `lowStock` calculado, filtros booleanos |
| Sales | snapshot de ítems, `total`, `totals`, detalle e indicadores |
| Health | `status`, `api`, `db`, `timestamp` |

### Defecto encontrado y corregido

`GET /users?isActive=false` y `GET /products?isActive=false` devolvían todos los registros:
`@Type(() => Boolean)` convertía el texto `"false"` en `true`.

Corrección: transformador `toBoolean` en `src/common/query.transformers.ts`, aplicado a
`isActive` y `lowStock` en los DTO de consulta. Tras el ajuste, los filtros devuelven solo
los registros inactivos.
