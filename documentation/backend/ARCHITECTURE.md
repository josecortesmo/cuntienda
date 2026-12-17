# Arquitectura de la API — CUNTienda

## Capas

```
apps/api/src/<modulo>/
  domain/          entidades, puertos (interfaces), enums y errores de negocio
  application/     casos de uso: orquestan el dominio, sin Nest ni Prisma
  infrastructure/  adaptadores: Prisma y JWT
  presentation     controladores y DTOs (en la raiz del modulo)
  <modulo>.module.ts  composicion con useFactory
```

## Regla de dependencia

```
presentation -> application -> domain <- infrastructure
```

- `domain` no importa Nest, Prisma ni Express.
- `application` no importa `@nestjs/common`: recibe los puertos por constructor y lanza errores de dominio.
- `infrastructure` es la unica capa que importa `@prisma/client`.
- La composicion se hace con tokens y `useFactory`, sin decoradores en la capa de aplicacion.

## Puertos y adaptadores

| Modulo | Puerto | Adaptador |
|---|---|---|
| users | `UserRepository` | `PrismaUserRepository` |
| auth | `TokenIssuer` | `JwtTokenIssuerAdapter` |
| products | `ProductRepository` | `PrismaProductRepository` |
| sales | `SaleRepository` | `PrismaSaleRepository` |
| sales | `RefundRepository` | `PrismaRefundRepository` |
| audit | `AuditPort` | `PrismaAuditAdapter` |

## Errores

- `common/domain/errors.ts`: `ConflictError`, `NotFoundError`, `ForbiddenError`, `UnauthorizedError`.
- `AllExceptionsFilter` traduce el error de dominio a HTTP (409, 404, 403, 401) manteniendo la forma de respuesta (`statusCode`, `error`, `message`, `path`, `timestamp`).

## Configuracion

`config/environment.ts` valida al arranque: `DATABASE_URL` (PostgreSQL), `JWT_SECRET` (>= 32), `PORT` y `CORS_ORIGIN`. Si algo falta, el proceso no inicia.

## Observabilidad

`RequestLoggingInterceptor` propaga `x-correlation-id` y registra `metodo ruta estado duracion cid` por peticion.

## Decisiones

- **Dinero**: `common/domain/money.ts` trabaja en centavos; el formato `0.00` de la API se produce en la capa de aplicacion.
- **Atomicidad**: la validacion de stock y el descuento ocurren en el adaptador de ventas dentro de una transaccion; el caso de uso traduce `InsufficientStockError` a `ConflictError`.
- **Enums**: `UserRole` (`common/domain/roles.ts`) y `PaymentMethod` (`sales/domain/payment-method.ts`) son propios; los DTOs no importan Prisma y el mapeo se hace en infraestructura.
- **Health**: `health/health.controller.ts` consulta `SELECT 1`; es un chequeo de infraestructura.

## Como agregar una funcionalidad

1. Entidad y puerto en `domain/`.
2. Implementacion en `infrastructure/` (unico lugar con Prisma).
3. Caso de uso en `application/` con el puerto y errores de dominio.
4. Ruta en el controlador; el DTO valida en el borde.
5. Composicion en el modulo con `useFactory` e `inject`.

## Pruebas

- Un spec por unidad junto al archivo que prueba (`src/**/*.spec.ts`).
- Dobles de puertos compartidos en `test/helpers/fixtures.ts`; e2e en `test/`.
- Cobertura: 92,2 % y 0 issues en SonarQube (120 pruebas, 22 suites).

## Hoja de ruta (P2, toca contrato)

- DTOs de respuesta explicitos y Swagger tipado.
- Refresh token y revocacion de sesiones.
- Rate limiting en `/auth/login`.
- Versionado `/api/v1`.
