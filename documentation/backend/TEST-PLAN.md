# Plan de pruebas — Cuntienda

Alineado con ISO/IEC 29119 (procesos de prueba) y con el plan de calidad.

## 1. Alcance

Backend (`apps/api`). Web, móvil y escritorio se incorporan cuando existan como aplicación.

## 2. Objetivos

1. Verificar que cada requerimiento funcional tiene al menos un caso de prueba.
2. Detectar regresiones en autenticación, productos, ventas y usuarios.
3. Dejar evidencia ejecutable (automatizada) y manual (Postman).

## 3. Niveles y herramientas

| Nivel | Herramienta | Alcance |
|-------|-------------|---------|
| Unitario | Jest | Servicios, cálculos, validaciones |
| Integración / API | Jest + Supertest | Endpoints con base de datos de prueba |
| End-to-end UI | Playwright | Flujos web (cuando exista la app) |
| Manual | Postman | Contratos y casos borde |
| Estático | ESLint + SonarQube | Código y seguridad |

## 4. Ambientes

| Ambiente | Base de datos | Uso |
|----------|---------------|-----|
| Local | PostgreSQL en Docker (`localhost:5435`) | Desarrollo y unitarias |
| CI | Contenedor efímero o mocks | Cada push/PR |
| Staging | PostgreSQL de staging | Integración antes de release |

## 5. Casos de prueba

Estados: **Automatizado** (existe y pasa), **Pendiente** (definido, sin implementar).

| ID | Requerimiento | Caso | Precondición | Resultado esperado | Estado |
|----|---------------|------|--------------|--------------------|--------|
| TC-HEA-01 | — | `GET /api/health` con base disponible | Pool responde | 200 `{status:'ok'}` | Automatizado |
| TC-HEA-02 | — | `GET /api/health` con base caída | Pool rechaza | 503 | Automatizado |
| TC-AUT-01 | RF-AUT-01 | Login con credenciales válidas | Usuario activo | 200 + JWT | Pendiente |
| TC-AUT-02 | RF-AUT-03 | Login con contraseña incorrecta | Usuario existe | 401 | Pendiente |
| TC-AUT-03 | RF-AUT-03 | Login de usuario inactivo | `is_active=false` | 403 | Pendiente |
| TC-AUT-04 | RF-AUT-02 | Contraseña almacenada con hash | Alta de usuario | Hash ≠ texto plano | Pendiente |
| TC-PRO-01 | RF-PRO-01 | Crear producto válido | Token admin | 201 + producto | Pendiente |
| TC-PRO-02 | RF-PRO-02 | Precio negativo | Token admin | 400 | Pendiente |
| TC-PRO-03 | RF-PRO-01 | SKU duplicado | SKU existente | 409 | Pendiente |
| TC-PRO-04 | RF-PRO-03 | Listar stock bajo | Producto con `stock <= min_stock` | Aparece en el listado | Pendiente |
| TC-VEN-01 | RF-VEN-01 | Venta con stock suficiente | Producto con stock | 201 + stock descontado | Pendiente |
| TC-VEN-02 | RF-VEN-01 | Venta sin stock | `stock < cantidad` | 409 y sin cambios | Pendiente |
| TC-VEN-03 | RF-VEN-01 | Total de la venta | Dos ítems | `total = Σ subtotal` | Pendiente |
| TC-VEN-04 | RF-VEN-01 | Producto repetido en la venta | Dos líneas del mismo producto | 400 o consolidación | Pendiente |
| TC-VEN-05 | RF-VEN-02 | Indicadores del período | Ventas del día | Totales correctos | Pendiente |
| TC-VEN-06 | Devoluciones | Anular venta | Venta existente | 201 + devolucion con items y stock repuesto | Automatizado |
| TC-VEN-07 | Devoluciones | Anular venta dos veces | Venta ya anulada | 409 y sin cambios | Automatizado |
| TC-VEN-08 | Devoluciones | Listar y consultar devoluciones | Token admin | 200 con items y totales | Automatizado |
| TC-VEN-09 | Devoluciones | Indicadores de devoluciones | Devoluciones en el rango | conteo, monto, promedio y desglose | Automatizado |
| TC-VEN-10 | RF-VEN-02 | Indicadores de ventas excluyen anuladas | Venta anulada | No suma y reporta `voidedCount` y `voidedAmount` | Automatizado |
| TC-USU-01 | RF-USU-01 | Crear usuario | Token admin | 201 sin `passwordHash` | Pendiente |
| TC-USU-02 | RF-USU-01 | Crear usuario como cajero | Token cajero | 403 | Pendiente |
| TC-USU-03 | RF-USU-02 | Desactivar usuario con ventas | Usuario con ventas | 204 y ventas intactas | Pendiente |

## 6. Trazabilidad

| Requerimiento | Casos |
|---------------|-------|
| RF-AUT-01 | TC-AUT-01 |
| RF-AUT-02 | TC-AUT-04 |
| RF-AUT-03 | TC-AUT-02, TC-AUT-03 |
| RF-PRO-01 | TC-PRO-01, TC-PRO-03 |
| RF-PRO-02 | TC-PRO-02 |
| RF-PRO-03 | TC-PRO-04 |
| RF-VEN-01 | TC-VEN-01, TC-VEN-02, TC-VEN-03, TC-VEN-04 |
| RF-VEN-02 | TC-VEN-05 |
| RF-USU-01 | TC-USU-01, TC-USU-02 |
| RF-USU-02 | TC-USU-03 |

Todos los requerimientos funcionales tienen al menos un caso asignado.

## 7. Criterios de entrada y salida

**Entrada:** build compilando, base de datos de prueba disponible, datos semilla cargados.

**Salida:**
- 100 % de casos automatizados en verde.
- 0 errores de lint.
- Cobertura ≥ 60 % en módulos de negocio.
- Sin defectos abiertos de severidad alta.

## 8. Gestión de defectos

1. Registrar en GitHub Issues con etiqueta `defect`.
2. Indicar caso, pasos, esperado, obtenido y evidencia.
3. Severidad: crítica (bloquea venta/login), alta (dato incorrecto), media (UI), baja (cosmético).
4. Un defecto crítico bloquea el release.

## 9. Evidencia

- `npm test` y `npm run test:cov` en CI.
- Reporte de SonarQube.
- Capturas o colección Postman para casos manuales.
- Resultados por release en `../E2E.md`.
