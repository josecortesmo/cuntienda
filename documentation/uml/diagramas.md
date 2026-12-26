# Diagramas UML — CUNTienda

Diagramas de arquitectura y diseño del sistema multiplataforma.
Fuente editable en Mermaid (se renderiza en GitHub) y exportación PNG en esta misma carpeta.

## 1. Diagrama de componentes

```mermaid
flowchart LR
  subgraph Clientes["Clientes (React + Vite + TypeScript)"]
    Web["Web SPA"]
    Android["Android Capacitor"]
    Desktop["Windows Electron"]
  end

  subgraph API["API REST NestJS (apps/api)"]
    Controllers["Controllers + DTOs"]
    Services["application: casos de uso"]
    Domain["domain: entidades y puertos"]
    Repos["infrastructure: Prisma + mappers"]
    Controllers --> Services --> Domain
    Services --> Repos
  end

  DB[("PostgreSQL 16")]

  Web -- "HTTP + JWT" --> Controllers
  Android -- "CapacitorHttp" --> Controllers
  Desktop -- "proxy /api" --> Controllers
  Repos --> DB
```

Componentes de soporte: Docker Compose (db, api, web); SonarQube (4 proyectos y quality gates);
GitHub Actions (jobs `api` y `clients`); pruebas por app (Jest, Vitest, Node test runner) y
reporte LCOV integrado en `scripts/sonar-scan.sh`.

## 2. Diagrama de despliegue

```mermaid
flowchart TB
  Browser["Navegador web"]

  subgraph Dev["Docker Compose - desarrollo"]
    WebDev["web Vite :5180"]
    ApiDev["api NestJS :3100 a 3000"]
    DbDev[("db PostgreSQL :5435")]
    WebDev --> ApiDev --> DbDev
  end

  subgraph Prod["Docker Compose - producción / cliente"]
    WebProd["web nginx :8180"]
    ApiProd["api prod :3101 a 3000"]
    DbProd[("db prod pgdata")]
    WebProd --> ApiProd --> DbProd
  end

  Desktop["CUNTienda.exe (Electron)"]
  Android["app-debug.apk (Android)"]
  Sonar["SonarQube :9000"]

  Browser --> WebDev
  Browser --> WebProd
  Desktop -- "proxy /api 127.0.0.1:3100" --> ApiDev
  Android -- "adb reverse tcp:3100" --> ApiDev
  Sonar -. "analiza" .-> ApiDev
```

## 3. Diagrama de clases — módulo de ventas (arquitectura hexagonal)

```mermaid
classDiagram
  class SalesController {
    +create(dto, userId)
    +list(query)
    +findOne(id)
    +indicators(query)
    +voidSale(id, dto, user)
  }
  class SalesService {
    -SaleRepository sales
    -ProductRepository products
    -AuditPort audit
    +create(dto, userId)
    +list(query)
    +findOne(id)
    +indicators(query)
  }
  class RefundsService {
    -RefundRepository refunds
    -AuditPort audit
    +voidSale(saleId, dto, actorId)
    +list(query)
    +findOne(id)
    +indicators(query)
  }
  class SaleRepository {
    <<interface>>
    +create(sale)
    +list(query)
    +findById(id)
    +indicators(query)
  }
  class RefundRepository {
    <<interface>>
    +voidSale(input)
    +list(query)
    +findById(id)
    +indicators(query)
  }
  class ProductRepository {
    <<interface>>
    +findForSale(ids)
  }
  class AuditPort {
    <<interface>>
    +log(userId, action, entity, entityId, details)
  }
  class PrismaSaleRepository {
    +create(sale)
    +list(query)
    +findById(id)
    +indicators(query)
  }
  class PrismaRefundRepository {
    +voidSale(input)
    +list(query)
    +findById(id)
    +indicators(query)
  }
  class PrismaProductRepository {
    +findForSale(ids)
  }
  class PrismaAuditAdapter {
    +log(userId, action, entity, entityId, details)
  }
  class SaleEntity {
    +string id
    +Money total
    +SaleItem[] items
  }

  SalesController --> SalesService
  SalesController --> RefundsService
  SalesService --> SaleRepository
  SalesService --> ProductRepository
  SalesService --> AuditPort
  SalesService ..> SaleEntity : produce
  RefundsService --> RefundRepository
  RefundsService --> AuditPort
  PrismaSaleRepository ..|> SaleRepository
  PrismaRefundRepository ..|> RefundRepository
  PrismaProductRepository ..|> ProductRepository
  PrismaAuditAdapter ..|> AuditPort
```

## 4. Secuencia — inicio de sesión (JWT)

```mermaid
sequenceDiagram
  actor U as Usuario
  participant C as Cliente (Web/Android/Windows)
  participant AC as AuthController
  participant AS as AuthService
  participant UR as UserRepository
  participant DB as PostgreSQL
  participant TI as TokenIssuer
  participant AU as AuditPort

  U->>C: correo y contraseña
  C->>AC: POST /api/auth/login
  AC->>AS: login(dto: LoginDto)
  AS->>UR: findByEmail(email)
  UR->>DB: SELECT users
  DB-->>UR: usuario con passwordHash
  alt usuario inexistente, inactivo o clave inválida
    AS-->>AC: UnauthorizedError o ForbiddenError
    AC-->>C: 401 o 403
  else credenciales válidas
    AS->>AS: argon2.verify(passwordHash, password)
    AS->>TI: issue(payload)
    TI-->>AS: accessToken
    AS->>AU: log(userId, LOGIN, USER)
    AS-->>AC: accessToken, user y expiresIn
    AC-->>C: 200 LoginResponse
    C->>C: guarda token y expira tras 1 h de inactividad
  end
```

## 5. Secuencia — registrar venta

```mermaid
sequenceDiagram
  actor U as Cajero o Administrador
  participant C as Cliente
  participant SC as SalesController
  participant SS as SalesService
  participant PR as ProductRepository
  participant SR as SaleRepository
  participant DB as PostgreSQL
  participant AU as AuditPort

  U->>C: confirma venta (items, pago, nota)
  C->>SC: POST /api/sales con JWT
  SC->>SS: create(dto: CreateSaleDto, userId)
  SS->>SS: consolida items y rechaza duplicados
  SS->>PR: findForSale(productIds)
  PR->>DB: SELECT productos activos
  DB-->>PR: SaleProduct
  alt producto inexistente o inactivo
    SS-->>SC: NotFoundError
    SC-->>C: 404
  else catálogo válido
    SS->>SS: valida stock y calcula total con Money
    SS->>SR: create(venta, items, total)
    SR->>DB: TRANSACCIÓN descuenta stock y crea sale/items
    alt stock insuficiente
      SR-->>SS: InsufficientStockError
      SS-->>SC: ConflictError
      SC-->>C: 409
    else venta registrada
      DB-->>SR: venta creada
      SR-->>SS: SaleEntity
      SS->>AU: log(userId, SALE, SALE, sale.id)
      SS-->>SC: venta formateada
      SC-->>C: 201
    end
  end
```

## 6. Secuencia — anular venta (devolución)

```mermaid
sequenceDiagram
  actor A as Administrador
  participant C as Cliente
  participant SC as SalesController
  participant RS as RefundsService
  participant RR as RefundRepository
  participant DB as PostgreSQL
  participant AU as AuditPort

  A->>C: anular venta con motivo
  C->>SC: POST /api/sales/:id/void con JWT ADMIN
  SC->>RS: voidSale(saleId, dto: VoidSaleDto, actorId)
  RS->>RR: voidSale(saleId, voidedById, reason)
  RR->>DB: TRANSACCIÓN busca venta, repone stock y crea refund
  alt venta inexistente
    RR-->>RS: NotFoundError
    RS-->>SC: NotFoundError
    SC-->>C: 404
  else venta ya anulada
    RR-->>RS: ConflictError
    RS-->>SC: ConflictError
    SC-->>C: 409
  else anulación correcta
    DB-->>RR: RefundEntity con número de secuencia
    RR-->>RS: RefundEntity (código DEV-000001)
    RS->>AU: log(actorId, VOID, SALE, refund.id)
    RS-->>SC: devolución formateada
    SC-->>C: 201
  end
```

## 7. Estados de una venta

```mermaid
stateDiagram-v2
  [*] --> Vigente: registrar venta
  Vigente --> Anulada: anular venta (ADMIN)
  Anulada --> [*]: devolución registrada
  note right of Vigente: stock descontado y auditoría SALE
  note right of Anulada: stock repuesto y auditoría VOID
```
