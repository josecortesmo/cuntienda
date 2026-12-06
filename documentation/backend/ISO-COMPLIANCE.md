# Alineación con ISO — Cuntienda

> **Advertencia:** un proyecto académico no se certifica. Este documento evalúa la **alineación**
> con las normas citadas en la propuesta técnica y lista la evidencia existente y la faltante.
> No sustituye una auditoría.

Evaluado sobre el estado del repo al 2026-12-05 (rama `la-rama-de-angel`).

> **Actualización:** la sección 12 refleja el estado después de implementar la primera fase
> de calidad (ESLint, Prettier, Jest, CI, Sonar y documentos de pruebas/seguridad). El resumen
> de las secciones 1–7 es la **línea base** previa a esa implementación.

## Leyenda

| Estado | Significado |
|--------|-------------|
| **Cumple** | Existe evidencia verificable en el repo |
| **Parcial** | Hay base, pero falta el artefacto o la práctica completa |
| **No cumple** | No existe evidencia |
| **N/A** | No aplica al alcance |

## Resumen

| Norma | Cumple | Parcial | No cumple | Alineación |
|-------|--------|---------|-----------|------------|
| ISO 9001 | 0 | 5 | 4 | 56 % |
| ISO/IEC 27001 | 0 | 6 | 8 | 43 % |
| ISO/IEC 25010 | 0 | 6 | 2 | 75 % (parcial) |
| ISO/IEC 29119 | 0 | 2 | 4 | 33 % |

Ninguna norma está cubierta por completo. Las brechas son de **evidencia**, no de intención:
la propuesta técnica describe herramientas que aún no están en el repositorio.

---

## ISO 9001 — Gestión de la calidad

| Cláusula | Requisito | Evidencia actual | Estado |
|----------|-----------|------------------|--------|
| 4.1–4.3 | Contexto, partes interesadas, alcance | `functional-requirements.md` §1–2 | Parcial (falta matriz de partes interesadas) |
| 5.2 | Política de calidad | — | No cumple |
| 6.1 | Riesgos y oportunidades | `PLAN.md` §9 (riesgos técnicos) | Parcial (no es registro de riesgos del SGC) |
| 6.2 | Objetivos de calidad medibles | — | No cumple |
| 7.5 | Información documentada | `documentation/`, README, control de versiones | Parcial (falta control de versiones documental) |
| 8.2 | Requisitos del cliente | `functional-requirements.md` (RF y preguntas abiertas) | Cumple |
| 8.3 | Diseño y desarrollo | `API-ENDPOINTS.md`, `DATABASE-MODEL.md`, `PLAN.md` | Cumple |
| 8.5 | Producción y provisión | Docker Compose dev/prod/cliente | Parcial (sin release versionado) |
| 9.1–9.3 | Seguimiento, auditoría interna, revisión | — | No cumple |
| 10.2 | No conformidades y acción correctiva | Issues/PRs de GitHub | Parcial (sin registro formal) |

**Brechas P0:** política y objetivos de calidad, registro de riesgos, auditoría interna simulada,
registro de no conformidades.

---

## ISO/IEC 27001 — Seguridad de la información

| Control (Anexo A, 2022) | Requisito | Evidencia actual | Estado |
|-------------------------|-----------|------------------|--------|
| A.5.1 | Políticas de seguridad | — | No cumple |
| A.5.9 | Inventario de activos | Repo, docs, compose | Parcial (falta inventario formal) |
| A.5.15 | Control de acceso | Diseño JWT + roles en `PLAN.md` | Parcial (no implementado) |
| A.8.2 | Acceso privilegiado | Rol `ADMIN` en el modelo | Parcial (no implementado) |
| A.8.8 | Gestión de vulnerabilidades técnicas | — | No cumple (`npm audit` no está en CI) |
| A.8.9 | Configuración segura | `.env.example`, CORS, `x-powered-by` desactivado | Parcial (falta Helmet) |
| A.8.12 | Prevención de fuga de datos | `.gitignore`, `.env` fuera del repo | Parcial (sin DLP ni revisión) |
| A.8.13 | Copias de seguridad | README lo lista como pendiente | No cumple |
| A.8.15 | Registro de eventos | — | No cumple (sin logging ni auditoría) |
| A.8.16 | Monitoreo | `/api/health` | Parcial (sin métricas ni alertas) |
| A.8.24 | Uso de criptografía | Argon2id + JWT en el plan | Parcial (no implementado) |
| A.8.25 | Ciclo de vida seguro | Ramas `main/develop/feature`, PRs | Parcial (sin revisión de seguridad) |
| A.8.28 | Codificación segura | — | No cumple (sin lint ni SAST) |
| A.8.32 | Gestión de cambios | Git + PR | Parcial (sin CI ni aprobación formal) |
| A.6 | Concientización del personal | — | No cumple |
| A.7 | Seguridad física | Despliegue local/Docker | N/A |

**Brechas P0:** política de seguridad, inventario de activos, registro de riesgos, logging,
Helmet, `npm audit`, backups y análisis estático.

---

## ISO/IEC 25010 — Calidad del producto

| Característica | Evidencia actual | Estado |
|----------------|------------------|--------|
| Adecuación funcional | RF identificados; módulos sin implementar | Parcial |
| Eficiencia de desempeño | — | No cumple (sin pruebas de carga ni métricas) |
| Compatibilidad | Docker; clientes web/móvil/escritorio previstos | Parcial |
| Usabilidad | Sin UI implementada | No aplica aún |
| Fiabilidad | Health check; transacción de venta diseñada | Parcial |
| Seguridad | Diseño de auth, roles y validación | Parcial |
| Mantenibilidad | Estructura modular, documentación, TypeScript | Parcial (sin lint/tests/Sonar) |
| Portabilidad | Docker Compose; imágenes reproducibles | Parcial |

**Brechas P0:** pruebas automatizadas, análisis estático y métricas de desempeño.

---

## ISO/IEC 29119 — Pruebas de software

| Proceso | Evidencia actual | Estado |
|---------|------------------|--------|
| Política y organización de pruebas | — | No cumple |
| Plan de pruebas | `../E2E.md` (verificación puntual) | Parcial |
| Diseño de casos de prueba | — | No cumple |
| Ejecución de pruebas | Verificación E2E manual documentada | Parcial |
| Informe de resultados | `E2E.md` | Parcial |
| Trazabilidad requisito → caso | — | No cumple |

**Brechas P0:** plan de pruebas, catálogo de casos, matriz de trazabilidad e informe por release.

---

## Herramientas de la propuesta vs. repositorio

| Herramienta declarada | En el repo | Estado |
|-----------------------|-----------|--------|
| ESLint | — | No |
| Prettier | — | No |
| SonarQube | — | No |
| Jest | — | No |
| Supertest | — | No |
| Playwright | — | No |
| React Native Testing Library | — | No (sin app) |
| Postman | — | No |
| GitHub Actions | Sin `.github/workflows` | No |
| GitHub Projects / Issues / PR | PRs usados | Parcial |
| Swagger / OpenAPI | No | No |
| PlantUML | Diagramas Mermaid | Parcial (equivalente) |
| Helmet | No instalado | No |
| Argon2 | Planificado | No |
| Prisma | Decidido, no instalado | No |
| DBeaver | Herramienta local | N/A |

---

## Plan para cerrar brechas (ordenado)

### P0 — obligatorio para el ACA

1. **ESLint + Prettier** con scripts `lint` y `format`.
2. **Jest + Supertest**: primer test de `/health` y de login.
3. **GitHub Actions**: `build + lint + test` en cada PR.
4. **SonarQube**: `sonar-project.properties` + job en CI (o SonarCloud).
5. **Plan de pruebas** (`TEST-PLAN.md`) con casos y matriz de trazabilidad.
6. **Política de seguridad** (`SECURITY-POLICY.md`) con activos, riesgos y controles.
7. **Helmet + validación + logging** en la API.
8. **README** actualizado con Prisma, endpoints y modelo.

### P1 — recomendado

9. Swagger/OpenAPI generado desde Nest.
10. Backups documentados y probados.
11. Registro de no conformidades y acción correctiva.
12. Métricas de desempeño (k6 o similar) sobre `/api/sales`.

### P2 — opcional

13. GitHub Projects con tablero.
14. Release con versión y changelog.
15. Auditoría interna simulada con checklist.

---

## Evidencias para el video o el pitch

- Norma citada → artefacto concreto en el repo (no solo la herramienta).
- Mostrar `documentation/` y explicar qué cubre cada archivo.
- Mostrar CI en verde y el reporte de Sonar.
- Mostrar el plan de pruebas y la matriz de trazabilidad.
- Aclarar que es **alineación**, no certificación.

---

## 12. Estado tras implementar la primera fase de calidad

Implementado el 2026-12-05 en `apps/api`:

| Herramienta | Estado | Evidencia |
|-------------|--------|-----------|
| ESLint | **Funcionando** | `npm run lint` → 0 errores |
| Prettier | **Configurado** | `.prettierrc` + `npm run format` |
| Jest | **Funcionando** | `npm test` → 2/2 pruebas |
| Supertest | Instalado | Reservado para pruebas de API |
| GitHub Actions | **Configurado** | `.github/workflows/ci.yml` |
| SonarQube | **Configurado** | `sonar-project.properties` (reporte pendiente) |
| Plan de pruebas | **Creado** | `TEST-PLAN.md` |
| Política de seguridad | **Creada** | `SECURITY-POLICY.md` |
| `npm audit` en CI | **Configurado** | step en el workflow (no bloqueante) |

### Normas actualizadas

| Norma | Antes | Ahora | Qué falta |
|-------|-------|-------|-----------|
| ISO 9001 | 56 % | **67 %** | Política y objetivos de calidad, auditoría interna, registro de no conformidades |
| ISO 27001 | 43 % | **57 %** | Helmet/Argon2 implementados, logging, backups, inventario de activos |
| ISO 25010 | 75 % | **81 %** | Cobertura ≥ 60 %, métricas de desempeño, usabilidad |
| ISO 29119 | 33 % | **67 %** | Casos automatizados de negocio, informe por release |

### Verificación ejecutada

```
npm run lint   → exit 0
npm test       → 2 passed
npm run build  → exit 0
```

### Pendiente para cerrar al 100 %

1. Implementar los módulos y sus pruebas (los casos de `TEST-PLAN.md`).
2. Ejecutar SonarQube y adjuntar el reporte.
3. Helmet, Argon2id, JWT y logging en la API.
4. Backups y plan de restauración.
5. Auditoría interna simulada y registro de no conformidades.

> Con la fase actual, el proyecto **evidencia** proceso y pruebas; todavía no cubre el 100 %
> de ninguna norma.
