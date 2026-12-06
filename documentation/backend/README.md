# Documentación del backend — Cuntienda

Alcance: **solo backend** (`apps/api`). Los frontends (web, móvil, escritorio) no forman parte
de esta carpeta.

## Índice

| Documento | Contenido |
|-----------|-----------|
| [API-ENDPOINTS.md](./API-ENDPOINTS.md) | 20 endpoints con DTO, request, response y errores |
| [USE-CASES.md](./USE-CASES.md) | 18 casos de uso con actor, flujo y trazabilidad |
| [DATABASE-MODEL.md](./DATABASE-MODEL.md) | Entidades, relaciones, diagramas ER y de clases, DDL |
| [QUALITY-PLAN.md](./QUALITY-PLAN.md) | Herramientas, criterios de salida y métricas |
| [TEST-PLAN.md](./TEST-PLAN.md) | Casos de prueba, trazabilidad y criterios |
| [SECURITY-POLICY.md](./SECURITY-POLICY.md) | Activos, controles y respuesta a incidentes |
| [ISO-COMPLIANCE.md](./ISO-COMPLIANCE.md) | Alineación con ISO 9001, 27001, 25010 y 29119 |
| [E2E-API.md](./E2E-API.md) | Evidencia de la verificación de los 20 endpoints |

## Estado

| Aspecto | Estado |
|---------|--------|
| Módulos de negocio | **Implementados y verificados** |
| Autenticación | **JWT + Argon2id funcionando** |
| ORM | **Prisma 6 con migración inicial aplicada** |
| Lint | Configurado y en verde |
| Pruebas | 2 Jest + 33 verificaciones E2E en verde |
| CI | Configurado |

## Swagger

- UI: `http://localhost:3100/api/docs`
- JSON OpenAPI: `http://localhost:3100/api/docs-json`

## Comandos

```bash
cd apps/api
npm run lint
npm test
npm run build
```
