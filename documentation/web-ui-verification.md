# Verificación — Frontend web (v4)

| Aspecto | Información |
|---|---|
| Fecha | 2026-12-09 |
| Rama | `la-rama-de-elizabeth` |
| Alcance | Base compartida + módulos de Elizabeth (productos/inventario, usuarios) |
| Fuera de alcance | Autenticación (Cristian) y ventas/dashboard (Steven), provisionales |
| Stack | TypeScript · React 19 · Vite 8 · CSS con tokens |
| Veredicto | **PASS** (con pendientes documentados) |

## 1. Arquitectura

```
apps/web/src/
  app/App.tsx                 composición, sesión, navegación
  config/branding.ts          identidad estática
  shared/
    ui.tsx                    catálogo de componentes con contratos
    types.ts                  contratos de la API
    lib.ts                    dinero (centavos), fechas, validación, permisos
    api/client.ts             HTTP: Bearer, timeout, 204, errores
    styles/tokens.css         design tokens (fuente única)
    styles/app.css            layout y componentes visuales
  features/
    auth/                     Cristian (provisional)
    products/                 Elizabeth
    users/                    Elizabeth
    sales/                    Steven (provisional)
    dashboard/                Steven (provisional)
    catalog/                  catálogo vivo (solo desarrollo)
```

## 2. Herramientas y scripts

| Script | Comando | Resultado |
|---|---|---|
| `npm run lint` | `oxlint src --deny-warnings` | **0 errores, 0 warnings** |
| `npm test` | `vitest run` | **20 pruebas, 4 archivos** |
| `npm run test:coverage` | `vitest run --coverage` | LCOV en `coverage/lcov.info` |
| `npm run e2e` | `playwright test` | **7 pruebas** (navegador visible) |
| `npm run build` | `tsc --noEmit && vite build` | PASS |

### Nota sobre ESLint

`eslint.config.js` está creado, pero **no puede ejecutarse**: el proyecto usa
**TypeScript 7.0** y `typescript-eslint@8.75` aborta con
`typescript-eslint does not support TS 7.0` (issue upstream #10940).
Por eso `npm run lint` usa **oxlint** (compatible con TS 7); `npm run lint:eslint`
queda disponible para cuando typescript-eslint soporte TS 7. No se degradó TypeScript.

## 3. Cobertura (v8, LCOV)

| Archivo | % Líneas |
|---|---|
| `shared/lib.ts` | 81,48 |
| `shared/ui.tsx` | 45,05 |
| `features/products` | 61,73 |
| `features/users` | 44,11 |
| **Total** | **32,19** |

El objetivo del plan (≥60 % de negocio) se alcanza en `products` y `shared/lib`;
`users` queda por debajo y auth/sales/dashboard no se probaron (fuera de alcance).

## 4. Pruebas

**Unitarias / componentes (Vitest + Testing Library)**
- Dinero en centavos: 0,10 + 0,20 = 30; formato COP.
- Validación: montos con 3 decimales, enteros de stock, longitudes.
- Permisos: `ADMIN` vs `CASHIER`.
- `Button`: loading bloquea y `aria-busy`; click ejecuta.
- `DataTable`: estado vacío, filas y acciones.
- `Dialog`: cierre con Escape.
- `Pagination`: extremos deshabilitados.
- `StatusBadge`: texto además de color.
- `ProductsPage`: listado, validación de alta, stock bajo.
- `UsersPage`: listado, rol/estado, autoprotección, validación.

**E2E (Playwright, navegador visible)**
1. Login válido.
2. La sesión no persiste al recargar (memoria).
3. Productos: listado.
4. Productos: alta valida campos.
5. Productos: sin overflow en 390 px.
6. Catálogo vivo disponible.
7. Usuarios: listado y rol.

## 5. Cumplimiento del plan

| Requisito | Estado |
|---|---|
| React + Vite + TS + CSS, sin librería UI/CDN | Cumple |
| Estructura `app / config / shared / features` | Cumple |
| Catálogo de componentes con contratos | Cumple |
| Tokens CSS como fuente única | Cumple |
| Productos e inventario (Elizabeth) | Cumple |
| Usuarios y roles (Elizabeth) | Cumple |
| Paginación, stock bajo, activo/inactivo | Cumple |
| Sesión JWT en memoria, sin `localStorage` | Cumple |
| 204 sin parseo; 401 limpia sesión; 403 informa | Cumple |
| Timeout y AbortController | Cumple |
| UI restrictiva por rol | Cumple |
| Sin estilos inline (CSP) | Cumple |
| Branding estático | Cumple |
| Vitest + Testing Library | Cumple |
| Playwright E2E visible | Cumple |
| LCOV | Cumple |
| Lint | Cumple con oxlint (ESLint bloqueado por TS 7) |
| Catálogo vivo interno | Cumple (solo dev) |
| Cobertura de negocio ≥60 % | Parcial (products y lib sí; users no) |
| Rama `feature/elizabeth-inventory-users` + PR | Pendiente (se trabaja en `la-rama-de-elizabeth`) |
| APK/EXE y prueba cruzada | Pendiente (fuera del alcance web) |

## 6. Datos

- Producto `CAF-500` y venta de $ 24.000 permanecen en la base de datos.
- Las pruebas E2E no crean registros: solo leen y validan.
