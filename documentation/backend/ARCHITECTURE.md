# Arquitectura de la API — CUNTienda

## Capas

```
apps/api/src/<modulo>/
  domain/          entidades, puertos (interfaces) y errores de negocio
  application/     casos de uso: orquestan el dominio, sin conocer Prisma
  infrastructure/  adaptadores: Prisma y JWT
  presentation     controladores y DTOs (en la raiz del modulo)
  <modulo>.module.ts  cableado de dependencias
```

## Regla de dependencia

```
presentation -> application -> domain <- infrastructure
```

- `domain` no importa nada de Nest, Prisma ni Express.
- `application` solo conoce puertos (`UserRepository`, `ProductRepository`, `SaleRepository`, `AuditPort`, `TokenIssuer`).
- `infrastructure` implementa los puertos y es la única capa que importa `@prisma/client`.
- El cableado se hace con tokens (`USER_REPOSITORY`, `PRODUCT_REPOSITORY`, `SALE_REPOSITORY`, `AUDIT_PORT`, `TOKEN_ISSUER`).

## Puertos por módulo

| Módulo | Puerto | Adaptador |
|---|---|---|
| users | `UserRepository` | `PrismaUserRepository` |
| auth | `TokenIssuer` | `JwtTokenIssuerAdapter` |
| products | `ProductRepository` | `PrismaProductRepository` |
| sales | `SaleRepository` | `PrismaSaleRepository` |
| audit | `AuditPort` | `PrismaAuditAdapter` |

## Decisiones

- **Dinero**: `common/domain/money.ts` trabaja en centavos; evita exponer `Prisma.Decimal` a la aplicación y mantiene el formato `0.00` de la API.
- **Atomicidad**: la validación de stock y el descuento ocurren en el adaptador de ventas dentro de una transacción; el caso de uso traduce `InsufficientStockError` a `409 Conflict`.
- **Errores HTTP**: los casos de uso lanzan excepciones de Nest para conservar los códigos y mensajes existentes. Es una concesión pragmática: lo estricto sería errores de dominio con un filtro que los mapee.
- **Health**: consulta `SELECT 1` directamente contra Prisma; es un chequeo de infraestructura, no un caso de uso.

## Cómo agregar una funcionalidad

1. Definir o ampliar la entidad y el puerto en `domain/`.
2. Implementar el método en el adaptador de `infrastructure/`.
3. Escribir el caso de uso en `application/` usando el puerto.
4. Exponer la ruta en el controlador; el DTO valida en el borde.
5. Registrar el proveedor en el módulo.

## Pruebas

- Un spec por unidad **junto al archivo que prueba** (`src/**/*.spec.ts`), con dobles de los puertos en `test/helpers/fixtures.ts`. Los e2e viven en `test/`.
- Los adaptadores se prueban con un mock de `PrismaService`.
- Cobertura: 91,8 % y 0 issues en SonarQube.
