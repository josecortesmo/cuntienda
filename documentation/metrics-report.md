# Reporte métrico — CUNTienda

Fecha de medición: **2026-12-26** · Entorno: local (Windows, Docker Desktop, Node 26, JDK 26, Android SDK 36).

## 1. Métricas de proyecto

| Indicador | Valor | Fuente |
|---|---|---|
| Periodo de construcción registrado | 2026-12-01 → 2026-12-26 | `git log` |
| Commits en la rama de trabajo | 37 | `git rev-list --count HEAD` |
| Pull Requests integrados (merges) | 13 | `git log --merges` |
| Aplicaciones del monorepo | 4 (API, web, Android, Windows) | repositorio |
| Entornos funcionales | 3 (web, escritorio `.exe`, móvil `.apk`) | artefactos |
| Endpoints REST documentados | 24 | `documentation/backend/API-ENDPOINTS.md` |
| Avance funcional | 100 % de módulos planificados: auth, usuarios, productos, ventas, devoluciones, auditoría, indicadores | código + pruebas |
| Tiempo de compilación web + escritorio | ~1,5 s (Vite) | ejecución local |
| Generación del instalador NSIS | `CUNTienda-0.1.0-Windows-x64.exe` (121,7 MB) | `apps/desktop/release/` |
| Generación del APK debug | 4,24 MB (`assembleDebug`, 4 m 52 s) | Gradle 8.14.8 |
| Pruebas web | 342 pruebas · ~46 s | Vitest |
| Pruebas API | 184 pruebas · ~19–26 s | Jest |
| Pruebas escritorio / Android | 17 / 5 pruebas · < 1 s | Node test runner |

## 2. Métricas de proceso

### 2.1. Cobertura y pruebas por aplicación

| Aplicación | Archivos de prueba | Pruebas | Cobertura líneas | Cobertura ramas | Cobertura funciones |
|---|---:|---:|---:|---:|---:|
| Web (`apps/web`) | 31 | 342 | 100 % | 100 % | 100 % |
| API (`apps/api`) | 29 suites | 184 | 100 % | 100 % | 100 % |
| Android (`apps/mobile`) | 1 | 5 | 100 % | 100 % | 100 % |
| Windows (`apps/desktop`) | 2 | 17 | 100 % | 100 % | 100 % |
| **Total** | **63** | **548** | **100 %** | **100 %** | **100 %** |

### 2.2. Defectos detectados y corregidos por fase

| Fase | Hallazgo | Cantidad | Estado |
|---|---|---:|---|
| Análisis estático (SonarQube) | Incidencias abiertas iniciales | 3 | Corregidas (0 actuales) |
| Análisis estático | Promesas sin manejo de rechazo en Electron | 2 | Corregidas |
| Análisis estático | Expresión regular con riesgo de rendimiento en web | 1 | Corregida (`stripTrailingSlashes`, `hasEmailShape`) |
| Análisis estático | `typescript:S5845` en pruebas de DTO | 2 | Corregidas |
| Revisión de cobertura | Ramas sin cubrir en API/web | 50+ | Cubiertas (0 uncovered) |
| Revisión de cobertura | Duplicación de 13 líneas (top productos) | 1 | Extraído `TopProductsList` (dup 0 %) |
| Pruebas UI/E2E | Logo vacío por ids de gradiente SVG duplicados | 1 | Corregido (`useId`) |
| Pruebas UI | Select nativo sin estilo en popup | 1 | Corregido (`appearance: base-select`) |
| Integración | Defectos de integración históricos documentados | 3 | Resueltos (`documentation/E2E.md`) |

### 2.3. Calidad de código (SonarQube, 2026-12-26)

| Proyecto | Quality Gate | Bugs | Vulnerabilidades | Code smells | Duplicación |
|---|---|---:|---:|---:|---:|
| cuntienda-web | Passed | 0 | 0 | 0 | 0,0 % |
| cuntienda-api | Passed | 0 | 0 | 0 | 0,0 % |
| cuntienda-mobile | Passed | 0 | 0 | 0 | 0,0 % |
| cuntienda-desktop | Passed | 0 | 0 | 0 | 0,0 % |

## 3. Métricas de producto (SonarQube)

| Métrica | Web | API | Android | Windows |
|---|---:|---:|---:|---:|
| Líneas de código (ncloc) | 7.782 | 2.780 | 47 | 189 |
| Archivos | 79 | 56 | 1 | 2 |
| Funciones | 464 | 186 | 1 | 11 |
| Complejidad ciclomática | 932 | 345 | 5 | 29 |
| Complejidad cognitiva | 499 | 129 | 2 | 19 |
| Líneas por cubrir | 1.421 | 611 | 59 | 238 |
| Líneas sin cubrir | 0 | 0 | 0 | 0 |
| Condiciones sin cubrir | 0 | 0 | 0 | 0 |
| Deuda técnica (`sqale_index`) | 0 | 0 | 0 | 0 |
| Fiabilidad / Seguridad / Mantenibilidad | A / A / A | A / A / A | A / A / A | A / A / A |
| Densidad de fallos (bugs + vulns / ncloc) | 0,00 | 0,00 | 0,00 | 0,00 |
| Duplicación | 0,0 % | 0,0 % | 0,0 % | 0,0 % |

## 4. Observaciones

- Las métricas de cobertura y calidad provienen de ejecuciones locales reproducibles con `npm test` / `npm run test:coverage` y `scripts/sonar-scan.sh`.
- Las métricas de complejidad y mantenibilidad se obtienen de la API de SonarQube tras el análisis local de cada proyecto.
- La ejecución remota de GitHub Actions y las pruebas E2E en dispositivo Android físico/emulador están pendientes; no se incluyen como métricas verificadas.
- La densidad de fallos se calcula sobre defectos abiertos actuales (0); los defectos históricos corregidos se listan en la sección 2.2.
